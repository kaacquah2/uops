import { useState } from "react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Brush,
  ReferenceLine,
} from "recharts";
import { TrendingUp, Download, Maximize2, Filter } from "lucide-react";

export interface ChartData {
  name: string;
  [key: string]: string | number;
}

export interface ChartConfig {
  type: "line" | "bar" | "area" | "pie";
  data: ChartData[];
  xKey: string;
  yKeys: string[];
  colors?: string[];
  title?: string;
  subtitle?: string;
  showBrush?: boolean;
  showGrid?: boolean;
  showLegend?: boolean;
  enableDrillDown?: boolean;
  onDrillDown?: (dataPoint: ChartData) => void;
  predictive?: boolean;
  forecastPeriods?: number;
}

const DEFAULT_COLORS = [
  "#3b82f6", // blue
  "#10b981", // green
  "#f59e0b", // amber
  "#ef4444", // red
  "#8b5cf6", // purple
  "#ec4899", // pink
];

// Simple linear regression for trend forecasting
function predictTrend(data: number[], periods: number): number[] {
  const n = data.length;
  const indices = Array.from({ length: n }, (_, i) => i);
  
  // Calculate means
  const meanX = indices.reduce((a, b) => a + b, 0) / n;
  const meanY = data.reduce((a, b) => a + b, 0) / n;
  
  // Calculate slope and intercept
  let numerator = 0;
  let denominator = 0;
  
  for (let i = 0; i < n; i++) {
    numerator += (indices[i] - meanX) * (data[i] - meanY);
    denominator += Math.pow(indices[i] - meanX, 2);
  }
  
  const slope = numerator / denominator;
  const intercept = meanY - slope * meanX;
  
  // Generate predictions
  const predictions: number[] = [];
  for (let i = n; i < n + periods; i++) {
    predictions.push(slope * i + intercept);
  }
  
  return predictions;
}

