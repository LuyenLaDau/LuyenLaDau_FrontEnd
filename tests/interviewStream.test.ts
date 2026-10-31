import { expect, it, vi } from "vitest";
import { readEventStream } from "../src/services/interviewService";
vi.mock("../src/api", () => ({ apiClient: {} }));

function response(parts: string[], close = true) {
  return new Response(new ReadableStream({ start(controller) {
    for (const part of parts) controller.enqueue(new TextEncoder().encode(part));
    if (close) controller.close();
  } }));
}
it("reads SSE across byte boundaries, including CRLF split between chunks", async () => {
  const onEvent = vi.fn();
  const body = 'data:{"type":"token","content":"Xin chào"}\r\n\r\ndata:{"type":"done","full_text":"Xin chào"}\r\n\r\n';
  await readEventStream(response([...body]), onEvent);
  expect(onEvent.mock.calls.map(call => call[0].type)).toEqual(["token", "done"]);
  expect(onEvent.mock.calls[0][0].content).toBe("Xin chào");
});
it("fails on disconnected partial output instead of leaving the UI generating", async () => {
  await expect(readEventStream(response(['data:{"type":"token","content":"partial"}\n\n']), vi.fn())).rejects.toThrow("Kết nối bị ngắt");
});
it("surfaces server errors and never calls done", async () => {
  const listener = vi.fn();
  await expect(readEventStream(response(['data:{"type":"error","message":"AI unavailable"}\n\n']), listener)).rejects.toThrow("AI unavailable");
  expect(listener).not.toHaveBeenCalled();
});
it("finishes on durable done even if the server keeps the socket open", async () => {
  await expect(readEventStream(response(['data:{"type":"done","full_text":"Saved"}\n\n'], false), vi.fn())).resolves.toBeUndefined();
});
