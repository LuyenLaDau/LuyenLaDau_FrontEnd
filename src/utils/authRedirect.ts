import { ROUTES } from "../constants";

export function getAuthReturnPath(state: unknown): string {
  const path = state && typeof state === "object" && "from" in state ? state.from : undefined;
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return ROUTES.DASHBOARD;
  const pathname = path.split(/[?#]/, 1)[0].replace(/\/+$/, "");
  return pathname === ROUTES.LOGIN || pathname === ROUTES.REGISTER ? ROUTES.DASHBOARD : path;
}
