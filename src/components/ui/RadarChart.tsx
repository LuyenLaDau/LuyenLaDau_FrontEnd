import {
  Radar,
  RadarChart as RechartsRadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from "recharts";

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
 * Reusable RadarChart component powered by Recharts
 * Supports both legacy (labels + values) and recharts-native (data array) props.
 */
export default function RadarChart({
  data,
  labels,
  values,
  maxValue,
  size = "100%",
  height = 360,
  color = "#8A6D1F",
  fillOpacity = 0.25,
  className = "",
}: RadarChartProps) {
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
    <div className={`w-full flex justify-center items-center ${className}`}>
      <ResponsiveContainer width={size as any} height={height}>
        <RechartsRadarChart cx="50%" cy="50%" outerRadius="72%" data={chartData}>
          <PolarGrid stroke="#1C1C1C" strokeOpacity={0.25} />
          <PolarAngleAxis
            dataKey="subject"
            tick={{
              fill: "#1C1C1C",
              fontSize: 11,
              fontFamily: "var(--font-technical-data, 'JetBrains Mono', monospace)",
              fontWeight: 600,
            }}
          />
          <PolarRadiusAxis angle={30} domain={[0, calculatedDomainMax]} tick={false} axisLine={false} />
          <Radar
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
