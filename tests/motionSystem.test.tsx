import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ScoreCircle from "../src/components/ui/ScoreCircle";
import Button from "../src/components/ui/Button";
import Input from "../src/components/ui/Input";

describe("motion system accessibility & reduced-motion guarantees", () => {
  it("ScoreCircle renders accessible score label and SVG progress ring immediately", () => {
    const { container } = render(<ScoreCircle score={86} maxScore={100} size="lg" />);
    expect(screen.getByRole("img", { name: "Điểm 86/100" })).toBeTruthy();
    expect(container.querySelector(".score-circle__ring-progress")).toBeTruthy();
    expect(container.textContent).toContain("86");
    expect(container.textContent).toContain("/100");
  });

  it("Button sets aria-busy when loading and uses explicit transitions (no transition-all)", () => {
    render(<Button isLoading>Đang xử lý</Button>);
    const button = screen.getByRole("button", { name: "Đang xử lý" });
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.className).not.toContain("transition-all");
  });

  it("Input applies subtle error shake only when error is present", () => {
    const { container, rerender } = render(<Input id="email-check" label="Email" />);
    expect(container.querySelector(".motion-shake")).toBeNull();
    rerender(<Input id="email-check" label="Email" error="Email không hợp lệ" />);
    expect(container.querySelector(".motion-shake")).toBeTruthy();
    expect(screen.getByText("Email không hợp lệ")).toBeTruthy();
  });
});
