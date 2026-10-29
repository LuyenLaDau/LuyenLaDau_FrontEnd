import { beforeEach, expect, it, vi } from "vitest";
import adminService from "../src/services/adminService";

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("../src/api", () => ({ apiClient: { get } }));
beforeEach(() => get.mockResolvedValue({ data: { result: {} } }));

it("passes exact level filters and cancellation to admin questions", async () => {
  const signal = new AbortController().signal;
  await adminService.getQuestionBank({ page: 0, size: 10, keyword: " React ", level: "Mid" }, signal);
  expect(get).toHaveBeenCalledWith("/admin/question-bank", { params: { page: 0, size: 10, keyword: "React", level: "Mid" }, signal });
});

it("supports cancelling admin filter metadata requests", async () => {
  const signal = new AbortController().signal;
  await adminService.getQuestionFilters(signal);
  expect(get).toHaveBeenCalledWith("/admin/question-bank/filters", { signal });
});
