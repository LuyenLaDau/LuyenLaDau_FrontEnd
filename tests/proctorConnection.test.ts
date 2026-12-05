import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { proctorService } from "../src/services/proctorService";

const { ticket } = vi.hoisted(() => ({ ticket: vi.fn() }));
vi.mock("../src/services/interviewService", () => ({ interviewService: { getAiAccess: ticket } }));
class Socket {
  static OPEN = 1;
  static instances: Socket[] = [];
  readyState = 1; bufferedAmount = 0;
  onopen?: () => void;
  onmessage?: (event: { data: string }) => void;
  onclose?: (event: { code: number }) => void;
  onerror?: (event: unknown) => void;
  send = vi.fn();
  close = vi.fn(() => { this.readyState = 3; this.onclose?.({ code: 1000 }); });
  constructor(public url: string, public protocols: string[]) { Socket.instances.push(this); }
}
beforeEach(() => {
  vi.useFakeTimers(); vi.stubGlobal("WebSocket", Socket);
  Socket.instances = []; ticket.mockReset().mockResolvedValue("fresh-ticket");
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
async function open() {
  const onError = vi.fn(), onTelemetry = vi.fn();
  const connection = proctorService.connectProctorWebSocket({ sessionId: "session-42", onError, onTelemetry });
  await vi.advanceTimersByTimeAsync(0);
  return { connection, onError, onTelemetry, socket: Socket.instances[0] };
}
it("keeps at most one camera frame awaiting telemetry while STT is slow", async () => {
  const env = await open();
  const frame = new Blob(["jpeg"]);
  env.connection.sendFrameBlob(frame); env.connection.sendFrameBlob(frame);
  expect(env.socket.send).toHaveBeenCalledOnce();
  env.socket.onmessage?.({ data: JSON.stringify({ pose: {}, quality: {} }) });
  env.connection.sendFrameBlob(frame);
  expect(env.socket.send).toHaveBeenCalledTimes(2);
  env.connection.close();
});
it("reconnects a dropped socket with a fresh ticket and the same session", async () => {
  const env = await open();
  env.socket.onclose?.({ code: 1006 });
  await vi.advanceTimersByTimeAsync(2000);
  expect(ticket).toHaveBeenCalledTimes(2);
  expect(Socket.instances).toHaveLength(2);
  expect(Socket.instances[1].url).toContain("session_id=session-42");
  env.connection.sendFrameBlob(new Blob(["jpeg"]));
  expect(Socket.instances[1].send).toHaveBeenCalledOnce();
  env.connection.close();
});
it("cancels reconnect when the camera is disposed", async () => {
  const env = await open(); env.socket.onclose?.({ code: 1006 }); env.connection.close();
  await vi.advanceTimersByTimeAsync(30000);
  expect(Socket.instances).toHaveLength(1);
});
it("recovers a socket which stops replying instead of accumulating stale frames", async () => {
  const env = await open(); env.connection.sendFrameBlob(new Blob(["jpeg"]));
  await vi.advanceTimersByTimeAsync(36000);
  expect(env.onError).toHaveBeenCalled();
  expect(env.socket.close).toHaveBeenCalled();
  expect(Socket.instances.length).toBeGreaterThan(1);
  env.connection.close();
});
it("preserves a slow valid camera response during model warmup or STT contention", async () => {
  const env = await open(); env.connection.sendFrameBlob(new Blob(["jpeg"]));
  await vi.advanceTimersByTimeAsync(12000);
  expect(env.socket.close).not.toHaveBeenCalled();
  env.socket.onmessage?.({ data: JSON.stringify({ pose: {}, quality: {} }) });
  expect(env.onTelemetry).toHaveBeenCalledOnce();
  env.connection.sendFrameBlob(new Blob(["latest jpeg"]));
  expect(env.socket.send).toHaveBeenCalledTimes(2);
  env.connection.close();
});
