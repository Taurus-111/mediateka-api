import { describe, it, expect } from "vitest";
import { applyCompletionRule } from "./completion-rule.ts";
import { ZodError } from "zod";

describe("applyCompletionRule", () => {
  const now = new Date();

  it("should allow setting rating when status is completed", () => {
    const result = applyCompletionRule(
      { status: "planned", rating: null, completedAt: null },
      { status: "completed", rating: 5 },
      now
    );
    expect(result).toEqual({
      status: "completed",
      rating: 5,
      completedAt: now,
    });
  });

  it("should throw error if rating is provided for non-completed status", () => {
    expect(() =>
      applyCompletionRule(
        { status: "planned", rating: null, completedAt: null },
        { status: "in_progress", rating: 4 },
        now
      )
    ).toThrow(ZodError);
  });
});
