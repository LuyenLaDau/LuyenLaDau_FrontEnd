import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import CodingSplitPane from "../src/pages/live-coding/components/CodingSplitPane";

describe("coding workspace resizing", () => {
  it("supports keyboard resizing, bounds and restoring the default", () => {
    render(<CodingSplitPane direction="horizontal" label="Đề bài và code" initialSize={38}
      first={<textarea defaultValue="draft" />} second={<div>Code</div>} />);
    const handle = screen.getByRole("separator", { name: "Đề bài và code" });
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(handle.getAttribute("aria-valuenow")).toBe("40");
    fireEvent.keyDown(handle, { key: "End" });
    expect(handle.getAttribute("aria-valuenow")).toBe("80");
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(handle.getAttribute("aria-valuenow")).toBe("80");
    fireEvent.doubleClick(handle);
    expect(handle.getAttribute("aria-valuenow")).toBe("38");
    expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe("draft");
  });

  it("drags vertically with pointer capture and stops on cancellation", () => {
    vi.stubGlobal("PointerEvent", MouseEvent);
    const { container } = render(<CodingSplitPane direction="vertical" label="Editor và kiểm thử" initialSize={60}
      first={<div>Editor</div>} second={<div>Tests</div>} />);
    const group = container.firstElementChild as HTMLElement;
    vi.spyOn(group, "getBoundingClientRect").mockReturnValue({ top: 100, left: 0, width: 800, height: 500 } as DOMRect);
    const handle = screen.getByRole("separator");
    handle.setPointerCapture = vi.fn();
    handle.hasPointerCapture = () => false;
    fireEvent.pointerDown(handle, { clientY: 400, button: 0 });
    fireEvent.pointerMove(handle, { clientY: 450 });
    expect(handle.getAttribute("aria-valuenow")).toBe("70");
    fireEvent.pointerCancel(handle);
    fireEvent.pointerMove(handle, { clientY: 200 });
    expect(handle.getAttribute("aria-valuenow")).toBe("70");
    vi.unstubAllGlobals();
  });
});
