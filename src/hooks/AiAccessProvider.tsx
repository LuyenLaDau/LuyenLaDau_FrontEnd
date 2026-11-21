import { useEffect, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { apiClient } from "../api";
import { useAuth } from "./useAuth";
import { AiAccessContext, useAiAccess } from "./aiAccessContext";
import type { AiAccessStatus } from "../types/admin.types";
import type { ApiResponse } from "../types";
import { FiAlertCircle } from "react-icons/fi";
import "./AiAccessProvider.css";

export function AiAccessProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [loaded, setLoaded] = useState<{ owner: number; allowed: boolean; message: string }>();
  const owner = user?.userId;
  useEffect(() => {
    if (owner == null) return;
    let request: AbortController | undefined;
    const refresh = async () => {
      request?.abort(); const controller = new AbortController(); request = controller;
      try {
        const { data } = await apiClient.get<ApiResponse<AiAccessStatus>>("/account/ai-access", { signal: controller.signal });
        if (!controller.signal.aborted) setLoaded({ owner, allowed: data.result.allowed, message: data.result.message });
      } catch {
        if (!controller.signal.aborted) setLoaded({ owner, allowed: false, message: "Chưa kiểm tra được quyền sử dụng AI. Vui lòng tải lại trang hoặc thử lại sau." });
      }
    };
    const onVisible = () => { if (document.visibilityState === "visible") void refresh(); };
    const onStorage = (event: StorageEvent) => { if (event.key === "lld_ai_policy_updated") void refresh(); };
    void refresh(); const timer = window.setInterval(onVisible, 30000);
    window.addEventListener("focus", onVisible); window.addEventListener("lld-ai-access-changed", onVisible);
    window.addEventListener("storage", onStorage); document.addEventListener("visibilitychange", onVisible);
    return () => { request?.abort(); clearInterval(timer); window.removeEventListener("focus", onVisible); window.removeEventListener("lld-ai-access-changed", onVisible); window.removeEventListener("storage", onStorage); document.removeEventListener("visibilitychange", onVisible); };
  }, [owner, pathname]);
  return <AiAccessContext.Provider value={loaded && loaded.owner === owner ? loaded : { allowed: true, message: "" }}>{children}</AiAccessContext.Provider>;
}

export function AiAccessNotice() {
  const { allowed, message } = useAiAccess();
  const { pathname } = useLocation();
  if (allowed || pathname.startsWith("/admin")) return null;
  return <div className="ai-access-notice" role="status"><FiAlertCircle size={18} /><p>{message}</p></div>;
}
