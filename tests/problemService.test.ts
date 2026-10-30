import { beforeEach, expect, it, vi } from "vitest";
import problemService from "../src/services/problemService";

const { post } = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock("../src/api", () => ({ apiClient: { post } }));

beforeEach(() => post.mockResolvedValue({ data: { result: {} } }));

it("allows judging to exceed the shared 30s timeout and supports cancellation", async () => {
  const controller = new AbortController();
  await problemService.submitCode(1, { language: "python", code: "pass" }, controller.signal);
  expect(post).toHaveBeenCalledWith("/api/problems/1/submit", { language: "python", code: "pass" }, {
    timeout: 0, signal: controller.signal,
  });
});

it("lets the backend enforce the sandbox execution timeout", async () => {
  await problemService.runCode(1, { language: "python", code: "pass" });
  expect(post).toHaveBeenCalledWith("/api/problems/1/run", { language: "python", code: "pass" }, {
    timeout: 0, signal: undefined,
  });
});
