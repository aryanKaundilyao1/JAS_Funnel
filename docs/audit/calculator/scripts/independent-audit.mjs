#!/usr/bin/env node
/**
 * Agent 04 — Independent Audit & Adversarial QA Reference Calculator
 *
 * Strictly independent implementation using exact BigInt rational arithmetic (num / den)
 * with exact ceilRational(num, den). Zero calculator formulas are imported from src/lib/calculator/*.
 *
 * The production engine (src/lib/calculator/* & src/lib/validation/calculator.ts) is compiled
 * to a temporary ESM bundle in /tmp via esbuild ONLY to invoke the actual implementation
 * on identical inputs and record every expected-vs-actual comparison.
 */

import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const REPO_ROOT = resolve(dirname(new URL(import.meta.url).pathname), "../../../..");
const OUTPUT_JSON_PATH = resolve(REPO_ROOT, "docs/audit/calculator/independent-test-results.json");
const TMP_BUNDLE_PATH = "/tmp/jas-funnel-prod-calc-audit.mjs";

// ---------------------------------------------------------------------------
// 1. Load esbuild from node_modules to compile production engine into /tmp
// ---------------------------------------------------------------------------
function loadEsbuild() {
  const candidates = [
    "esbuild",
    resolve(REPO_ROOT, "node_modules/.pnpm/esbuild@0.28.2/node_modules/esbuild/lib/main.js"),
  ];
  for (const candidate of candidates) {
    try {
      return require(candidate);
    } catch {
      // try next
    }
  }
  throw new Error("Unable to locate esbuild in node_modules.");
}

async function loadProductionEngine() {
  const esbuild = loadEsbuild();
  const entrySource = `
    export * from "@/lib/calculator/index";
    export { calculatorInputSchema, MAX_MONETARY_VALUE, MAX_COUNT_VALUE } from "@/lib/validation/calculator";
    export { formatSalesPlanText } from "@/lib/client/report-export";
  `;
  await esbuild.build({
    stdin: {
      contents: entrySource,
      resolveDir: REPO_ROOT,
      loader: "ts",
    },
    bundle: true,
    platform: "node",
    format: "esm",
    outfile: TMP_BUNDLE_PATH,
    alias: {
      "@": resolve(REPO_ROOT, "src"),
    },
    logLevel: "silent",
  });
  return import(`${pathToFileURL(TMP_BUNDLE_PATH).href}?t=${Date.now()}`);
}

// ---------------------------------------------------------------------------
// 2. Independent Exact BigInt Rational Arithmetic (num / den, den > 0n)
// ---------------------------------------------------------------------------
function absBigInt(n) {
  return n < 0n ? -n : n;
}

function gcdBigInt(a, b) {
  let x = absBigInt(a);
  let y = absBigInt(b);
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

function makeRational(num, den = 1n) {
  if (den === 0n) {
    throw new Error("Rational division by zero");
  }
  if (num === 0n) {
    return { num: 0n, den: 1n };
  }
  let n = num;
  let d = den;
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const g = gcdBigInt(n, d);
  return { num: n / g, den: d / g };
}

/**
 * Converts a finite JS number into an exact decimal rational from its decimal literal string.
 * Handles integer, decimal, and scientific notation (e.g. "1e-7", "1e+21").
 */
function numberToRational(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`Expected finite number, received ${String(value)}`);
  }
  if (value === 0) {
    return { num: 0n, den: 1n };
  }
  const str = value.toString();
  const match = /^([+-]?)(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(str);
  if (!match) {
    throw new Error(`Cannot parse decimal number string: ${str}`);
  }
  const sign = match[1] === "-" ? -1n : 1n;
  const intPart = match[2];
  const fracPart = match[3] ?? "";
  const expPart = match[4] ? Number.parseInt(match[4], 10) : 0;

  const digits = `${intPart}${fracPart}`;
  const rawNum = sign * BigInt(digits);
  const netExp = expPart - fracPart.length;

  if (netExp >= 0) {
    return makeRational(rawNum * 10n ** BigInt(netExp), 1n);
  }
  return makeRational(rawNum, 10n ** BigInt(-netExp));
}

function ratAdd(a, b) {
  return makeRational(a.num * b.den + b.num * a.den, a.den * b.den);
}

function ratSub(a, b) {
  return makeRational(a.num * b.den - b.num * a.den, a.den * b.den);
}

function ratMul(a, b) {
  return makeRational(a.num * b.num, a.den * b.den);
}

function ratDiv(a, b) {
  if (b.num === 0n) {
    throw new Error("Rational division by zero");
  }
  return makeRational(a.num * b.den, a.den * b.num);
}

function ratCmp(a, b) {
  const diff = a.num * b.den - b.num * a.den;
  return diff > 0n ? 1 : diff < 0n ? -1 : 0;
}

function ceilRational(r) {
  if (r.num <= 0n) return 0n;
  const q = r.num / r.den;
  const rem = r.num % r.den;
  return rem === 0n ? q : q + 1n;
}

function floorRational(r) {
  if (r.num <= 0n) return 0n;
  return r.num / r.den;
}

function ratToNumber(r) {
  if (r.num === 0n) return 0;
  // Scale to 18 decimal digits using BigInt integer division to avoid Number(bigint) overflow
  const sign = r.num < 0n ? -1 : 1;
  const absN = absBigInt(r.num);
  const SCALE = 10n ** 15n;
  const scaled = (absN * SCALE) / r.den;
  return (sign * Number(scaled)) / 1e15;
}

function ratToFixedNumber(r, decimals) {
  if (r.num === 0n) return 0;
  const sign = r.num < 0n ? -1 : 1;
  const absN = absBigInt(r.num);
  const factor = 10n ** BigInt(decimals);
  // Half-up rounding in exact BigInt arithmetic
  const scaledNum = absN * factor * 2n + r.den;
  const rounded = scaledNum / (2n * r.den);
  return (sign * Number(rounded)) / Number(factor);
}

// ---------------------------------------------------------------------------
// 3. Independent Reference Calculator Formulas (Zero src/ imports)
// ---------------------------------------------------------------------------
const REF_HORIZON_DAYS = {
  monthly: 30,
  quarterly: 90,
  annual: 365,
};

