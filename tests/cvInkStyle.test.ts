import { describe, expect, it } from "vitest";
import { cvInkStyle } from "../src/components/rubrics/cvInkStyle";

describe("CV pen styles", () => {
  it("keeps a note's shape stable while varying shapes across notes", () => {
    const notes = Array.from({ length: 30 }, (_, index) => ({
      targetBulletId: `exp-0-b-${index}`,
      targetPhrase: `achievement ${index}`,
      sentiment: "good" as const,
    }));
    expect(cvInkStyle(notes[0])).toEqual(cvInkStyle(notes[0]));
    expect(new Set(notes.map(note => cvInkStyle(note).shape)).size).toBeGreaterThan(2);
  });

  it("keeps replacement suggestions as strikethroughs", () => {
    expect(cvInkStyle({ targetPhrase: "vague", replacementText: "specific result" }).shape).toBe("strikethrough");
  });
});
