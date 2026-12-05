import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import StrictInterviewFocus from "../src/components/proctor/StrictInterviewFocus";

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it("reminds strict interview candidates and asks them to refocus after leaving the tab", () => {
  const { rerender } = render(<StrictInterviewFocus enabled />);
  expect(screen.getByRole("note").textContent).toMatch(/không chuyển tab/i);
  expect(screen.queryByRole("alertdialog")).toBeNull();
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
  fireEvent(document, new Event("visibilitychange"));
  const dialog = screen.getByRole("alertdialog");
  expect(dialog.textContent).toMatch(/quay lại/i);
  const button = screen.getByRole("button", { name: /tiếp tục phỏng vấn/i });
  expect(document.activeElement).toBe(button);
  fireEvent.click(button);
  expect(screen.queryByRole("alertdialog")).toBeNull();
  fireEvent(window, new Event("blur"));
  expect(screen.getByRole("alertdialog")).toBeTruthy();
  rerender(<StrictInterviewFocus enabled={false} />);
  expect(screen.queryByRole("alertdialog")).toBeNull();
});

it("does not warn in normal mode and removes focus listeners when disabled", () => {
  const { rerender } = render(<StrictInterviewFocus enabled={false} />);
  fireEvent(window, new Event("blur"));
  expect(screen.queryByRole("note")).toBeNull();
  expect(screen.queryByRole("alertdialog")).toBeNull();
  rerender(<StrictInterviewFocus enabled />);
  rerender(<StrictInterviewFocus enabled={false} />);
  fireEvent(window, new Event("blur"));
  expect(screen.queryByRole("alertdialog")).toBeNull();
});