function refCalculateFunnelForMode(input, modeOverride) {
  const mode = modeOverride ?? input.mode;
  const T = numberToRational(input.targetRevenue);
  const E = numberToRational(input.currentExpectedRevenue);
  const V = numberToRational(input.averageDealValue);

  const gapRat = ratCmp(T, E) > 0 ? ratSub(T, E) : makeRational(0n);
  const relevantRat = mode === "total" ? T : gapRat;

  const attainmentPercentage =
    T.num === 0n ? null : ratToFixedNumber(ratMul(ratDiv(E, T), makeRational(100n)), 10);

  const hundred = makeRational(100n);
  const rCb = ratDiv(numberToRational(input.assumptions.contactToBookingRate), hundred);
  const rAtt = ratDiv(numberToRational(input.assumptions.meetingAttendanceRate), hundred);
  const rQual = ratDiv(numberToRational(input.assumptions.qualificationRate), hundred);
  const rWin = ratDiv(numberToRational(input.assumptions.opportunityWinRate), hundred);

  const overallConvRat = ratMul(ratMul(ratMul(rCb, rAtt), rQual), ratMul(rWin, hundred));
  const overallConversionRate = ratToFixedNumber(overallConvRat, 12);

  if (relevantRat.num === 0n) {
    return {
      status: "VALID",
      mode,
      revenueGap: ratToNumber(gapRat),
      relevantRevenue: 0,
      attainmentPercentage,
      nominalQualifiedPipelineValue: 0,
      overallConversionRate,
      requiredFunnel: {
        prospects: 0,
        bookedMeetings: 0,
        attendedMeetings: 0,
        qualifiedOpportunities: 0,
        wonDeals: 0,
      },
    };
  }

  if (V.num <= 0n) {
    return {
      status: "UNAVAILABLE",
      mode,
      revenueGap: ratToNumber(gapRat),
      relevantRevenue: ratToNumber(relevantRat),
      attainmentPercentage,
      nominalQualifiedPipelineValue: 0,
      overallConversionRate,
      requiredFunnel: {
        prospects: 0,
        bookedMeetings: 0,
        attendedMeetings: 0,
        qualifiedOpportunities: 0,
        wonDeals: 0,
      },
    };
  }

  if (rCb.num <= 0n || rAtt.num <= 0n || rQual.num <= 0n || rWin.num <= 0n) {
    return {
      status: "IMPOSSIBLE",
      mode,
      revenueGap: ratToNumber(gapRat),
      relevantRevenue: ratToNumber(relevantRat),
      attainmentPercentage,
      nominalQualifiedPipelineValue: 0,
      overallConversionRate,
      requiredFunnel: {
        prospects: 0,
        bookedMeetings: 0,
        attendedMeetings: 0,
        qualifiedOpportunities: 0,
        wonDeals: 0,
      },
    };
  }

  const wonDealsBI = ceilRational(ratDiv(relevantRat, V));
  const qualifiedOpportunitiesBI = ceilRational(ratDiv(makeRational(wonDealsBI), rWin));
  const attendedMeetingsBI = ceilRational(ratDiv(makeRational(qualifiedOpportunitiesBI), rQual));
  const bookedMeetingsBI = ceilRational(ratDiv(makeRational(attendedMeetingsBI), rAtt));
  const prospectsBI = ceilRational(ratDiv(makeRational(bookedMeetingsBI), rCb));

  const pipelineRat = ratMul(makeRational(qualifiedOpportunitiesBI), V);

  return {
    status: "VALID",
    mode,
    revenueGap: ratToNumber(gapRat),
    relevantRevenue: ratToNumber(relevantRat),
    attainmentPercentage,
    nominalQualifiedPipelineValue: ratToNumber(pipelineRat),
    overallConversionRate,
    requiredFunnel: {
      prospects: Number(prospectsBI),
      bookedMeetings: Number(bookedMeetingsBI),
      attendedMeetings: Number(attendedMeetingsBI),
      qualifiedOpportunities: Number(qualifiedOpportunitiesBI),
      wonDeals: Number(wonDealsBI),
    },
    exactBigIntFunnel: {
      prospects: prospectsBI,
      bookedMeetings: bookedMeetingsBI,
      attendedMeetings: attendedMeetingsBI,
      qualifiedOpportunities: qualifiedOpportunitiesBI,
      wonDeals: wonDealsBI,
    },
  };
}

function refCalculateRevenueSummary(input) {
  const T = numberToRational(input.targetRevenue);
  const E = numberToRational(input.currentExpectedRevenue);
  const V = numberToRational(input.averageDealValue);
  const gapRat = ratCmp(T, E) > 0 ? ratSub(T, E) : makeRational(0n);
  const surplusRat = ratCmp(E, T) > 0 ? ratSub(E, T) : makeRational(0n);
  const attainmentPercentage =
    T.num === 0n ? null : ratToFixedNumber(ratMul(ratDiv(E, T), makeRational(100n)), 10);

  const dealsFor = (revRat) => {
    if (revRat.num <= 0n) return 0;
    if (V.num <= 0n) return null;
    return Number(ceilRational(ratDiv(revRat, V)));
  };

  return {
    targetRevenue: input.targetRevenue,
    currentExpectedRevenue: input.currentExpectedRevenue,
    revenueGap: ratToNumber(gapRat),
    revenueSurplus: ratToNumber(surplusRat),
    attainmentPercentage,
    attainmentStatus: attainmentPercentage === null ? "UNAVAILABLE" : "AVAILABLE",
    requiredTotalDeals: dealsFor(T),
    additionalDealsRequired: dealsFor(gapRat),
  };
}

function refSimulateScenario(baseline, scenario) {
  const overrides = scenario.overrides ?? {};
  const modifiedInput = {
    ...baseline,
    averageDealValue: overrides.averageDealValue ?? baseline.averageDealValue,
    assumptions: {
      contactToBookingRate:
        overrides.assumptions?.contactToBookingRate ?? baseline.assumptions.contactToBookingRate,
      meetingAttendanceRate:
        overrides.assumptions?.meetingAttendanceRate ?? baseline.assumptions.meetingAttendanceRate,
      qualificationRate:
        overrides.assumptions?.qualificationRate ?? baseline.assumptions.qualificationRate,
      opportunityWinRate:
        overrides.assumptions?.opportunityWinRate ?? baseline.assumptions.opportunityWinRate,
    },
  };

  const baseTotal = refCalculateFunnelForMode(baseline, "total");
  const baseGap = refCalculateFunnelForMode(baseline, "gap");
  const modTotal = refCalculateFunnelForMode(modifiedInput, "total");
  const modGap = refCalculateFunnelForMode(modifiedInput, "gap");

  const activeBase = baseline.mode === "gap" ? baseGap : baseTotal;
  const activeMod = baseline.mode === "gap" ? modGap : modTotal;

  let deltaFromBaseline = null;
  if (scenario.type !== "BASELINE") {
    const bF = activeBase.requiredFunnel;
    const mF = activeMod.requiredFunnel;
    const bookedReductionPct =
      bF.bookedMeetings > 0
        ? ratToFixedNumber(
            ratDiv(
              makeRational(BigInt(bF.bookedMeetings - mF.bookedMeetings) * 100n),
              makeRational(BigInt(bF.bookedMeetings))
            ),
            2
          )
        : null;
    deltaFromBaseline = {
      dealsDelta: mF.wonDeals - bF.wonDeals,
      qualifiedOpportunitiesDelta: mF.qualifiedOpportunities - bF.qualifiedOpportunities,
      attendedMeetingsDelta: mF.attendedMeetings - bF.attendedMeetings,
      bookedMeetingsDelta: mF.bookedMeetings - bF.bookedMeetings,
      prospectsDelta: mF.prospects - bF.prospects,
      bookedMeetingsReductionPct: bookedReductionPct,
      pipelineValueDelta:
        modActiveVal(activeMod.nominalQualifiedPipelineValue) -
        modActiveVal(activeBase.nominalQualifiedPipelineValue),
      revenueGapDelta: activeMod.revenueGap - activeBase.revenueGap,
    };
  }

  let forwardModeledOutcomes;
  const hasP = overrides.prospectsCapacity !== undefined && overrides.prospectsCapacity >= 0;
  const hasM = overrides.meetingCapacity !== undefined && overrides.meetingCapacity >= 0;
  if (hasP || hasM) {
    const hundred = makeRational(100n);
    const rCb = ratDiv(numberToRational(modifiedInput.assumptions.contactToBookingRate), hundred);
    const rAtt = ratDiv(numberToRational(modifiedInput.assumptions.meetingAttendanceRate), hundred);
    const rQual = ratDiv(numberToRational(modifiedInput.assumptions.qualificationRate), hundred);
    const rWin = ratDiv(numberToRational(modifiedInput.assumptions.opportunityWinRate), hundred);

    const expectedBooked = hasP
      ? Number(floorRational(ratMul(numberToRational(overrides.prospectsCapacity), rCb)))
      : Number(floorRational(numberToRational(overrides.meetingCapacity)));
    const expectedAttended = Number(
      floorRational(ratMul(makeRational(BigInt(expectedBooked)), rAtt))
    );
    const expectedOpps = Number(
      floorRational(ratMul(makeRational(BigInt(expectedAttended)), rQual))
    );
    const expectedDeals = Number(floorRational(ratMul(makeRational(BigInt(expectedOpps)), rWin)));
    const expectedRevenue = expectedDeals * modifiedInput.averageDealValue;

    forwardModeledOutcomes = {
      expectedBookedMeetings: expectedBooked,
      expectedAttendedMeetings: expectedAttended,
      expectedQualifiedOpportunities: expectedOpps,
      expectedDeals,
      expectedRevenue,
    };
  }

  return {
    totalTargetResult: modTotal,
    incrementalGapResult: modGap,
    deltaFromBaseline,
    forwardModeledOutcomes,
  };
}

