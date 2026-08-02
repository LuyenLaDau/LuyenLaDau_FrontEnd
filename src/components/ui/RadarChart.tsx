/**
 * RadarChart — Simple SVG-based radar/spider chart
 * Used in Dashboard, Performance, and Coding Sandbox pages
 */

interface RadarChartProps {
  labels: string[];
  values: number[]; // 0-1 range
  size?: number;
  color?: string;
  className?: string;
}

export default function RadarChart({
  labels,
  values,
  size = 200,
  color = "#C98A2E",
  className = "",
}: RadarChartProps) {
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.38;
  const levels = 4;
  const angleStep = (2 * Math.PI) / labels.length;

  // Get point coordinates for a given index and distance (0-1)
  const getPoint = (index: number, dist: number) => {
    const angle = angleStep * index - Math.PI / 2;
    return {
      x: cx + radius * dist * Math.cos(angle),
      y: cy + radius * dist * Math.sin(angle),
    };
  };

  // Grid polygons
  const gridPolygons = Array.from({ length: levels }, (_, level) => {
    const dist = (level + 1) / levels;
    const points = labels
      .map((_, i) => {
        const p = getPoint(i, dist);
        return `${p.x},${p.y}`;
      })
      .join(" ");
    return points;
  });

  // Data polygon
  const dataPoints = values
    .map((v, i) => {
      const p = getPoint(i, v);
      return `${p.x},${p.y}`;
    })
    .join(" ");

  // Axis lines
  const axes = labels.map((_, i) => {
    const p = getPoint(i, 1);
    return { x1: cx, y1: cy, x2: p.x, y2: p.y };
  });

  // Label positions
  const labelPositions = labels.map((label, i) => {
    const p = getPoint(i, 1.25);
    return { label, x: p.x, y: p.y };
  });

  return (
    <div className={`radar-chart ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
      >
        {/* Grid */}
        {gridPolygons.map((points, i) => (
          <polygon
            key={i}
            points={points}
            fill="none"
            stroke="var(--color-neutral-200)"
            strokeWidth="0.5"
          />
        ))}

        {/* Axes */}
        {axes.map((axis, i) => (
          <line
            key={i}
            x1={axis.x1}
            y1={axis.y1}
            x2={axis.x2}
            y2={axis.y2}
            stroke="var(--color-neutral-200)"
            strokeWidth="0.5"
          />
        ))}

        {/* Data polygon */}
        <polygon
          points={dataPoints}
          fill={`${color}22`}
          stroke={color}
          strokeWidth="2"
        />

        {/* Data points */}
        {values.map((v, i) => {
          const p = getPoint(i, v);
          return (
            <circle
              key={i}
              cx={p.x}
              cy={p.y}
              r="3"
              fill={color}
              stroke="#fff"
              strokeWidth="1.5"
            />
          );
        })}

        {/* Labels */}
        {labelPositions.map((lp, i) => (
          <text
            key={i}
            x={lp.x}
            y={lp.y}
            textAnchor="middle"
            dominantBaseline="central"
            className="radar-chart__label"
          >
            {lp.label}
          </text>
        ))}
      </svg>
    </div>
  );
}
