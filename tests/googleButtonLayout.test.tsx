import { act, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { AuthProvider } from "../src/hooks/AuthProvider";
import GoogleAuthButton from "../src/components/auth/GoogleAuthButton";

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it("passes the available width to GIS on load and resize, capped at Google's 400px maximum", async () => {
  let resize: ResizeObserverCallback = () => {};
  let width = 358;
  const disconnect = vi.fn();
  vi.stubGlobal("ResizeObserver", class {
    constructor(callback: ResizeObserverCallback) { resize = callback; }
    observe() {}
    disconnect = disconnect;
  });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() => ({ width } as DOMRect));
  const initialize = vi.fn();
  const renderButton = vi.fn();
  vi.stubGlobal("google", { accounts: { id: { initialize, renderButton, cancel: vi.fn() } } });
  const view = render(<GoogleOAuthProvider clientId="fixture"><AuthProvider><MemoryRouter>
    <GoogleAuthButton redirectTo="/profile" />
  </MemoryRouter></AuthProvider></GoogleOAuthProvider>);
  act(() => { document.querySelector<HTMLScriptElement>('script[src*="accounts.google.com/gsi/client"]')!.dispatchEvent(new Event("load")); });
  await screen.findByRole("region", { name: "Đăng nhập Google" });
  await vi.waitFor(() => expect(initialize).toHaveBeenCalled());
  expect(initialize).toHaveBeenCalledTimes(1);
  expect(renderButton.mock.lastCall?.[1].width).toBe(358);
  act(() => { width = 272; resize([], {} as ResizeObserver); });
  expect(renderButton.mock.lastCall?.[1].width).toBe(272);
  act(() => { width = 500; resize([], {} as ResizeObserver); });
  expect(renderButton.mock.lastCall?.[1].width).toBe(400);
  view.unmount();
  expect(disconnect).toHaveBeenCalled();
});
