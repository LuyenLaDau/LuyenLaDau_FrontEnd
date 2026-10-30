import { beforeEach, expect, it, vi } from "vitest";
import questionBankService from "../src/services/questionBankService";

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("../src/api", () => ({ apiClient: { get } }));
beforeEach(() => get.mockResolvedValue({ data: { result: {} } }));

it("forwards filters and cancellation to the question list request", async () => {
  const signal = new AbortController().signal;
  const params = { category: "Technical", level: "Junior", keyword: "React", page: 0, size: 12 };
  await questionBankService.getQuestions(params, signal);
  expect(get).toHaveBeenCalledWith("/question-bank", { params, signal });
});

it("supports cancelling filter option requests", async () => {
  const signal = new AbortController().signal;
  await questionBankService.getFilters(signal);
  expect(get).toHaveBeenCalledWith("/question-bank/filters", { signal });
});
