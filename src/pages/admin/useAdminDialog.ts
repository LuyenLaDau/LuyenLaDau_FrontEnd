import { useEffect, useId, useRef, type KeyboardEvent } from "react";

export function useAdminDialog(onClose: () => void, busy = false, returnFocusTo?: HTMLElement | null) {
  const ref = useRef<HTMLDivElement>(null);
  const focusTarget = useRef(returnFocusTo);
  const titleId = useId();
  useEffect(() => {
    const previous = focusTarget.current ?? document.activeElement as HTMLElement | null;
    ref.current?.focus();
    return () => previous?.focus();
  }, []);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && !busy) { event.preventDefault(); event.stopPropagation(); onClose(); }
    if (event.key !== "Tab") return;
    const nodes = [...(ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), summary, a[href], [tabindex="0"]') || [])];
    const first = nodes[0], last = nodes.at(-1);
    if (event.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && (document.activeElement === last || document.activeElement === ref.current)) { event.preventDefault(); first?.focus(); }
  };
  return { titleId, ref, onKeyDown, role: "dialog" as const, "aria-modal": true as const, "aria-labelledby": titleId, tabIndex: -1 };
}
