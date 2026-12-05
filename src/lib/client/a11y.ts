export type ConfirmationSubmissionType =
  | "REQUIREMENT"
  | "NETWORK_COMMUNITY"
  | "NETWORK_CONTRIBUTOR"
  | "NETWORK_SERVICE_PROVIDER"
  | "RESEARCH";

export interface ConfirmationContext {
  submissionType: ConfirmationSubmissionType;
  referenceCode: string;
  status: string;
  submittedAt: string;
}

const CONFIRMATION_STORAGE_KEY = "jas_funnel_confirmation_v1";
const VALID_SUBMISSION_TYPES = new Set<string>([
  "REQUIREMENT",
  "NETWORK_COMMUNITY",
  "NETWORK_CONTRIBUTOR",
  "NETWORK_SERVICE_PROVIDER",
  "RESEARCH",
]);

let inMemoryConfirmation: ConfirmationContext | null = null;

function sanitizeFieldToken(fieldName: string): string {
  return fieldName.trim().replace(/[^a-zA-Z0-9_-]/g, "-");
}

/**
 * Returns a deterministic DOM id for a field's error message element (`aria-describedby`).
 */
export function buildFieldErrorId(fieldName: string): string {
  return `${sanitizeFieldToken(fieldName)}-error`;
}

/**
 * Returns a deterministic DOM id for a field's description/hint element (`aria-describedby`).
 */
export function buildFieldDescriptionId(fieldName: string): string {
  return `${sanitizeFieldToken(fieldName)}-description`;
}

/**
 * Checks whether the user prefers reduced motion. Safe during SSR.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function isConfirmationContext(value: unknown): value is ConfirmationContext {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<ConfirmationContext>;
  return (
    typeof candidate.submissionType === "string" &&
    VALID_SUBMISSION_TYPES.has(candidate.submissionType) &&
    typeof candidate.referenceCode === "string" &&
    candidate.referenceCode.length > 0 &&
    typeof candidate.status === "string" &&
    candidate.status.length > 0 &&
    typeof candidate.submittedAt === "string" &&
    candidate.submittedAt.length > 0
  );
}

/**
 * Stores ONLY `{ submissionType, referenceCode, status, submittedAt }` in
 * sessionStorage (with an in-memory fallback) — never PII or requirement descriptions,
 * and never in URLs.
 */
export function saveConfirmationContext(context: ConfirmationContext): void {
  const safeContext: ConfirmationContext = {
    submissionType: context.submissionType,
    referenceCode: context.referenceCode,
    status: context.status,
    submittedAt: context.submittedAt,
  };

  inMemoryConfirmation = safeContext;

  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(CONFIRMATION_STORAGE_KEY, JSON.stringify(safeContext));
    } catch {
      // Fall back to in-memory store if sessionStorage is unavailable.
    }
  }
}

/**
 * Reads the persisted confirmation context from sessionStorage or in-memory fallback.
 */
export function readConfirmationContext(): ConfirmationContext | null {
  if (typeof window !== "undefined") {
    try {
      const raw = window.sessionStorage.getItem(CONFIRMATION_STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (isConfirmationContext(parsed)) {
          inMemoryConfirmation = parsed;
          return parsed;
        }
      }
    } catch {
      // Ignore storage/parse errors and fall back to memory.
    }
  }

  return inMemoryConfirmation;
}

/**
 * Clears the stored confirmation context from both sessionStorage and memory.
 */
export function clearConfirmationContext(): void {
  inMemoryConfirmation = null;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(CONFIRMATION_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  }
}

export interface DiagnosticHandoffContext {
  suggestedCategories: string[];
  safeSummary: Record<string, unknown>;
  createdAt: string;
}

const DIAGNOSTIC_HANDOFF_KEY = "jas_funnel_diagnostic_handoff_v1";
let inMemoryDiagnosticHandoff: DiagnosticHandoffContext | null = null;

export function saveDiagnosticHandoff(handoff: DiagnosticHandoffContext): void {
  inMemoryDiagnosticHandoff = handoff;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(DIAGNOSTIC_HANDOFF_KEY, JSON.stringify(handoff));
    } catch {
      // Fallback to memory.
    }
  }
}

export function readDiagnosticHandoff(): DiagnosticHandoffContext | null {
  if (typeof window !== "undefined") {
    try {
      const raw = window.sessionStorage.getItem(DIAGNOSTIC_HANDOFF_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<DiagnosticHandoffContext>;
        if (
          parsed &&
          Array.isArray(parsed.suggestedCategories) &&
          parsed.safeSummary &&
          typeof parsed.safeSummary === "object"
        ) {
          inMemoryDiagnosticHandoff = parsed as DiagnosticHandoffContext;
          return inMemoryDiagnosticHandoff;
        }
      }
    } catch {
      // Fallback to memory.
    }
  }
  return inMemoryDiagnosticHandoff;
}

export function clearDiagnosticHandoff(): void {
  inMemoryDiagnosticHandoff = null;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(DIAGNOSTIC_HANDOFF_KEY);
    } catch {
      // Ignore.
    }
  }
}

export interface QuickEnquiryHandoffContext {
  fullName?: string;
  email?: string;
  phone?: string;
  companyName?: string;
  requirementCategory?: string;
  requirementDescription?: string;
  createdAt: string;
}

const QUICK_ENQUIRY_HANDOFF_KEY = "jas_funnel_quick_enquiry_handoff_v1";
let inMemoryQuickEnquiryHandoff: QuickEnquiryHandoffContext | null = null;

export function saveQuickEnquiryHandoff(handoff: QuickEnquiryHandoffContext): void {
  inMemoryQuickEnquiryHandoff = handoff;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(QUICK_ENQUIRY_HANDOFF_KEY, JSON.stringify(handoff));
    } catch {
      // Fallback to memory.
    }
  }
}

export function readQuickEnquiryHandoff(): QuickEnquiryHandoffContext | null {
  if (typeof window !== "undefined") {
    try {
      const raw = window.sessionStorage.getItem(QUICK_ENQUIRY_HANDOFF_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<QuickEnquiryHandoffContext>;
        if (parsed && typeof parsed === "object") {
          inMemoryQuickEnquiryHandoff = parsed as QuickEnquiryHandoffContext;
          return inMemoryQuickEnquiryHandoff;
        }
      }
    } catch {
      // Fallback to memory.
    }
  }
  return inMemoryQuickEnquiryHandoff;
}

export function clearQuickEnquiryHandoff(): void {
  inMemoryQuickEnquiryHandoff = null;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(QUICK_ENQUIRY_HANDOFF_KEY);
    } catch {
      // Ignore.
    }
  }
}
