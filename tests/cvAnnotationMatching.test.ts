import { afterEach, describe, expect, it, vi } from "vitest";
import { matchCvAnnotations } from "../src/components/rubrics/cvAnnotationMatching";

afterEach(() => {
  vi.restoreAllMocks();
  delete (Range.prototype as Partial<Range>).getClientRects;
});

describe("CV annotation matching", () => {
  it("anchors a comment to a unique phrase when the full PDF text differs", () => {
    const page = document.createElement("div");
    const layer = document.createElement("div");
    const span = document.createElement("span");
    span.textContent = "RabbitMQ asynchronous booking status notifications";
    layer.appendChild(span);
    page.appendChild(layer);
    vi.spyOn(page, "getBoundingClientRect").mockReturnValue({ left: 0, top: 0 } as DOMRect);
    Object.defineProperty(Range.prototype, "getClientRects", {
      configurable: true,
      value: () => [{ left: 20, top: 40, width: 80, height: 18 }],
    });

    const matches = matchCvAnnotations(layer, page, [{
      targetPhrase: "RabbitMQ (asynchronous booking status notifications via producer/consumer)",
      comment: "Relevant message broker experience",
    }]);

    expect(matches).toHaveLength(1);
    expect(matches[0].boxes[0]).toEqual({ x: 20, y: 40, width: 80, height: 18 });
  });
});
