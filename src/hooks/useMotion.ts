import { useEffect, useState, type RefObject } from "react";

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return true;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Smooth quartic ease-out number count-up for metrics and score reveals.
 * Falls back immediately to `target` when prefers-reduced-motion is enabled
 * or in non-browser test environments.
 */
export function useCountUp(target: number, durationMs = 640, decimals = 0): number {
  const skipAnimation = !Number.isFinite(target) || prefersReducedMotion() || durationMs <= 0;
  const [animated, setAnimated] = useState<{ target: number; value: number }>(() => ({
    target,
    value: skipAnimation ? target : 0,
  }));

  useEffect(() => {
    if (skipAnimation) return;

    let rafId = 0;
    const start = performance.now();
    const factor = Math.pow(10, decimals);

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 4);
      const next = Math.round(target * eased * factor) / factor;
      setAnimated({ target, value: progress < 1 ? next : target });
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, durationMs, decimals, skipAnimation]);

  if (skipAnimation) return target;
  return animated.target === target ? animated.value : 0;
}

/**
 * Observes children marked with [data-reveal] or [data-reveal-stagger] inside a container
 * and reveals each element once when it enters the viewport.
 * Progressive: elements stay visible if IntersectionObserver is unavailable or reduced-motion is set.
 */
export function useScrollReveal(containerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const targets = Array.from(
      root.querySelectorAll<HTMLElement>("[data-reveal], [data-reveal-stagger]")
    );
    if (!targets.length) return;

    const setAttr = (el: HTMLElement, state: "pending" | "visible") => {
      if (el.hasAttribute("data-reveal")) el.setAttribute("data-reveal", state);
      if (el.hasAttribute("data-reveal-stagger")) el.setAttribute("data-reveal-stagger", state);
    };

    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
      targets.forEach((el) => setAttr(el, "visible"));
      return;
    }

    const viewportH = window.innerHeight || 900;
    const toObserve: HTMLElement[] = [];

    targets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < viewportH * 0.92) {
        setAttr(el, "visible");
      } else {
        setAttr(el, "pending");
        toObserve.push(el);
      }
    });

    if (!toObserve.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement;
            setAttr(el, "visible");
            observer.unobserve(el);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    toObserve.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [containerRef]);
}
