import type { AnalyticsEventInput } from "@/lib/validation/analytics";
import type { AnalyticsEventName } from "@/types/analytics";
import { postJson } from "./api";

export interface AnalyticsEventResponse {
  id: string;
  toolId: string;
  eventName: AnalyticsEventName;
  status: "RECORDED";
  createdAt: string;
}

const VIEWED_SESSION_PREFIX = "jas_tool_viewed_v1:";
const recordedToolViews = new Set<string>();

function buildToolViewSessionKey(payload: AnalyticsEventInput): string {
  const sessionKey = payload.sessionNonce ?? payload.metadata?.sourceRoute ?? "default";
  return `${payload.toolId}:${sessionKey}`;
}

function hasRecordedToolView(key: string): boolean {
  if (recordedToolViews.has(key)) {
    return true;
  }
  if (typeof window !== "undefined") {
    try {
      return window.sessionStorage.getItem(`${VIEWED_SESSION_PREFIX}${key}`) === "1";
    } catch {
      return false;
    }
  }
  return false;
}

function markToolViewRecorded(key: string): void {
  recordedToolViews.add(key);
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(`${VIEWED_SESSION_PREFIX}${key}`, "1");
    } catch {
      // Ignore sessionStorage restrictions (e.g. private browsing).
    }
  }
}

/**
 * Sends a strictly allowlisted analytics event to `POST /api/events`.
 * Never throws, and deduplicates `tool_viewed` per session key to guard against
 * React Strict Mode double-mount.
 */
export async function trackToolEvent(payload: AnalyticsEventInput): Promise<void> {
  try {
    if (payload.eventName === "tool_viewed") {
      const key = buildToolViewSessionKey(payload);
      if (hasRecordedToolView(key)) {
        return;
      }
      // Mark before awaiting network so concurrent Strict Mode mounts deduplicate.
      markToolViewRecorded(key);
    }

    await postJson<AnalyticsEventInput, AnalyticsEventResponse>("/api/events", payload);
  } catch {
    // Analytics must never interrupt user workflows or throw unhandled errors.
  }
}