function modActiveVal(n) {
  return n;
}

function refCalculateEconomics(input, primaryResult) {
  const econ = input.economics ?? {};
  const valid = primaryResult.status === "VALID";
  const f = primaryResult.requiredFunnel;

  const divSpend = (count, fallback) => {
    if (econ.acquisitionSpend !== undefined && valid && count > 0) {
      return {
        status: "AVAILABLE",
        value: ratToNumber(ratDiv(numberToRational(econ.acquisitionSpend), makeRational(BigInt(count)))),
      };
    }
    if (fallback !== undefined) {
      return { status: "AVAILABLE", value: fallback };
    }
    return { status: "UNAVAILABLE", value: null };
  };

  const cac = divSpend(f.wonDeals, econ.expectedCac);
  const costPerBookedMeeting = divSpend(f.bookedMeetings, econ.costPerBookedMeeting);
  const costPerAttendedMeeting = divSpend(f.attendedMeetings, undefined);
  const costPerQualifiedOpportunity = divSpend(
    f.qualifiedOpportunities,
    econ.costPerQualifiedOpportunity
  );

  const grossProfitPerDeal =
    input.averageDealValue > 0 && econ.grossMarginRate !== undefined
      ? {
          status: "AVAILABLE",
          value: ratToNumber(
            ratMul(
              numberToRational(input.averageDealValue),
              ratDiv(numberToRational(econ.grossMarginRate), makeRational(100n))
            )
          ),
        }
      : { status: "UNAVAILABLE", value: null };

  let estSpend = { status: "UNAVAILABLE", value: null };
  if (valid) {
    if (primaryResult.relevantRevenue === 0) {
      estSpend = { status: "AVAILABLE", value: 0 };
    } else if (econ.expectedCac !== undefined) {
      estSpend = { status: "AVAILABLE", value: f.wonDeals * econ.expectedCac };
    } else if (econ.costPerQualifiedOpportunity !== undefined) {
      estSpend = {
        status: "AVAILABLE",
        value: f.qualifiedOpportunities * econ.costPerQualifiedOpportunity,
      };
    } else if (econ.costPerBookedMeeting !== undefined) {
      estSpend = { status: "AVAILABLE", value: f.bookedMeetings * econ.costPerBookedMeeting };
    }
  }

  const addBudget =
    estSpend.status === "AVAILABLE" && estSpend.value !== null && econ.acquisitionSpend !== undefined
      ? { status: "AVAILABLE", value: Math.max(0, estSpend.value - econ.acquisitionSpend) }
      : { status: "UNAVAILABLE", value: null };

  const coverage =
    valid && primaryResult.relevantRevenue > 0
      ? {
          status: "AVAILABLE",
          value: ratToNumber(
            ratDiv(
              numberToRational(primaryResult.nominalQualifiedPipelineValue),
              numberToRational(primaryResult.relevantRevenue)
            )
          ),
        }
      : { status: "UNAVAILABLE", value: null };

  const breakEven =
    grossProfitPerDeal.status === "AVAILABLE"
      ? { status: "AVAILABLE", value: grossProfitPerDeal.value }
      : { status: "UNAVAILABLE", value: null };

  return {
    cac,
    costPerBookedMeeting,
    costPerAttendedMeeting,
    costPerQualifiedOpportunity,
    grossProfitPerDeal,
    estimatedRequiredAcquisitionSpend: estSpend,
    additionalAcquisitionBudget: addBudget,
    nominalPipelineCoverage: coverage,
    breakEvenAcquisitionCost: breakEven,
  };
}

function refCalculateCapacity(input, primaryResult) {
  const team = input.businessContext?.salesTeamSize ?? null;
  const cap = input.businessContext?.repCapacityPerPeriod ?? null;
  if (team === null || team <= 0 || primaryResult.status !== "VALID") {
    return { status: "UNAVAILABLE", additionalCapacityNeeded: null, requiredTeamSizeAtSuppliedProductivity: null };
  }
  const f = primaryResult.requiredFunnel;
  const teamR = makeRational(BigInt(team));
  const prospectsPerRep = ratToNumber(ratDiv(makeRational(BigInt(f.prospects)), teamR));
  const bookedMeetingsPerRep = ratToNumber(ratDiv(makeRational(BigInt(f.bookedMeetings)), teamR));
  const attendedMeetingsPerRep = ratToNumber(ratDiv(makeRational(BigInt(f.attendedMeetings)), teamR));
  const qualifiedOpportunitiesPerRep = ratToNumber(
    ratDiv(makeRational(BigInt(f.qualifiedOpportunities)), teamR)
  );
  if (cap === null || cap <= 0) {
    return {
      status: "AVAILABLE",
      prospectsPerRep,
      bookedMeetingsPerRep,
      attendedMeetingsPerRep,
      qualifiedOpportunitiesPerRep,
      additionalCapacityNeeded: null,
      requiredTeamSizeAtSuppliedProductivity: null,
    };
  }
  const totalCap = team * cap;
  return {
    status: "AVAILABLE",
    prospectsPerRep,
    bookedMeetingsPerRep,
    attendedMeetingsPerRep,
    qualifiedOpportunitiesPerRep,
    additionalCapacityNeeded: Math.max(0, f.bookedMeetings - totalCap),
    requiredTeamSizeAtSuppliedProductivity:
      f.bookedMeetings === 0
        ? 0
        : Number(ceilRational(ratDiv(makeRational(BigInt(f.bookedMeetings)), numberToRational(cap)))),
  };
}

// ---------------------------------------------------------------------------
// 4. Deterministic Seeded PRNG (LCG 32-bit, SEED = 20261211)
// ---------------------------------------------------------------------------
const SEED = 20261211;
function createSeededRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

// ---------------------------------------------------------------------------
// 5. Comparison Utilities
// ---------------------------------------------------------------------------
function approxEqual(a, b, tol = 1e-9) {
  if (a === null && b === null) return true;
  if (a === null || b === null) return false;
  if (a === b) return true;
  const absDiff = Math.abs(a - b);
  const relDiff = Math.abs(b) > 0 ? absDiff / Math.abs(b) : absDiff;
  return absDiff <= tol || relDiff <= tol;
}

function compareFunnelResult(label, ref, actual) {
  const diffs = [];
  if (ref.status !== actual.status) {
    diffs.push({ field: "status", expected: ref.status, actual: actual.status });
  }
  const stages = ["prospects", "bookedMeetings", "attendedMeetings", "qualifiedOpportunities", "wonDeals"];
  let maxAbsStageDiff = 0;
  let maxRelStageDiff = 0;

  for (const st of stages) {
    const exp = ref.requiredFunnel[st];
    const act = actual.requiredFunnel[st];
    if (exp !== act) {
      const absD = Math.abs(exp - act);
      const relD = exp > 0 ? absD / exp : absD;
      if (absD > maxAbsStageDiff) maxAbsStageDiff = absD;
      if (relD > maxRelStageDiff) maxRelStageDiff = relD;
      diffs.push({ field: `requiredFunnel.${st}`, expected: exp, actual: act, absDiff: absD, relDiff: relD });
    }
  }
  if (!approxEqual(ref.nominalQualifiedPipelineValue, actual.nominalQualifiedPipelineValue, 1e-6)) {
    const absD = Math.abs(ref.nominalQualifiedPipelineValue - actual.nominalQualifiedPipelineValue);
    const relD =
      ref.nominalQualifiedPipelineValue > 0 ? absD / ref.nominalQualifiedPipelineValue : absD;
    diffs.push({
      field: "nominalQualifiedPipelineValue",
      expected: ref.nominalQualifiedPipelineValue,
      actual: actual.nominalQualifiedPipelineValue,
      absDiff: absD,
      relDiff: relD,
    });
  }
  if (!approxEqual(ref.overallConversionRate, actual.overallConversionRate, 1e-9)) {
    diffs.push({
      field: "overallConversionRate",
      expected: ref.overallConversionRate,
      actual: actual.overallConversionRate,
    });
  }
  if (!approxEqual(ref.revenueGap, actual.revenueGap, 1e-6)) {
    diffs.push({ field: "revenueGap", expected: ref.revenueGap, actual: actual.revenueGap });
  }
  if (!approxEqual(ref.attainmentPercentage, actual.attainmentPercentage, 1e-6)) {
    diffs.push({
      field: "attainmentPercentage",
      expected: ref.attainmentPercentage,
      actual: actual.attainmentPercentage,
    });
  }

  return {
    label,
    passed: diffs.length === 0,
    diffs,
    maxAbsStageDiff,
    maxRelStageDiff,
  };
}

