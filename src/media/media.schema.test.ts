import { describe, it, expect } from "vitest";
import { listMediaQuerySchema, createMediaSchema } from "./media.schema.ts";
import { ZodError } from "zod";

describe("listMediaQuerySchema sort validation", () => {
  it("should allow valid sort values", () => {
    expect(listMediaQuerySchema.parse({ sort: "rating_asc" })).toEqual({
      sort: "rating_asc",
      order: "desc",
      page: 1,
      perPage: 20,
    });
    expect(listMediaQuerySchema.parse({ sort: "rating_desc" })).toEqual({
      sort: "rating_desc",
      order: "desc",
      page: 1,
      perPage: 20,
    });
  });

  it("should allow omitting sort", () => {
    expect(listMediaQuerySchema.parse({})).toEqual({
      order: "desc",
      page: 1,
      perPage: 20,
    });
  });

  it("should validate search parameter correctly", () => {
    expect(listMediaQuerySchema.parse({ search: "  matrix  " })).toEqual({
      search: "matrix",
      order: "desc",
      page: 1,
      perPage: 20,
    });
    expect(() => listMediaQuerySchema.parse({ search: "" })).toThrow(ZodError);
    expect(() => listMediaQuerySchema.parse({ search: "   " })).toThrow(ZodError);
  });

  it("should validate type parameter correctly", () => {
    expect(listMediaQuerySchema.parse({ type: "book" })).toEqual({
      type: "book",
      order: "desc",
      page: 1,
      perPage: 20,
    });
    expect(() => listMediaQuerySchema.parse({ type: "invalid_type" })).toThrow(
      ZodError,
    );
  });

  it("should validate order parameter", () => {
    expect(listMediaQuerySchema.parse({ order: "asc" })).toEqual({
      order: "asc",
      page: 1,
      perPage: 20,
    });
    expect(() => listMediaQuerySchema.parse({ order: "invalid" })).toThrow(
      ZodError,
    );
  });

  it("should throw ZodError for invalid sort value", () => {
    expect(() => listMediaQuerySchema.parse({ sort: "invalid_sort" })).toThrow(
      ZodError,
    );
  });
});

describe("media notes validation", () => {
  it("should validate notes correctly in createMediaSchema", () => {
    const valid = createMediaSchema.parse({
      title: "Test Book",
      type: "book",
      notes: "Great read!",
    });
    expect(valid.notes).toBe("Great read!");

    // Trims whitespace
    const trimmed = createMediaSchema.parse({
      title: "Test Book",
      type: "book",
      notes: "  Awesome movie  ",
    });
    expect(trimmed.notes).toBe("Awesome movie");

    // Empty string or whitespace-only becomes null
    const emptyNotes = createMediaSchema.parse({
      title: "Test Book",
      type: "book",
      notes: "",
    });
    expect(emptyNotes.notes).toBeNull();

    const whitespaceNotes = createMediaSchema.parse({
      title: "Test Book",
      type: "book",
      notes: "   ",
    });
    expect(whitespaceNotes.notes).toBeNull();

    // Explicit null
    const nullNotes = createMediaSchema.parse({
      title: "Test Book",
      type: "book",
      notes: null,
    });
    expect(nullNotes.notes).toBeNull();

    // Exceeded max length
    expect(() =>
      createMediaSchema.parse({
        title: "Test Book",
        type: "book",
        notes: "a".repeat(1001),
      }),
    ).toThrow(ZodError);
  });
});