export function InteractiveChart({
  type,
  data,
  xKey,
  yKeys,
  colors = DEFAULT_COLORS,
  title,
  subtitle,
  showBrush = false,
  showGrid = true,
  showLegend = true,
  enableDrillDown = false,
  onDrillDown,
  predictive = false,
  forecastPeriods = 3,
}: ChartConfig) {
  const [fullscreen, setFullscreen] = useState(false);
  const [filteredData, setFilteredData] = useState(data);

  // Add predictive forecasting
  const chartData = predictive
    ? (() => {
        const lastValues = yKeys.map((key) =>
          data.map((d) => Number(d[key])).filter((v) => !isNaN(v))
        );

        const predictions = lastValues.map((values) =>
          predictTrend(values, forecastPeriods)
        );

        const forecastData = Array.from({ length: forecastPeriods }, (_, i) => {
          const item: ChartData = {
            name: `Forecast ${i + 1}`,
            isForecast: true,
          };
          yKeys.forEach((key, idx) => {
            item[key] = Math.round(predictions[idx][i]);
          });
          return item;
        });

        return [...data, ...forecastData];
      })()
    : filteredData;

  const handleDataPointClick = (dataPoint: any) => {
    if (enableDrillDown && onDrillDown) {
      onDrillDown(dataPoint);
    }
  };

  const exportData = () => {
    const csv = [
      [xKey, ...yKeys].join(","),
      ...chartData.map((row) =>
        [row[xKey], ...yKeys.map((key) => row[key])].join(",")
      ),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title || "chart"}-export.csv`;
    link.click();
  };

  const renderChart = () => {
    const commonProps = {
      data: chartData,
      onClick: handleDataPointClick,
      style: { cursor: enableDrillDown ? "pointer" : "default" },
    };

    switch (type) {
      case "line":
        return (
          <LineChart {...commonProps}>
            {showGrid && <CartesianGrid strokeDasharray="3 3" opacity={0.3} />}
            <XAxis dataKey={xKey} />
            <YAxis />
            <Tooltip
              contentStyle={{
                backgroundColor: "rgba(255, 255, 255, 0.95)",
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
              }}
            />
            {showLegend && <Legend />}
            {showBrush && <Brush dataKey={xKey} height={30} stroke="#3b82f6" />}
            {yKeys.map((key, index) => (
              <Line
                key={key}
                type="monotone"
                dataKey={key}
                stroke={colors[index % colors.length]}
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
                strokeDasharray={
                  chartData.some((d: any) => d.isForecast) ? "5 5" : undefined
                }
              />
            ))}
            {predictive && (
              <ReferenceLine
                x={data[data.length - 1].name}
                stroke="#9ca3af"
                strokeDasharray="3 3"
                label="Forecast"
              />
            )}
          </LineChart>
        );

      case "bar":
        return (
          <BarChart {...commonProps}>
            {showGrid && <CartesianGrid strokeDasharray="3 3" opacity={0.3} />}
            <XAxis dataKey={xKey} />
            <YAxis />
            <Tooltip
              contentStyle={{
                backgroundColor: "rgba(255, 255, 255, 0.95)",
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
              }}
            />
            {showLegend && <Legend />}
            {showBrush && <Brush dataKey={xKey} height={30} stroke="#3b82f6" />}
            {yKeys.map((key, index) => (
              <Bar
                key={key}
                dataKey={key}
                fill={colors[index % colors.length]}
                radius={[4, 4, 0, 0]}
              />
            ))}
          </BarChart>
        );

      case "area":
        return (
          <AreaChart {...commonProps}>
            {showGrid && <CartesianGrid strokeDasharray="3 3" opacity={0.3} />}
            <XAxis dataKey={xKey} />
            <YAxis />
            <Tooltip
              contentStyle={{
                backgroundColor: "rgba(255, 255, 255, 0.95)",
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
              }}
            />
            {showLegend && <Legend />}
            {showBrush && <Brush dataKey={xKey} height={30} stroke="#3b82f6" />}
            {yKeys.map((key, index) => (
              <Area
                key={key}
                type="monotone"
                dataKey={key}
                stroke={colors[index % colors.length]}
                fill={colors[index % colors.length]}
                fillOpacity={0.3}
              />
            ))}
          </AreaChart>
        );

      case "pie":
        return (
          <PieChart>
            <Pie
              data={chartData}
              dataKey={yKeys[0]}
              nameKey={xKey}
              cx="50%"
              cy="50%"
              outerRadius={120}
              label={(entry) => `${entry.name}: ${entry[yKeys[0]]}`}
            >
              {chartData.map((_, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={colors[index % colors.length]}
                />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        );

      default:
        return null;
    }
  };

  return (
    <div
      className={`${
        fullscreen
          ? "fixed inset-0 z-50 bg-white dark:bg-gray-900"
          : "bg-white dark:bg-gray-800 rounded-lg shadow-lg"
      } p-6`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          {title && (
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              {title}
            </h3>
          )}
          {subtitle && (
            <p className="text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {predictive && (
            <div className="flex items-center gap-1 px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded-md">
              <TrendingUp size={14} />
              Predictive
            </div>
          )}
          <button
            onClick={exportData}
            className="p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
            title="Export to CSV"
          >
            <Download size={18} />
          </button>
          <button
            onClick={() => setFullscreen(!fullscreen)}
            className="p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
            title="Fullscreen"
          >
            <Maximize2 size={18} />
          </button>
        </div>
      </div>

      {/* Chart */}
      <ResponsiveContainer width="100%" height={fullscreen ? 600 : 400}>
        {renderChart()}
      </ResponsiveContainer>

      {/* Info */}
      {enableDrillDown && (
        <div className="mt-4 text-xs text-gray-500 dark:text-gray-400 flex items-center gap-2">
          <Filter size={14} />
          Click on data points to drill down
        </div>
      )}
    </div>
  );
}