// ---------------------------------------------------------------------------
// 6. Main Audit Runner
// ---------------------------------------------------------------------------
async function main() {
  const prod = await loadProductionEngine();

  // =========================================================================
  // SUITE 1: Mandatory Acceptance Cases A through H
  // =========================================================================
  const acceptanceCases = [
    {
      id: "Case A",
      name: "Section 11 / Section 25 Default Reference Case",
      input: {
        currency: "USD",
        planningPeriod: "quarterly",
        revenueMeasurement: "closed_won",
        mode: "gap",
        targetRevenue: 100_000,
        currentExpectedRevenue: 40_000,
        averageDealValue: 10_000,
        assumptions: {
          contactToBookingRate: 10,
          meetingAttendanceRate: 80,
          qualificationRate: 25,
          opportunityWinRate: 20,
        },
      },
      expectedLiteral: {
        gap: { wonDeals: 6, qualifiedOpportunities: 30, attendedMeetings: 120, bookedMeetings: 150, prospects: 1500, pipeline: 300_000 },
        total: { wonDeals: 10, qualifiedOpportunities: 50, attendedMeetings: 200, bookedMeetings: 250, prospects: 2500, pipeline: 500_000 },
      },
    },
    {
      id: "Case B",
      name: "Owner Verification Case",
      input: {
        currency: "USD",
        planningPeriod: "quarterly",
        revenueMeasurement: "closed_won",
        mode: "gap",
        targetRevenue: 150_000,
        currentExpectedRevenue: 30_000,
        averageDealValue: 15_000,
        assumptions: {
          contactToBookingRate: 25,
          meetingAttendanceRate: 80,
          qualificationRate: 50,
          opportunityWinRate: 20,
        },
      },
      expectedLiteral: {
        gap: { wonDeals: 8, qualifiedOpportunities: 40, attendedMeetings: 80, bookedMeetings: 100, prospects: 400, pipeline: 600_000 },
        total: { wonDeals: 10, qualifiedOpportunities: 50, attendedMeetings: 100, bookedMeetings: 125, prospects: 500, pipeline: 750_000 },
      },
    },
    {
      id: "Case C",
      name: "Rounding-Intensive Fractional Case (87.5k / 20k / 12k / 15-70-35-25%)",
      input: {
        currency: "USD",
        planningPeriod: "quarterly",
        revenueMeasurement: "closed_won",
        mode: "gap",
        targetRevenue: 87_500,
        currentExpectedRevenue: 20_000,
        averageDealValue: 12_000,
        assumptions: {
          contactToBookingRate: 15,
          meetingAttendanceRate: 70,
          qualificationRate: 35,
          opportunityWinRate: 25,
        },
      },
      expectedLiteral: {
        gap: { wonDeals: 6, qualifiedOpportunities: 24, attendedMeetings: 69, bookedMeetings: 99, prospects: 660, pipeline: 288_000 },
        total: { wonDeals: 8, qualifiedOpportunities: 32, attendedMeetings: 92, bookedMeetings: 132, prospects: 880, pipeline: 384_000 },
      },
    },
    {
      id: "Case D",
      name: "Screenshot Acceptance Case (12%/80%/25%/20% + Section 23 Scenarios)",
      input: {
        currency: "USD",
        planningPeriod: "quarterly",
        revenueMeasurement: "closed_won",
        mode: "gap",
        targetRevenue: 100_000,
        currentExpectedRevenue: 40_000,
        averageDealValue: 10_000,
        assumptions: {
          contactToBookingRate: 12,
          meetingAttendanceRate: 80,
          qualificationRate: 25,
          opportunityWinRate: 20,
        },
      },
      expectedLiteral: {
        gap: { wonDeals: 6, qualifiedOpportunities: 30, attendedMeetings: 120, bookedMeetings: 150, prospects: 1250, pipeline: 300_000 },
        total: { wonDeals: 10, qualifiedOpportunities: 50, attendedMeetings: 200, bookedMeetings: 250, prospects: 2084, pipeline: 500_000 },
      },
      scenarios: [
        {
          id: "case-d-booking-15",
          type: "CUSTOM",
          label: "Booking 12% -> 15%",
          overrides: { assumptions: { contactToBookingRate: 15 } },
        },
        {
          id: "case-d-qual-40",
          type: "IMPROVED_CONVERSION",
          label: "Qualification 25% -> 40%",
          overrides: { assumptions: { qualificationRate: 40 } },
        },
      ],
    },
    {
      id: "Case E",
      name: "Independent Reference Case (20%/80%/50%/25%)",
      input: {
        currency: "USD",
        planningPeriod: "quarterly",
        revenueMeasurement: "closed_won",
        mode: "gap",
        targetRevenue: 150_000,
        currentExpectedRevenue: 30_000,
        averageDealValue: 15_000,
        assumptions: {
          contactToBookingRate: 20,
          meetingAttendanceRate: 80,
          qualificationRate: 50,
          opportunityWinRate: 25,
        },
      },
      expectedLiteral: {
        gap: { wonDeals: 8, qualifiedOpportunities: 32, attendedMeetings: 64, bookedMeetings: 80, prospects: 400, pipeline: 480_000 },
        total: { wonDeals: 10, qualifiedOpportunities: 40, attendedMeetings: 80, bookedMeetings: 100, prospects: 500, pipeline: 600_000 },
      },
    },
    {
      id: "Case F",
      name: "Section 15 Scenario Reference Case ($500k / $150k / $25k / 10-80-25-40%)",
      input: {
        currency: "USD",
        planningPeriod: "quarterly",
        revenueMeasurement: "closed_won",
        mode: "total",
        targetRevenue: 500_000,
        currentExpectedRevenue: 150_000,
        averageDealValue: 25_000,
        assumptions: {
          contactToBookingRate: 10,
          meetingAttendanceRate: 80,
          qualificationRate: 25,
          opportunityWinRate: 40,
        },
      },
      expectedLiteral: {
        gap: { wonDeals: 14, qualifiedOpportunities: 35, attendedMeetings: 140, bookedMeetings: 175, prospects: 1750, pipeline: 875_000 },
        total: { wonDeals: 20, qualifiedOpportunities: 50, attendedMeetings: 200, bookedMeetings: 250, prospects: 2500, pipeline: 1_250_000 },
      },
      scenarios: [
        {
          id: "case-f-qual-40",
          type: "IMPROVED_CONVERSION",
          label: "Improve qualification to 40%",
          overrides: { assumptions: { qualificationRate: 40 } },
        },
        {
          id: "case-f-outreach-3000",
          type: "INCREASED_OUTREACH",
          label: "3,000 prospects outreach",
          overrides: { prospectsCapacity: 3000 },
        },
      ],
    },
    {
      id: "Case G",
      name: "Target Already Covered / Surplus Revenue Case ($100k target / $125k expected)",
      input: {
        currency: "USD",
        planningPeriod: "quarterly",
        revenueMeasurement: "closed_won",
        mode: "gap",
        targetRevenue: 100_000,
        currentExpectedRevenue: 125_000,
        averageDealValue: 10_000,
        assumptions: {
          contactToBookingRate: 10,
          meetingAttendanceRate: 80,
          qualificationRate: 25,
          opportunityWinRate: 20,
        },
      },
      expectedLiteral: {
        gap: { wonDeals: 0, qualifiedOpportunities: 0, attendedMeetings: 0, bookedMeetings: 0, prospects: 0, pipeline: 0 },
        total: { wonDeals: 10, qualifiedOpportunities: 50, attendedMeetings: 200, bookedMeetings: 250, prospects: 2500, pipeline: 500_000 },
      },
    },
    {
      id: "Case H",
      name: "Full Rich Analysis (Economics + Capacity + Sales Cycle + Historical + Comparison)",
      input: {
        currency: "USD",
        planningPeriod: "quarterly",
        revenueMeasurement: "closed_won",
        mode: "gap",
        targetRevenue: 100_000,
        currentExpectedRevenue: 40_000,
        averageDealValue: 10_000,
        assumptions: {
          contactToBookingRate: 10,
          meetingAttendanceRate: 80,
          qualificationRate: 25,
          opportunityWinRate: 20,
        },
        economics: {
          acquisitionSpend: 12_000,
          grossMarginRate: 70,
          expectedCac: 2_500,
        },
        businessContext: {
          salesTeamSize: 3,
          repCapacityPerPeriod: 35,
          salesCycleDays: 120,
          currentComparisonConfirmed: true,
          historicalCohortConfirmed: true,
          targetAssumptions: {
            qualificationRate: 40,
          },
        },
        currentActivity: {
          prospects: 1000,
          bookedMeetings: 100,
          attendedMeetings: 80,
          qualifiedOpportunities: 20,
          wonDeals: 4,
        },
        extendedActivity: {
          repliesReceived: 200,
          positiveReplies: 50,
          proposalsSent: 10,
        },
      },
      expectedLiteral: {
        gap: { wonDeals: 6, qualifiedOpportunities: 30, attendedMeetings: 120, bookedMeetings: 150, prospects: 1500, pipeline: 300_000 },
        total: { wonDeals: 10, qualifiedOpportunities: 50, attendedMeetings: 200, bookedMeetings: 250, prospects: 2500, pipeline: 500_000 },
      },
    },
  ];

  const suite1Results = [];
  for (const tc of acceptanceCases) {
    const refGap = refCalculateFunnelForMode(tc.input, "gap");
    const refTotal = refCalculateFunnelForMode(tc.input, "total");
    const refRev = refCalculateRevenueSummary(tc.input);
    const actual = prod.analyzeFunnel(tc.input);

    const gapCheck = compareFunnelResult(`${tc.id} (gap)`, refGap, actual.incrementalGap);
    const totalCheck = compareFunnelResult(`${tc.id} (total)`, refTotal, actual.totalTarget);

    // Also verify independent rational engine matches literal expected numbers from spec
    const literalChecks = [];
    for (const [mKey, refM] of [
      ["gap", refGap],
      ["total", refTotal],
    ]) {
      const lit = tc.expectedLiteral[mKey];
      for (const st of ["wonDeals", "qualifiedOpportunities", "attendedMeetings", "bookedMeetings", "prospects"]) {
        if (refM.requiredFunnel[st] !== lit[st]) {
          literalChecks.push({ mode: mKey, field: st, ref: refM.requiredFunnel[st], literal: lit[st] });
        }
      }
      if (refM.nominalQualifiedPipelineValue !== lit.pipeline) {
        literalChecks.push({
          mode: mKey,
          field: "pipeline",
          ref: refM.nominalQualifiedPipelineValue,
          literal: lit.pipeline,
        });
      }
    }

    // Revenue summary check
    const revDiffs = [];
    for (const k of [
      "targetRevenue",
      "currentExpectedRevenue",
      "revenueGap",
      "revenueSurplus",
      "attainmentStatus",
      "requiredTotalDeals",
      "additionalDealsRequired",
    ]) {
      if (refRev[k] !== actual.revenueSummary[k]) {
        revDiffs.push({ field: k, expected: refRev[k], actual: actual.revenueSummary[k] });
      }
    }
    if (!approxEqual(refRev.attainmentPercentage, actual.revenueSummary.attainmentPercentage, 1e-9)) {
      revDiffs.push({
        field: "attainmentPercentage",
        expected: refRev.attainmentPercentage,
        actual: actual.revenueSummary.attainmentPercentage,
      });
    }

    // Scenarios check if defined
    const scenarioChecks = [];
    if (tc.scenarios) {
      for (const sc of tc.scenarios) {
        const refSc = refSimulateScenario(tc.input, sc);
        const actSc = prod.simulateScenario(tc.input, sc);
        const scGapCmp = compareFunnelResult(`${sc.id} (gap)`, refSc.incrementalGapResult, actSc.incrementalGapResult);
        const scTotalCmp = compareFunnelResult(`${sc.id} (total)`, refSc.totalTargetResult, actSc.totalTargetResult);
        const deltaDiffs = [];
        if (refSc.deltaFromBaseline && actSc.deltaFromBaseline) {
          for (const k of Object.keys(refSc.deltaFromBaseline)) {
            if (!approxEqual(refSc.deltaFromBaseline[k], actSc.deltaFromBaseline[k], 1e-6)) {
              deltaDiffs.push({
                field: k,
                expected: refSc.deltaFromBaseline[k],
                actual: actSc.deltaFromBaseline[k],
              });
            }
          }
        }
        const fwdDiffs = [];
        if (refSc.forwardModeledOutcomes && actSc.forwardModeledOutcomes) {
          for (const k of Object.keys(refSc.forwardModeledOutcomes)) {
            if (refSc.forwardModeledOutcomes[k] !== actSc.forwardModeledOutcomes[k]) {
              fwdDiffs.push({
                field: k,
                expected: refSc.forwardModeledOutcomes[k],
                actual: actSc.forwardModeledOutcomes[k],
              });
            }
          }
        }
        scenarioChecks.push({
          id: sc.id,
          passed: scGapCmp.passed && scTotalCmp.passed && deltaDiffs.length === 0 && fwdDiffs.length === 0,
          gapDiffs: scGapCmp.diffs,
          totalDiffs: scTotalCmp.diffs,
          deltaDiffs,
          fwdDiffs,
          actual: {
            gap: actSc.incrementalGapResult.requiredFunnel,
            total: actSc.totalTargetResult.requiredFunnel,
            deltaFromBaseline: actSc.deltaFromBaseline,
            forwardModeledOutcomes: actSc.forwardModeledOutcomes,
          },
        });
      }
    }

    // Secondary module checks for Case H
    let secondaryChecks = null;
    if (tc.id === "Case H") {
      const refEcon = refCalculateEconomics(tc.input, refGap);
      const refCap = refCalculateCapacity(tc.input, refGap);
      const econDiffs = [];
      for (const k of Object.keys(refEcon)) {
        if (
          refEcon[k].status !== actual.economics[k].status ||
          !approxEqual(refEcon[k].value, actual.economics[k].value, 1e-6)
        ) {
          econDiffs.push({ field: k, expected: refEcon[k], actual: actual.economics[k] });
        }
      }
      const capDiffs = [];
      for (const k of [
        "status",
        "prospectsPerRep",
        "bookedMeetingsPerRep",
        "attendedMeetingsPerRep",
        "qualifiedOpportunitiesPerRep",
        "additionalCapacityNeeded",
        "requiredTeamSizeAtSuppliedProductivity",
      ]) {
        if (!approxEqual(refCap[k], actual.capacity[k], 1e-6) && refCap[k] !== actual.capacity[k]) {
          capDiffs.push({ field: k, expected: refCap[k], actual: actual.capacity[k] });
        }
      }
      secondaryChecks = {
        economicsPassed: econDiffs.length === 0,
        econDiffs,
        capacityPassed: capDiffs.length === 0,
        capDiffs,
        salesCycleExceedsHorizon: actual.salesCycle.exceedsHorizon === (tc.input.businessContext.salesCycleDays > REF_HORIZON_DAYS[tc.input.planningPeriod]),
        historicalMetricsCount: actual.historical.metrics.length,
        diagnosticsCount: actual.diagnostics.length,
        actionPlanCount: actual.actionPlan.length,
      };
    }

    const passed =
      gapCheck.passed &&
      totalCheck.passed &&
      literalChecks.length === 0 &&
      revDiffs.length === 0 &&
      scenarioChecks.every((s) => s.passed) &&
      (!secondaryChecks || (secondaryChecks.economicsPassed && secondaryChecks.capacityPassed && secondaryChecks.salesCycleExceedsHorizon));

    // Verify formatSalesPlanText reflects live funnel counts & overallConversionRate
    const reportText = prod.formatSalesPlanText(actual, tc.input);
    const activeExpected = tc.input.mode === "gap" ? refGap : refTotal;
    const expectedProspectsFormatted = activeExpected.requiredFunnel.prospects.toLocaleString("en-US");
    const expectedDealsFormatted = activeExpected.requiredFunnel.wonDeals.toLocaleString("en-US");
    const expectedOverallPctStr = `${activeExpected.overallConversionRate.toFixed(2)}%`;
    const reportExportMatches =
      reportText.includes(`Prospects / Accounts Contacted: ${expectedProspectsFormatted}`) &&
      reportText.includes(`Won Deals: ${expectedDealsFormatted}`) &&
      reportText.includes(`Overall Prospect-to-Win Rate: ${expectedOverallPctStr}`);

    suite1Results.push({
      id: tc.id,
      name: tc.name,
      passed: passed && reportExportMatches,
      reportExportMatches,
      expectedGap: refGap.requiredFunnel,
      actualGap: actual.incrementalGap.requiredFunnel,
      expectedTotal: refTotal.requiredFunnel,
      actualTotal: actual.totalTarget.requiredFunnel,
      gapDiffs: gapCheck.diffs,
      totalDiffs: totalCheck.diffs,
      literalDiffs: literalChecks,
      revenueSummaryDiffs: revDiffs,
      scenarioChecks,
      secondaryChecks,
    });
  }

  // =========================================================================
  // SUITE 2: Section 23 Expanded Edge Cases & Adversarial Inputs
  // =========================================================================
  const BASE = acceptanceCases[0].input;
  const edgeCases = [];

  function runValidEdge(id, description, input) {
    const refGap = refCalculateFunnelForMode(input, "gap");
    const refTotal = refCalculateFunnelForMode(input, "total");
    const act = prod.analyzeFunnel(input);
    const gCmp = compareFunnelResult(`${id} (gap)`, refGap, act.incrementalGap);
    const tCmp = compareFunnelResult(`${id} (total)`, refTotal, act.totalTarget);
    edgeCases.push({
      id,
      type: "engine_edge",
      description,
      passed: gCmp.passed && tCmp.passed,
      expectedGap: { status: refGap.status, funnel: refGap.requiredFunnel },
      actualGap: { status: act.incrementalGap.status, funnel: act.incrementalGap.requiredFunnel, reason: act.incrementalGap.statusReason },
      expectedTotal: { status: refTotal.status, funnel: refTotal.requiredFunnel },
      actualTotal: { status: act.totalTarget.status, funnel: act.totalTarget.requiredFunnel, reason: act.totalTarget.statusReason },
      gapDiffs: gCmp.diffs,
      totalDiffs: tCmp.diffs,
    });
  }

  function runRejectionEdge(id, description, rawPayload) {
    const schemaResult = prod.calculatorInputSchema.safeParse(rawPayload);
    let thrownCode = null;
    try {
      prod.validateCalculatorInput(rawPayload);
    } catch (err) {
      thrownCode = err?.code ?? "ERROR";
    }
    edgeCases.push({
      id,
      type: "validation_rejection",
      description,
      passed: !schemaResult.success && thrownCode !== null,
      schemaAccepted: schemaResult.success,
      validationErrorCode: thrownCode,
    });
  }

  runValidEdge("EDGE-01", "Zero deal value (V = 0, T = 100k, E = 40k) -> UNAVAILABLE", {
    ...BASE,
    averageDealValue: 0,
  });
  runRejectionEdge("EDGE-02", "Missing averageDealValue (undefined) -> schema rejected", {
    ...BASE,
    averageDealValue: undefined,
  });
  runValidEdge("EDGE-03", "Zero target & zero expected (T=0, E=0, V=0, all rates=0) -> VALID zero funnel, attainment N/A", {
    ...BASE,
    targetRevenue: 0,
    currentExpectedRevenue: 0,
    averageDealValue: 0,
    assumptions: {
      contactToBookingRate: 0,
      meetingAttendanceRate: 0,
      qualificationRate: 0,
      opportunityWinRate: 0,
    },
  });
  runValidEdge("EDGE-04", "Zero target with positive expected (T=0, E=50k) -> VALID zero funnel, attainment null", {
    ...BASE,
    targetRevenue: 0,
    currentExpectedRevenue: 50_000,
  });
  runValidEdge("EDGE-05", "Zero conversion rate (0% booking) -> IMPOSSIBLE", {
    ...BASE,
    assumptions: { ...BASE.assumptions, contactToBookingRate: 0 },
  });
  runValidEdge("EDGE-06", "Zero conversion rate (0% attendance, 0% win) -> IMPOSSIBLE", {
    ...BASE,
    assumptions: { ...BASE.assumptions, meetingAttendanceRate: 0, opportunityWinRate: 0 },
  });
  runValidEdge("EDGE-07", "Tiny conversion rate (0.01% booking, 100%/100%/100%)", {
    ...BASE,
    mode: "total",
    targetRevenue: 10_000,
    currentExpectedRevenue: 0,
    averageDealValue: 10_000,
    assumptions: {
      contactToBookingRate: 0.01,
      meetingAttendanceRate: 100,
      qualificationRate: 100,
      opportunityWinRate: 100,
    },
  });
  runValidEdge("EDGE-08", "All 0.01% tiny conversion rates (T=10k, V=10k)", {
    ...BASE,
    mode: "total",
    targetRevenue: 10_000,
    currentExpectedRevenue: 0,
    averageDealValue: 10_000,
    assumptions: {
      contactToBookingRate: 0.01,
      meetingAttendanceRate: 0.01,
      qualificationRate: 0.01,
      opportunityWinRate: 0.01,
    },
  });
  runValidEdge("EDGE-09", "100% conversion rates across all 4 stages (T=55k, V=10k -> 6 across all)", {
    ...BASE,
    mode: "total",
    targetRevenue: 55_000,
    currentExpectedRevenue: 0,
    averageDealValue: 10_000,
    assumptions: {
      contactToBookingRate: 100,
      meetingAttendanceRate: 100,
      qualificationRate: 100,
      opportunityWinRate: 100,
    },
  });
  runValidEdge("EDGE-10", "Decimal percentages (12.34% / 56.78% / 23.45% / 19.87%)", {
    ...BASE,
    assumptions: {
      contactToBookingRate: 12.34,
      meetingAttendanceRate: 56.78,
      qualificationRate: 23.45,
      opportunityWinRate: 19.87,
    },
  });
  runValidEdge("EDGE-11", "Fractional money (T=1234.56, E=234.56, V=123.45)", {
    ...BASE,
    targetRevenue: 1234.56,
    currentExpectedRevenue: 234.56,
    averageDealValue: 123.45,
    assumptions: {
      contactToBookingRate: 12.34,
      meetingAttendanceRate: 80.5,
      qualificationRate: 25.25,
      opportunityWinRate: 20.1,
    },
  });
  runValidEdge("EDGE-12", "Very large money (T=1,000,000,000, E=0, V=100,000)", {
    ...BASE,
    mode: "total",
    targetRevenue: 1_000_000_000,
    currentExpectedRevenue: 0,
    averageDealValue: 100_000,
  });
  // Adversarial epsilon boundary probe!
  runValidEdge("EDGE-13", "Adversarial epsilon probe 1 (T=1,000,000,001, E=0, V=1,000,000,000 -> exact ceil is 2)", {
    ...BASE,
    mode: "total",
    targetRevenue: 1_000_000_001,
    currentExpectedRevenue: 0,
    averageDealValue: 1_000_000_000,
    assumptions: {
      contactToBookingRate: 100,
      meetingAttendanceRate: 100,
      qualificationRate: 100,
      opportunityWinRate: 100,
    },
  });
  runValidEdge("EDGE-14", "Adversarial epsilon probe 2 (T=1e12, E=0, V=999,999,999,999 -> exact ceil is 2)", {
    ...BASE,
    mode: "total",
    targetRevenue: 1_000_000_000_000,
    currentExpectedRevenue: 0,
    averageDealValue: 999_999_999_999,
    assumptions: {
      contactToBookingRate: 100,
      meetingAttendanceRate: 100,
      qualificationRate: 100,
      opportunityWinRate: 100,
    },
  });
  runValidEdge("EDGE-15", "Adversarial scale probe (T=1e12, V=1, all rates 0.01%)", {
    ...BASE,
    mode: "total",
    targetRevenue: 1_000_000_000_000,
    currentExpectedRevenue: 0,
    averageDealValue: 1,
    assumptions: {
      contactToBookingRate: 0.01,
      meetingAttendanceRate: 0.01,
      qualificationRate: 0.01,
      opportunityWinRate: 0.01,
    },
  });
  runValidEdge("EDGE-16", "Exact revenue equality (T = E = 100,000)", {
    ...BASE,
    targetRevenue: 100_000,
    currentExpectedRevenue: 100_000,
  });

  // Negative, NaN, Infinity, string, >100%, >MAX_MONETARY_VALUE rejections
  runRejectionEdge("EDGE-17", "Negative targetRevenue (-1)", { ...BASE, targetRevenue: -1 });
  runRejectionEdge("EDGE-18", "Negative currentExpectedRevenue (-0.01)", {
    ...BASE,
    currentExpectedRevenue: -0.01,
  });
  runRejectionEdge("EDGE-19", "Negative averageDealValue (-100)", {
    ...BASE,
    averageDealValue: -100,
  });
  runRejectionEdge("EDGE-20", "Negative conversion rate (-5%)", {
    ...BASE,
    assumptions: { ...BASE.assumptions, contactToBookingRate: -5 },
  });
  runRejectionEdge("EDGE-21", "Rate > 100% (100.01%)", {
    ...BASE,
    assumptions: { ...BASE.assumptions, opportunityWinRate: 100.01 },
  });
  runRejectionEdge("EDGE-22", "NaN number input", { ...BASE, targetRevenue: Number.NaN });
  runRejectionEdge("EDGE-23", "Infinity number input", {
    ...BASE,
    currentExpectedRevenue: Number.POSITIVE_INFINITY,
  });
  runRejectionEdge("EDGE-24", "NaN string input ('NaN')", { ...BASE, targetRevenue: "NaN" });
  runRejectionEdge("EDGE-25", "Infinity string input ('Infinity')", {
    ...BASE,
    averageDealValue: "Infinity",
  });
  runRejectionEdge("EDGE-26", "Numeric string input ('100000')", {
    ...BASE,
    targetRevenue: "100000",
  });
  runRejectionEdge("EDGE-27", "Exceeds MAX_MONETARY_VALUE (1e12 + 1)", {
    ...BASE,
    targetRevenue: 1e12 + 1,
  });
  runRejectionEdge("EDGE-28", "Unknown extra property rejected by .strict()", {
    ...BASE,
    unexpectedField: 123,
  });

  // Currency & Period invariance check
  const invarianceDiffs = [];
  for (const currency of ["USD", "INR", "GBP", "EUR"]) {
    for (const planningPeriod of ["monthly", "quarterly", "annual"]) {
      const a = prod.analyzeFunnel({ ...BASE, currency, planningPeriod });
      const b = prod.analyzeFunnel(BASE);
      if (
        JSON.stringify(a.incrementalGap.requiredFunnel) !==
          JSON.stringify(b.incrementalGap.requiredFunnel) ||
        JSON.stringify(a.totalTarget.requiredFunnel) !==
          JSON.stringify(b.totalTarget.requiredFunnel)
      ) {
        invarianceDiffs.push({ currency, planningPeriod });
      }
      if (a.salesCycle.planningHorizonDays !== REF_HORIZON_DAYS[planningPeriod]) {
        invarianceDiffs.push({ currency, planningPeriod, horizonMismatch: a.salesCycle.planningHorizonDays });
      }
    }
  }
  edgeCases.push({
    id: "EDGE-29",
    type: "invariance",
    description: "Currency (USD/INR/GBP/EUR) & Period (monthly/quarterly/annual) count invariance",
    passed: invarianceDiffs.length === 0,
    diffs: invarianceDiffs,
  });

  // =========================================================================
  // SUITE 3: 10,000 Reproducible Randomized Valid Input Cases (SEED=20261211)
  // =========================================================================
  const rng = createSeededRng(SEED);
  const RANDOM_COUNT = 10_000;
  let validComparisons = 0;
  let matchingResults = 0;
  let mismatches = 0;
  let maxAbsoluteDiscrepancy = 0;
  let maxRelativeDiscrepancy = 0;
  let maxAttainmentAbsDiscrepancy = 0;
  let maxPipelineAbsDiscrepancy = 0;
  let invariantViolations = 0;
  const failingCases = [];
  const invariantFailureSamples = [];

  const currencies = ["USD", "INR", "GBP", "EUR"];
  const periods = ["monthly", "quarterly", "annual"];

  for (let i = 0; i < RANDOM_COUNT; i++) {
    // Generate clean decimal inputs across 5 orders of magnitude + tiny 0.01%..100% rates
    const scalePow = Math.floor(rng() * 6); // 10^0 .. 10^5 multiplier
    const targetRevenue =
      i % 200 === 0 ? 0 : Math.round((1 + rng() * 9999) * 10 ** scalePow) / 100;
    const expectedFactor = i % 50 === 0 ? 1 : rng() * 1.25;
    const currentExpectedRevenue = Math.round(targetRevenue * expectedFactor * 100) / 100;
    const averageDealValue = Math.max(
      1,
      Math.round((10 + rng() * 5000) * 10 ** Math.floor(rng() * 4)) / 100
    );

    const genRate = (idx) => {
      if (idx % 120 === 0) return 0.01;
      if (idx % 120 === 1) return 100;
      return Math.max(0.01, Math.min(100, Math.round((0.01 + rng() * 99.99) * 100) / 100));
    };

    const input = {
      currency: currencies[i % currencies.length],
      planningPeriod: periods[i % periods.length],
      revenueMeasurement: "closed_won",
      mode: i % 2 === 0 ? "gap" : "total",
      targetRevenue,
      currentExpectedRevenue,
      averageDealValue,
      assumptions: {
        contactToBookingRate: genRate(i + 1),
        meetingAttendanceRate: genRate(i + 2),
        qualificationRate: genRate(i + 3),
        opportunityWinRate: genRate(i + 4),
      },
    };

    const refTotal = refCalculateFunnelForMode(input, "total");
    const refGap = refCalculateFunnelForMode(input, "gap");
    const actual = prod.analyzeFunnel(input);

    validComparisons++;

    const totalCmp = compareFunnelResult(`rand-${i}-total`, refTotal, actual.totalTarget);
    const gapCmp = compareFunnelResult(`rand-${i}-gap`, refGap, actual.incrementalGap);

    for (const cmp of [totalCmp, gapCmp]) {
      if (cmp.maxAbsStageDiff > maxAbsoluteDiscrepancy) maxAbsoluteDiscrepancy = cmp.maxAbsStageDiff;
      if (cmp.maxRelStageDiff > maxRelativeDiscrepancy) maxRelativeDiscrepancy = cmp.maxRelStageDiff;
      for (const d of cmp.diffs) {
        if (d.field === "attainmentPercentage" && d.expected !== null && d.actual !== null) {
          const ad = Math.abs(d.expected - d.actual);
          if (ad > maxAttainmentAbsDiscrepancy) maxAttainmentAbsDiscrepancy = ad;
        }
        if (d.field === "nominalQualifiedPipelineValue" && d.absDiff !== undefined) {
          if (d.absDiff > maxPipelineAbsDiscrepancy) maxPipelineAbsDiscrepancy = d.absDiff;
        }
      }
    }

    if (totalCmp.passed && gapCmp.passed) {
      matchingResults++;
    } else {
      mismatches++;
      if (failingCases.length < 25) {
        failingCases.push({
          caseIndex: i,
          input,
          totalDiffs: totalCmp.diffs,
          gapDiffs: gapCmp.diffs,
        });
      }
    }

    // Mathematical invariants (check on all 10,000 cases)
    const invErrors = [];
    for (const [mLabel, f] of [
      ["total", actual.totalTarget.requiredFunnel],
      ["gap", actual.incrementalGap.requiredFunnel],
    ]) {
      for (const st of [
        "prospects",
        "bookedMeetings",
        "attendedMeetings",
        "qualifiedOpportunities",
        "wonDeals",
      ]) {
        if (!Number.isInteger(f[st]) || f[st] < 0) {
          invErrors.push(`${mLabel}.${st} not non-negative integer: ${f[st]}`);
        }
      }
      if (
        !(
          f.prospects >= f.bookedMeetings &&
          f.bookedMeetings >= f.attendedMeetings &&
          f.attendedMeetings >= f.qualifiedOpportunities &&
          f.qualifiedOpportunities >= f.wonDeals
        )
      ) {
        invErrors.push(`${mLabel} stage ordering violated: ${JSON.stringify(f)}`);
      }
    }
    // Gap <= Total when expected >= 0
    for (const st of [
      "prospects",
      "bookedMeetings",
      "attendedMeetings",
      "qualifiedOpportunities",
      "wonDeals",
    ]) {
      if (actual.incrementalGap.requiredFunnel[st] > actual.totalTarget.requiredFunnel[st]) {
        invErrors.push(`gap.${st} (${actual.incrementalGap.requiredFunnel[st]}) > total.${st} (${actual.totalTarget.requiredFunnel[st]})`);
      }
    }
    // Determinism & Monotonicity checks (on every 10th case for speed while still covering 1,000 checks each, or all 10,000!)
    // Actually analyzeFunnel is ultra-fast (~5-10us), so we can run ALL invariants on ALL 10,000 cases!
    const actualRepeat = prod.analyzeFunnel(input);
    if (
      JSON.stringify(actual.totalTarget.requiredFunnel) !==
        JSON.stringify(actualRepeat.totalTarget.requiredFunnel) ||
      JSON.stringify(actual.incrementalGap.requiredFunnel) !==
        JSON.stringify(actualRepeat.incrementalGap.requiredFunnel)
    ) {
      invErrors.push("Determinism violated");
    }

    // Monotonicity in R (targetRevenue)
    const higherR = prod.calculateFunnelForMode(
      { ...input, targetRevenue: Math.min(1e12, input.targetRevenue + 1000) },
      "total"
    );
    for (const st of ["wonDeals", "qualifiedOpportunities", "attendedMeetings", "bookedMeetings", "prospects"]) {
      if (higherR.requiredFunnel[st] < actual.totalTarget.requiredFunnel[st]) {
        invErrors.push(`Monotonicity in R violated at ${st}`);
      }
    }

    // Monotonicity in V (averageDealValue)
    const higherV = prod.calculateFunnelForMode(
      { ...input, averageDealValue: Math.min(1e12, input.averageDealValue * 1.25) },
      "total"
    );
    for (const st of ["wonDeals", "qualifiedOpportunities", "attendedMeetings", "bookedMeetings", "prospects"]) {
      if (higherV.requiredFunnel[st] > actual.totalTarget.requiredFunnel[st]) {
        invErrors.push(`Inverse monotonicity in V violated at ${st}`);
      }
    }

    // Monotonicity in stage rate (qualificationRate)
    const higherRate = prod.calculateFunnelForMode(
      {
        ...input,
        assumptions: {
          ...input.assumptions,
          qualificationRate: Math.min(100, input.assumptions.qualificationRate + 5),
        },
      },
      "total"
    );
    for (const st of ["wonDeals", "qualifiedOpportunities", "attendedMeetings", "bookedMeetings", "prospects"]) {
      if (higherRate.requiredFunnel[st] > actual.totalTarget.requiredFunnel[st]) {
        invErrors.push(`Inverse monotonicity in rate violated at ${st}`);
      }
    }

    if (invErrors.length > 0) {
      invariantViolations++;
      if (invariantFailureSamples.length < 20) {
        invariantFailureSamples.push({ caseIndex: i, input, invErrors });
      }
    }
  }

  const report = {
    meta: {
      auditor: "Agent 04 — Independent Verification & Adversarial QA",
      timestamp: new Date().toISOString(),
      repoRoot: REPO_ROOT,
      prng: {
        algorithm: "32-bit LCG (1664525 * state + 1013904223) >>> 0",
        seed: SEED,
      },
      referenceImplementation: "Exact BigInt rational arithmetic num/den with exact ceilRational",
    },
    summary: {
      acceptanceCasesTotal: suite1Results.length,
      acceptanceCasesPassed: suite1Results.filter((r) => r.passed).length,
      acceptanceCasesFailed: suite1Results.filter((r) => !r.passed).length,
      edgeCasesTotal: edgeCases.length,
      edgeCasesPassed: edgeCases.filter((r) => r.passed).length,
      edgeCasesFailed: edgeCases.filter((r) => !r.passed).length,
      randomizedCasesAttempted: RANDOM_COUNT,
      randomizedValidComparisons: validComparisons,
      randomizedMatchingResults: matchingResults,
      randomizedMismatches: mismatches,
      randomizedInvariantViolations: invariantViolations,
      maxAbsoluteStageDiscrepancy: maxAbsoluteDiscrepancy,
      maxRelativeStageDiscrepancy: maxRelativeDiscrepancy,
      maxAttainmentAbsDiscrepancy,
      maxPipelineAbsDiscrepancy,
    },
    suite1AcceptanceCases: suite1Results,
    suite2EdgeCases: edgeCases,
    suite3RandomizedSummary: {
      seed: SEED,
      casesAttempted: RANDOM_COUNT,
      validComparisons,
      matchingResults,
      mismatches,
      invariantViolations,
      maxAbsoluteStageDiscrepancy: maxAbsoluteDiscrepancy,
      maxRelativeStageDiscrepancy: maxRelativeDiscrepancy,
      failingCases,
      invariantFailureSamples,
    },
  };

  mkdirSync(dirname(OUTPUT_JSON_PATH), { recursive: true });
  writeFileSync(OUTPUT_JSON_PATH, `${JSON.stringify(report, null, 2)}\n`, "utf8");

  console.log(JSON.stringify(report.summary, null, 2));
  if (report.suite2EdgeCases.some((e) => !e.passed)) {
    console.log("\nEDGE CASE MISMATCHES:");
    console.log(JSON.stringify(report.suite2EdgeCases.filter((e) => !e.passed), null, 2));
  }
  if (failingCases.length > 0) {
    console.log("\nRANDOMIZED MISMATCH SAMPLES:");
    console.log(JSON.stringify(failingCases.slice(0, 5), null, 2));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
