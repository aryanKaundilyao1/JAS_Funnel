const DEFAULT_BASE_URL = "http://localhost:3100";
const REQUEST_TIMEOUT_MS = 10_000;

const LEAK_PATTERNS = [
  /postgres(?:ql)?:\/\//i,
  /DATABASE_URL/i,
  /\b(SELECT|INSERT|UPDATE|DELETE)\s+.+\b(FROM|INTO|SET)\b/i,
  /at\s+[A-Za-z0-9_$.]+\s+\([^)]+:\d+:\d+\)/,
  /ECONNREFUSED|ENOTFOUND|password authentication failed/i,
];

function parseArgs(argv) {
  let baseUrl = DEFAULT_BASE_URL;
  let withWrite = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--with-write") {
      withWrite = true;
    } else if (arg === "--base-url") {
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error("--base-url requires a value.");
      }
      baseUrl = next;
      i += 1;
    } else if (arg.startsWith("--base-url=")) {
      baseUrl = arg.slice("--base-url=".length);
    } else if (arg === "--help" || arg === "-h") {
      console.log(
        "Usage: node scripts/smoke-test.mjs [--base-url <url>] [--with-write]\n" +
          `Defaults: --base-url ${DEFAULT_BASE_URL}`
      );
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return {
    baseUrl: baseUrl.replace(/\/+$/, ""),
    withWrite,
  };
}

function assertNoLeakage(rawText, label) {
  for (const pattern of LEAK_PATTERNS) {
    if (pattern.test(rawText)) {
      throw new Error(`${label}: response leaked internal SQL/stack/secret pattern (${pattern}).`);
    }
  }
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    const text = await response.text();
    return { response, text };
  } finally {
    clearTimeout(timer);
  }
}

async function checkGet(baseUrl, path, validate) {
  const url = `${baseUrl}${path}`;
  const { response, text } = await fetchWithTimeout(url, {
    method: "GET",
    headers: { Accept: "application/json, text/plain, text/html" },
  });

  if (response.status !== 200) {
    throw new Error(`GET ${path} returned HTTP ${response.status} (expected 200).`);
  }

  assertNoLeakage(text, `GET ${path}`);

  if (validate) {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error(`GET ${path} did not return valid JSON.`);
    }
    validate(parsed);
  }

  console.log(`[PASS] GET ${path} -> 200`);
}

async function checkWriteEndpoints(baseUrl) {
  const endpoint = "/api/requirements";
  const url = `${baseUrl}${endpoint}`;

  // 1. Invalid payload must return 400 VALIDATION_ERROR without leaking internals
  const invalidRes = await fetchWithTimeout(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "not-an-email",
      consents: { requirementContact: false },
    }),
  });

  assertNoLeakage(invalidRes.text, `POST ${endpoint} (invalid)`);

  if (invalidRes.response.status !== 400) {
    throw new Error(
      `POST ${endpoint} (invalid) returned HTTP ${invalidRes.response.status} (expected 400).`
    );
  }

  let invalidJson;
  try {
    invalidJson = JSON.parse(invalidRes.text);
  } catch {
    throw new Error(`POST ${endpoint} (invalid) did not return valid JSON.`);
  }

  if (invalidJson?.ok !== false || invalidJson?.error?.code !== "VALIDATION_ERROR") {
    throw new Error(
      `POST ${endpoint} (invalid) returned unexpected error payload: ${JSON.stringify(invalidJson)}`
    );
  }
  console.log(`[PASS] POST ${endpoint} (invalid payload) -> 400 VALIDATION_ERROR`);

  // 2. Valid synthetic payload must return 201 with REQ-... and PENDING_VERIFICATION
  const runId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const validPayload = {
    fullName: "[SMOKE TEST] Verification Contact",
    email: "smoke-test@example.com",
    companyName: "[SMOKE TEST] Verification Org",
    requirementCategory: "Other commercial requirements",
    requirementDescription: `[SMOKE TEST] Automated deployment verification (${runId}).`,
    sourceToolId: "JAS-TOOL-001",
    toolVersion: "0.1.0",
    idempotencyKey: `smoke-test-${runId}`,
    consents: {
      requirementContact: true,
      diagnosticAttachment: false,
      communityInterest: false,
      contributorInterest: false,
      providerInterest: false,
      marketingOptIn: false,
      thirdPartyIntro: false,
      noticeVersion: process.env.PRIVACY_NOTICE_VERSION?.trim() || "1.0",
    },
  };

  const validRes = await fetchWithTimeout(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(validPayload),
  });

  assertNoLeakage(validRes.text, `POST ${endpoint} (valid)`);

  if (validRes.response.status !== 201) {
    throw new Error(
      `POST ${endpoint} (valid) returned HTTP ${validRes.response.status} (expected 201).`
    );
  }

  let validJson;
  try {
    validJson = JSON.parse(validRes.text);
  } catch {
    throw new Error(`POST ${endpoint} (valid) did not return valid JSON.`);
  }

  const refCode = validJson?.data?.referenceCode;
  const reqStatus = validJson?.data?.status;

  if (
    validJson?.ok !== true ||
    typeof refCode !== "string" ||
    !refCode.startsWith("REQ-") ||
    reqStatus !== "PENDING_VERIFICATION"
  ) {
    throw new Error(
      `POST ${endpoint} (valid) returned unexpected payload: ${JSON.stringify(validJson)}`
    );
  }

  console.log(`[PASS] POST ${endpoint} (synthetic valid) -> 201 (${refCode}, ${reqStatus})`);
}

async function main() {
  const { baseUrl, withWrite } = parseArgs(process.argv.slice(2));
  console.log(`Running JAS Funnel smoke tests against ${baseUrl} (withWrite=${withWrite})...`);

  await checkGet(baseUrl, "/api/health", (json) => {
    if (json?.status !== "ok" || json?.service !== "jas-funnel") {
      throw new Error(`GET /api/health returned unexpected payload: ${JSON.stringify(json)}`);
    }
  });

  await checkGet(baseUrl, "/api/tools");
  await checkGet(baseUrl, "/robots.txt");
  await checkGet(baseUrl, "/");

  if (withWrite) {
    await checkWriteEndpoints(baseUrl);
  }

  console.log("All smoke tests passed.");
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[FAIL] Smoke test failed: ${message}`);
  process.exit(1);
});
