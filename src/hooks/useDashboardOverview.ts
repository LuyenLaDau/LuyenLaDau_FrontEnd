import { useEffect, useState } from "react";
import { getDashboardOverview, type DashboardOverview } from "../services/dashboardService";
import { getApiErrorMessage } from "../utils/apiError";

export function useDashboardOverview() {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ attempt: number; data?: DashboardOverview; error?: string }>();
  useEffect(() => {
    const controller = new AbortController();
    void getDashboardOverview(controller.signal).then(data => {
      if (!controller.signal.aborted) setResult({ attempt, data });
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ attempt, error: getApiErrorMessage(error, "Không tải được thống kê. Vui lòng thử lại.") });
    });
    return () => controller.abort();
  }, [attempt]);
  return { data: result?.attempt === attempt ? result.data : undefined,
    error: result?.attempt === attempt ? result.error : undefined,
    isLoading: result?.attempt !== attempt, retry: () => setAttempt(value => value + 1) };
}
