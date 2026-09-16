import React, { useEffect, useLayoutEffect, useRef } from "react";
import rough from "roughjs";

/**
 * RoughScoreCircle: authentic red-pen double-ring circle around the final score.
 */
export function RoughScoreCircle({ className = "" }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    const rc = rough.svg(svg);
    const circle1 = rc.ellipse(55, 55, 94, 90, {
      stroke: "#B23A2E",
      strokeWidth: 2.8,
      roughness: 1.8,
      bowing: 1.5,
    });
    const circle2 = rc.ellipse(55, 55, 102, 98, {
      stroke: "#B23A2E",
      strokeWidth: 1.8,
      roughness: 2.3,
      bowing: 2.0,
    });
    svg.appendChild(circle1);
    svg.appendChild(circle2);
  }, []);

  return (
    <svg
      ref={svgRef}
      className={`rough-score-circle-svg ${className}`}
      viewBox="0 0 110 110"
    />
  );
}

/**
 * RoughStrikeThrough: authentic sketchy horizontal line crossing through words.
 */
export function RoughStrikeThrough({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useLayoutEffect(() => {
    const el = containerRef.current;
    const svg = svgRef.current;
    if (!el || !svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    const rc = rough.svg(svg);
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const y = h / 2;
    const line = rc.line(-2, y + 1, w + 4, y - 2, {
      stroke: "#B23A2E",
      strokeWidth: 2.2,
      roughness: 1.6,
    });
    svg.appendChild(line);
  }, [children]);

  return (
    <span ref={containerRef} className={`rough-strikethrough-container ${className}`}>
      {children}
      <svg ref={svgRef} className="rough-strikethrough-svg" />
    </span>
  );
}

/**
 * RoughCircle: authentic sketchy oval circling text.
 */
export function RoughCircle({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useLayoutEffect(() => {
    const el = containerRef.current;
    const svg = svgRef.current;
    if (!el || !svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    const rc = rough.svg(svg);
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const oval = rc.ellipse(w / 2, h / 2, Math.max(w + 12, 30), Math.max(h + 8, 24), {
      stroke: "#B23A2E",
      strokeWidth: 2.0,
      roughness: 1.7,
      bowing: 1.2,
    });
    svg.appendChild(oval);
  }, [children]);

  return (
    <span ref={containerRef} className={`rough-circle-container ${className}`}>
      {children}
      <svg ref={svgRef} className="rough-circle-svg" />
    </span>
  );
}

/**
 * RoughUnderline: authentic sketchy underline under a phrase.
 */
export function RoughUnderline({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useLayoutEffect(() => {
    const el = containerRef.current;
    const svg = svgRef.current;
    if (!el || !svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    const rc = rough.svg(svg);
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const line = rc.line(0, h - 2, w, h - 1, {
      stroke: "#B23A2E",
      strokeWidth: 2.2,
      roughness: 1.5,
    });
    svg.appendChild(line);
  }, [children]);

  return (
    <span ref={containerRef} className={`rough-underline-container ${className}`}>
      {children}
      <svg ref={svgRef} className="rough-underline-svg" />
    </span>
  );
}

/**
 * RoughCheckMark: authentic red pen checkmark.
 */
export function RoughCheckMark({ className = "" }: { className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    const rc = rough.svg(svg);
    const line1 = rc.line(2, 10, 8, 16, { stroke: "#B23A2E", strokeWidth: 2.5, roughness: 1.2 });
    const line2 = rc.line(8, 16, 20, 3, { stroke: "#B23A2E", strokeWidth: 2.5, roughness: 1.4 });
    svg.appendChild(line1);
    svg.appendChild(line2);
  }, []);

  return (
    <svg
      ref={svgRef}
      width="22"
      height="20"
      viewBox="0 0 22 20"
      className={`rough-checkmark-svg ${className}`}
    />
  );
}
