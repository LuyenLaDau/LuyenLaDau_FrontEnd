import { expect, it, vi } from "vitest";
import adminService from "../src/services/adminService";
const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("../src/api", () => ({ apiClient: { get } }));
it("forwards the selected range and cancellation for real admin analytics", async () => {
  get.mockResolvedValue({ data: { result: { days: 90 } } });
  const signal = new AbortController().signal;
  expect(await adminService.getAnalytics(90, signal)).toEqual({ days: 90 });
  expect(get).toHaveBeenCalledExactlyOnceWith("/admin/analytics", { params: { days: 90 }, signal });
});
