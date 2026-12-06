import { useState } from "react";
import {
  Radar,
  RadarChart as RechartsRadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from "recharts";
import { prefersReducedMotion } from "../../hooks/useMotion";

export interface RadarChartItem {
  subject: string;
  value: number;
  fullMark?: number;
}

export interface RadarChartProps {
  data?: RadarChartItem[];
  labels?: string[];
  values?: number[];
  maxValue?: number;
  size?: number | string;
  height?: number;
  color?: string;
  fillOpacity?: number;
  className?: string;
}

/**
  * Custom tick renderer to support multi-line labels and proper SVG text positioning
  */
const renderCustomPolarTick = (props: { payload?: { value?: unknown }; x?: string | number; y?: string | number; textAnchor?: "start" | "middle" | "end" | "inherit" }) => {
  const { payload, x, y, textAnchor } = props;
  if (!payload) return null;
  const value = String(payload.value || "");
  const lines = value.split("\n").flatMap(line => {
    const wrapped: string[] = [];
    for (const word of line.split(" ")) {
      const last = wrapped.at(-1);
      if (last && last.length + word.length + 1 <= 12) wrapped[wrapped.length - 1] = `${last} ${word}`;
      else wrapped.push(word);
    }
    return wrapped;
  });

  const dyOffset = lines.length > 1 ? -((lines.length - 1) * 10) : 0;

  return (
    <text
      x={x}
      y={y}
      textAnchor={textAnchor || "middle"}
      fill="#1C1C1C"
      fontSize={16}
      fontFamily="var(--font-body)"
      fontWeight={600}
    >
      {lines.map((line, index) => (
        <tspan key={index} x={x} dy={index === 0 ? dyOffset : 20}>
          {line}
        </tspan>
      ))}
    </text>
  );
};

/**
 * Reusable RadarChart component powered by Recharts
 * Supports both legacy (labels + values) and recharts-native (data array) props.
 */
export default function RadarChart({
  data,
  labels,
  values,
  maxValue,
  size = "100%",
  height = 280,
  color = "#8A6D1F",
  fillOpacity = 0.25,
  className = "",
}: RadarChartProps) {
  const [containerWidth, setContainerWidth] = useState(0);
  // Normalize chart data
  let chartData: RadarChartItem[] = [];

  if (data && data.length > 0) {
    chartData = data;
  } else if (labels && values && labels.length === values.length) {
    chartData = labels.map((label, i) => {
      let val = values[i];
      // If values are in 0..1 scale, convert to 0..100 for proper display
      if (val <= 1 && (!maxValue || maxValue === 100)) {
        val = Math.round(val * 100);
      }
      return {
        subject: label,
        value: val,
        fullMark: maxValue || 100,
      };
    });
  }

  const calculatedDomainMax = maxValue || 100;

  return (
    <div className={`w-full flex justify-center items-center ${className}`} style={{ width: size, maxWidth: "100%", minHeight: height }}>
      <ResponsiveContainer width="100%" height={height} onResize={width => setContainerWidth(width)}>
        <RechartsRadarChart
          cx="50%"
          cy="50%"
          outerRadius={containerWidth > 0 && containerWidth < 420 ? "42%" : "62%"}
          data={chartData}
          margin={{ top: 10, right: 25, bottom: 10, left: 25 }}
        >
          <PolarGrid stroke="#1C1C1C" strokeOpacity={0.25} />
          <PolarAngleAxis
            dataKey="subject"
            tick={renderCustomPolarTick}
          />
          <PolarRadiusAxis angle={30} domain={[0, calculatedDomainMax]} tick={false} axisLine={false} />
          <Radar
            isAnimationActive={!prefersReducedMotion()}
            animationDuration={640}
            animationEasing="ease-out"
            name="Skill Evaluation"
            dataKey="value"
            stroke={color}
            fill={color}
            fillOpacity={fillOpacity}
            dot={{ r: 4, fill: color, stroke: "#F7F4EC", strokeWidth: 1.5 }}
          />
        </RechartsRadarChart>
      </ResponsiveContainer>
    </div>
  );
}
