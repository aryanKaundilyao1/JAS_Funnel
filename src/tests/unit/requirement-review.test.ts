import { describe, expect, it, vi } from "vitest";
import {
  INTERNAL_AUTH_INTEGRATION_STATUS,
  requireOperatorContext,
  UnauthorizedOperatorError,
  type OperatorContext,
} from "@/lib/internal/authorization";
import {
  listNetworkInterestsForInternalReview,
  transitionNetworkInterestStatus,
} from "@/lib/network/management";
import { InvalidStatusTransitionError } from "@/lib/requirements/repository";
import {
  buildRequirementListFilters,
  executeAuthorizedRequirementReview,
  REVIEW_TRANSITION_RULES,
  ReviewNotesRequiredError,
  validateReviewTransition,
} from "@/lib/requirements/review";
import * as requirementService from "@/lib/requirements/service";

const REVIEWER_OP: OperatorContext = {
  operatorId: "op-reviewer-01",
  role: "REVIEWER",
  authSource: "OPERATOR_CLI",
};

const ADMIN_OP: OperatorContext = {
  operatorId: "op-admin-01",
  role: "ADMIN",
  authSource: "VERIFIED_INTERNAL_AUTH",
};

describe("Internal operator authorization", () => {
  it("marks WorkOS/JAS staff auth as UNVERIFIED", () => {
    expect(INTERNAL_AUTH_INTEGRATION_STATUS).toBe("UNVERIFIED");
  });

  it("rejects missing, empty, or invalid operator contexts", () => {
    expect(() => requireOperatorContext(null)).toThrow(UnauthorizedOperatorError);
    expect(() => requireOperatorContext(undefined)).toThrow(UnauthorizedOperatorError);
    expect(() =>
      requireOperatorContext({ operatorId: "   ", role: "REVIEWER", authSource: "OPERATOR_CLI" })
    ).toThrow(UnauthorizedOperatorError);
    expect(() => requireOperatorContext(REVIEWER_OP, ["ADMIN"])).toThrow(UnauthorizedOperatorError);
  });

  it("accepts valid operator context and trims operatorId", () => {
    const ctx = requireOperatorContext({
      operatorId: "  op-123  ",
      role: "ADMIN",
      authSource: "OPERATOR_CLI",
    });
    expect(ctx.operatorId).toBe("op-123");
    expect(ctx.role).toBe("ADMIN");
  });
});

describe("Requirement review rules and helpers", () => {
  it("documents permitted previous statuses and evidence requirements for all statuses", () => {
    expect(REVIEW_TRANSITION_RULES.VERIFIED.permittedFrom).toContain("PENDING_VERIFICATION");
    expect(REVIEW_TRANSITION_RULES.MATCHING_APPROVED.requiredRoles).toEqual(["ADMIN"]);
    expect(REVIEW_TRANSITION_RULES.REJECTED.requiresNotes).toBe(true);
  });

  it("bounds pagination and sanitizes filters in buildRequirementListFilters", () => {
    expect(buildRequirementListFilters()).toEqual({
      status: undefined,
      sourceToolId: undefined,
      category: undefined,
      limit: 25,
      offset: 0,
    });

    expect(
      buildRequirementListFilters({
        status: "VERIFIED",
        limit: 999,
        offset: -10,
        sourceToolId: "  JAS-TOOL-001 ",
      })
    ).toEqual({
      status: "VERIFIED",
      sourceToolId: "JAS-TOOL-001",
      category: undefined,
      limit: 100,
      offset: 0,
    });
  });

  it("enforces transition validity, role restrictions, and required notes", () => {
    expect(() =>
      validateReviewTransition({
        fromStatus: "PENDING_VERIFICATION",
        toStatus: "REJECTED",
        operator: REVIEWER_OP,
        notes: "   ",
      })
    ).toThrow(ReviewNotesRequiredError);

    expect(() =>
      validateReviewTransition({
        fromStatus: "QUALIFIED",
        toStatus: "MATCHING_APPROVED",
        operator: REVIEWER_OP,
        notes: "Approved for matching",
      })
    ).toThrow(UnauthorizedOperatorError);

    expect(() =>
      validateReviewTransition({
        fromStatus: "PENDING_VERIFICATION",
        toStatus: "CONVERTED",
        operator: ADMIN_OP,
        notes: "Converted directly",
      })
    ).toThrow(InvalidStatusTransitionError);

    const rule = validateReviewTransition({
      fromStatus: "PENDING_VERIFICATION",
      toStatus: "VERIFIED",
      operator: REVIEWER_OP,
    });
    expect(rule.targetStatus).toBe("VERIFIED");
  });

  it("wraps transitionRequirementStatus with operator authorization", async () => {
    const spy = vi.spyOn(requirementService, "transitionRequirementStatus").mockResolvedValueOnce({
      requirement: {
        id: "req-1",
        referenceCode: "REQ-2026-ABCDEF",
        status: "VERIFIED",
        updatedAt: new Date("2026-01-01T00:00:00Z"),
      },
      review: {
        id: "rev-1",
        requirementId: "req-1",
        reviewerRef: "op-reviewer-01",
        previousStatus: "PENDING_VERIFICATION",
        newStatus: "VERIFIED",
        notes: "Verified domain and scope",
        createdAt: new Date("2026-01-01T00:00:00Z"),
      },
    });

    const result = await executeAuthorizedRequirementReview(REVIEWER_OP, {
      requirementId: "req-1",
      newStatus: "VERIFIED",
      notes: "Verified domain and scope",
    });

    expect(spy).toHaveBeenCalledWith({
      requirementId: "req-1",
      reviewerRef: "op-reviewer-01",
      newStatus: "VERIFIED",
      notes: "Verified domain and scope",
    });
    expect(result.requirement?.status).toBe("VERIFIED");
    spy.mockRestore();
  });
});

describe("Network interest management authorization", () => {
  it("requires valid operator context for listing and status transitions", async () => {
    await expect(listNetworkInterestsForInternalReview(null, {}, null)).rejects.toThrow(
      UnauthorizedOperatorError
    );
    await expect(
      transitionNetworkInterestStatus(
        undefined,
        { networkInterestId: "net-1", newStatus: "REVIEWED" },
        null
      )
    ).rejects.toThrow(UnauthorizedOperatorError);
  });
});
