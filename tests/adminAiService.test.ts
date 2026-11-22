import { beforeEach, expect, it, vi } from "vitest";
import adminService from "../src/services/adminService";

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() }));
vi.mock("../src/api", () => ({ apiClient: api }));
beforeEach(() => {
  vi.resetAllMocks();
  Object.values(api).forEach(method => method.mockResolvedValue({ data: { result: {} } }));
});

it("forwards cancellation and an inference timeout long enough for the AI service", async () => {
  const signal = new AbortController().signal;
  await adminService.testAi("Test prompt", signal);
  expect(api.post).toHaveBeenCalledExactlyOnceWith("/admin/ai/test", { prompt: "Test prompt" }, { signal, timeout: 150000 });
});

it("forwards document versions for both editing and deletion", async () => {
  const document = { id: 9, content: "Original", metadata: { custom: true }, version: "a".repeat(64) };
  const input = { content: "Edited", metadata: document.metadata };
  const signal = new AbortController().signal;
  await adminService.updateKnowledge(document, input, signal);
  expect(api.put).toHaveBeenCalledExactlyOnceWith("/admin/ai/knowledge/9", { ...input, version: document.version }, { signal, timeout: 150000 });
  await adminService.deleteKnowledge(document);
  expect(api.delete).toHaveBeenCalledExactlyOnceWith("/admin/ai/knowledge/9", { params: { version: document.version } });
});
