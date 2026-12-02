import { useId, useRef, useState, type CSSProperties, type ReactNode } from "react";

interface Props {
  direction: "horizontal" | "vertical";
  label: string;
  initialSize: number;
  first: ReactNode;
  second: ReactNode;
  disabled?: boolean;
}

export default function CodingSplitPane({ direction, label, initialSize, first, second, disabled = false }: Props) {
  const [size, setSize] = useState(initialSize);
  const [dragging, setDragging] = useState(false);
  const group = useRef<HTMLDivElement>(null);
  const drag = useRef<{ coordinate: number; size: number; length: number } | null>(null);
  const firstId = useId();
  const horizontal = direction === "horizontal";
  const update = (value: number) => setSize(Math.min(80, Math.max(20, value)));
  const stop = () => { drag.current = null; setDragging(false); };

  return <div ref={group} className={`coding-split coding-split--${direction}${dragging ? " coding-split--dragging" : ""}${disabled ? " coding-split--single" : ""}`}
    style={{ "--split-size": `${size}%` } as CSSProperties}>
    <div id={firstId} className="coding-split__pane coding-split__pane--first">{first}</div>
    {!disabled && <>
      <div role="separator" tabIndex={0} aria-label={label} aria-controls={firstId}
        aria-orientation={horizontal ? "vertical" : "horizontal"}
        aria-valuemin={20} aria-valuemax={80} aria-valuenow={Math.round(size)}
        title={`${label} · Kéo để đổi kích thước · Nhấp đúp để đặt lại`}
        className="coding-split__handle"
        onDoubleClick={() => setSize(initialSize)}
        onKeyDown={event => {
          const increase = horizontal ? "ArrowRight" : "ArrowDown";
          const decrease = horizontal ? "ArrowLeft" : "ArrowUp";
          if (![increase, decrease, "Home", "End", "Enter"].includes(event.key)) return;
          event.preventDefault();
          if (event.key === "Enter") setSize(initialSize);
          else update(event.key === "Home" ? 20 : event.key === "End" ? 80 : size + (event.key === increase ? 2 : -2));
        }}
        onPointerDown={event => {
          if (event.button !== 0) return;
          const rect = group.current?.getBoundingClientRect();
          if (!rect) return;
          const length = horizontal ? rect.width : rect.height;
          if (!length) return;
          event.preventDefault();
          event.currentTarget.focus();
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { coordinate: horizontal ? event.clientX : event.clientY, size, length };
          setDragging(true);
        }}
        onPointerMove={event => {
          if (!drag.current) return;
          const coordinate = horizontal ? event.clientX : event.clientY;
          update(drag.current.size + (coordinate - drag.current.coordinate) / drag.current.length * 100);
        }}
        onPointerUp={event => {
          stop();
          if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
        }}
        onPointerCancel={stop} onLostPointerCapture={stop}
      ><span /></div>
      <div className="coding-split__pane coding-split__pane--second">{second}</div>
    </>}
  </div>;
}
