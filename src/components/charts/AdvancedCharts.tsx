import {
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

// Color palettes
export const COLORS = {
  primary: ["#3b82f6", "#60a5fa", "#93c5fd", "#bfdbfe", "#dbeafe"],
  success: ["#10b981", "#34d399", "#6ee7b7", "#a7f3d0", "#d1fae5"],
  warning: ["#f59e0b", "#fbbf24", "#fcd34d", "#fde68a", "#fef3c7"],
  danger: ["#ef4444", "#f87171", "#fca5a5", "#fecaca", "#fee2e2"],
  purple: ["#8b5cf6", "#a78bfa", "#c4b5fd", "#ddd6fe", "#ede9fe"],
  teal: ["#14b8a6", "#2dd4bf", "#5eead4", "#99f6e4", "#ccfbf1"],
};

export const CHART_COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#14b8a6",
  "#f97316",
  "#06b6d4",
];

interface ChartData {
  [key: string]: any;
}

interface AdvancedLineChartProps {
  data: ChartData[];
  lines: Array<{
    dataKey: string;
    name: string;
    color?: string;
    strokeWidth?: number;
  }>;
  xAxisKey: string;
  height?: number;
  showGrid?: boolean;
  showLegend?: boolean;
}

export function AdvancedLineChart({
  data,
  lines,
  xAxisKey,
  height = 400,
  showGrid = true,
  showLegend = true,
}: AdvancedLineChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
        {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />}
        <XAxis dataKey={xAxisKey} stroke="#9ca3af" />
        <YAxis stroke="#9ca3af" />
        <Tooltip
          contentStyle={{
            backgroundColor: "#1f2937",
            border: "1px solid #374151",
            borderRadius: "0.5rem",
          }}
          labelStyle={{ color: "#f3f4f6" }}
        />
        {showLegend && <Legend />}
        {lines.map((line, index) => (
          <Line
            key={line.dataKey}
            type="monotone"
            dataKey={line.dataKey}
            name={line.name}
            stroke={line.color || CHART_COLORS[index % CHART_COLORS.length]}
            strokeWidth={line.strokeWidth || 2}
            dot={{ r: 4 }}
            activeDot={{ r: 6 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

interface AdvancedAreaChartProps {
  data: ChartData[];
  areas: Array<{
    dataKey: string;
    name: string;
    color?: string;
    fillOpacity?: number;
  }>;
  xAxisKey: string;
  height?: number;
  stacked?: boolean;
  showGrid?: boolean;
  showLegend?: boolean;
}

export function AdvancedAreaChart({
  data,
  areas,
  xAxisKey,
  height = 400,
  stacked = false,
  showGrid = true,
  showLegend = true,
}: AdvancedAreaChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
        {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />}
        <XAxis dataKey={xAxisKey} stroke="#9ca3af" />
        <YAxis stroke="#9ca3af" />
        <Tooltip
          contentStyle={{
            backgroundColor: "#1f2937",
            border: "1px solid #374151",
            borderRadius: "0.5rem",
          }}
          labelStyle={{ color: "#f3f4f6" }}
        />
        {showLegend && <Legend />}
        {areas.map((area, index) => (
          <Area
            key={area.dataKey}
            type="monotone"
            dataKey={area.dataKey}
            name={area.name}
            stroke={area.color || CHART_COLORS[index % CHART_COLORS.length]}
            fill={area.color || CHART_COLORS[index % CHART_COLORS.length]}
            fillOpacity={area.fillOpacity || 0.6}
            stackId={stacked ? "1" : undefined}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
}

interface AdvancedPieChartProps {
  data: Array<{
    name: string;
    value: number;
  }>;
  height?: number;
  showLegend?: boolean;
  innerRadius?: number;
  outerRadius?: number;
  showLabels?: boolean;
  colors?: string[];
}

export function AdvancedPieChart({
  data,
  height = 400,
  showLegend = true,
  innerRadius = 0,
  outerRadius = 120,
  showLabels = true,
  colors = CHART_COLORS,
}: AdvancedPieChartProps) {
  const renderLabel = (entry: any) => {
    const percent = ((entry.value / data.reduce((sum, item) => sum + item.value, 0)) * 100).toFixed(1);
    return `${entry.name}: ${percent}%`;
  };

  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          labelLine={showLabels}
          label={showLabels ? renderLabel : undefined}
          outerRadius={outerRadius}
          innerRadius={innerRadius}
          fill="#8884d8"
          dataKey="value"
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            backgroundColor: "#1f2937",
            border: "1px solid #374151",
            borderRadius: "0.5rem",
          }}
        />
        {showLegend && <Legend />}
      </PieChart>
    </ResponsiveContainer>
  );
}

interface AdvancedBarChartProps {
  data: ChartData[];
  bars: Array<{
    dataKey: string;
    name: string;
    color?: string;
  }>;
  xAxisKey: string;
  height?: number;
  horizontal?: boolean;
  stacked?: boolean;
  showGrid?: boolean;
  showLegend?: boolean;
}

export function AdvancedBarChart({
  data,
  bars,
  xAxisKey,
  height = 400,
  horizontal = false,
  stacked = false,
  showGrid = true,
  showLegend = true,
}: AdvancedBarChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={data}
        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
        layout={horizontal ? "vertical" : "horizontal"}
      >
        {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />}
        {horizontal ? (
          <>
            <XAxis type="number" stroke="#9ca3af" />
            <YAxis type="category" dataKey={xAxisKey} stroke="#9ca3af" />
          </>
        ) : (
          <>
            <XAxis dataKey={xAxisKey} stroke="#9ca3af" />
            <YAxis stroke="#9ca3af" />
          </>
        )}
        <Tooltip
          contentStyle={{
            backgroundColor: "#1f2937",
            border: "1px solid #374151",
            borderRadius: "0.5rem",
          }}
          labelStyle={{ color: "#f3f4f6" }}
        />
        {showLegend && <Legend />}
        {bars.map((bar, index) => (
          <Bar
            key={bar.dataKey}
            dataKey={bar.dataKey}
            name={bar.name}
            fill={bar.color || CHART_COLORS[index % CHART_COLORS.length]}
            stackId={stacked ? "1" : undefined}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

interface AdvancedRadarChartProps {
  data: ChartData[];
  metrics: Array<{
    dataKey: string;
    name: string;
    color?: string;
    fillOpacity?: number;
  }>;
  angleKey: string;
  height?: number;
  showLegend?: boolean;
}

export function AdvancedRadarChart({
  data,
  metrics,
  angleKey,
  height = 400,
  showLegend = true,
}: AdvancedRadarChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={data}>
        <PolarGrid stroke="#374151" />
        <PolarAngleAxis dataKey={angleKey} stroke="#9ca3af" />
        <PolarRadiusAxis stroke="#9ca3af" />
        <Tooltip
          contentStyle={{
            backgroundColor: "#1f2937",
            border: "1px solid #374151",
            borderRadius: "0.5rem",
          }}
          labelStyle={{ color: "#f3f4f6" }}
        />
        {showLegend && <Legend />}
        {metrics.map((metric, index) => (
          <Radar
            key={metric.dataKey}
            name={metric.name}
            dataKey={metric.dataKey}
            stroke={metric.color || CHART_COLORS[index % CHART_COLORS.length]}
            fill={metric.color || CHART_COLORS[index % CHART_COLORS.length]}
            fillOpacity={metric.fillOpacity || 0.6}
          />
        ))}
      </RadarChart>
    </ResponsiveContainer>
  );
}

// Heatmap Component (Custom Implementation)
interface HeatmapCell {
  x: string;
  y: string;
  value: number;
}

interface HeatmapProps {
  data: HeatmapCell[];
  height?: number;
  colorScale?: string[];
  showLabels?: boolean;
}

export function Heatmap({
  data,
  height = 400,
  colorScale = ["#dbeafe", "#93c5fd", "#60a5fa", "#3b82f6", "#1e40af"],
  showLabels = true,
}: HeatmapProps) {
  // Get unique x and y values
  const xValues = Array.from(new Set(data.map((d) => d.x)));
  const yValues = Array.from(new Set(data.map((d) => d.y)));

  // Find min and max values for scaling
  const values = data.map((d) => d.value);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);

  const getColor = (value: number) => {
    if (maxValue === minValue) return colorScale[2];
    const normalized = (value - minValue) / (maxValue - minValue);
    const index = Math.floor(normalized * (colorScale.length - 1));
    return colorScale[index];
  };

  const cellWidth = 100 / xValues.length;
  const cellHeight = 100 / yValues.length;

  return (
    <div style={{ height }} className="relative">
      <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        {data.map((cell, index) => {
          const xIndex = xValues.indexOf(cell.x);
          const yIndex = yValues.indexOf(cell.y);

          return (
            <g key={index}>
              <rect
                x={xIndex * cellWidth}
                y={yIndex * cellHeight}
                width={cellWidth}
                height={cellHeight}
                fill={getColor(cell.value)}
                stroke="#1f2937"
                strokeWidth="0.2"
              />
              {showLabels && (
                <text
                  x={xIndex * cellWidth + cellWidth / 2}
                  y={yIndex * cellHeight + cellHeight / 2}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#fff"
                  fontSize="3"
                  fontWeight="bold"
                >
                  {cell.value}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {/* Axis labels */}
      <div className="absolute bottom-0 left-0 right-0 flex justify-around text-xs text-gray-400 mt-2">
        {xValues.map((x, i) => (
          <span key={i}>{x}</span>
        ))}
      </div>
      <div className="absolute top-0 bottom-0 left-0 flex flex-col justify-around text-xs text-gray-400 -ml-12">
        {yValues.map((y, i) => (
          <span key={i}>{y}</span>
        ))}
      </div>
    </div>
  );
}

// Trend Indicator Component
interface TrendIndicatorProps {
  value: number;
  previousValue: number;
  label: string;
  format?: "number" | "currency" | "percentage";
}

export function TrendIndicator({
  value,
  previousValue,
  label,
  format = "number",
}: TrendIndicatorProps) {
  const change = value - previousValue;
  const percentChange = previousValue !== 0 ? ((change / previousValue) * 100).toFixed(1) : "0.0";
  const isPositive = change >= 0;

  const formatValue = (val: number) => {
    switch (format) {
      case "currency":
        return `$${val.toLocaleString()}`;
      case "percentage":
        return `${val.toFixed(1)}%`;
      default:
        return val.toLocaleString();
    }
  };

  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-gray-600 dark:text-gray-400">{label}</span>
      <div className="flex items-center gap-2">
        <span className="text-xl font-bold text-gray-900 dark:text-white">
          {formatValue(value)}
        </span>
        <div
          className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${
            isPositive
              ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
              : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
          }`}
        >
          <span>{isPositive ? "↑" : "↓"}</span>
          <span>{Math.abs(parseFloat(percentChange))}%</span>
        </div>
      </div>
    </div>
  );
}
