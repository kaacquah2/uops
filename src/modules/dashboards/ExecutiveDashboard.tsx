import { useEffect, useState } from "react";
import { TrendingUp, TrendingDown, DollarSign, Users, AlertTriangle, Target } from "lucide-react";
import { analyticsApi } from "../../lib/tauri";
import { useAuthStore } from "../../stores/authStore";

interface KPI {
  name: string;
  value: number;
  change: number;
  trend: string;
}

export default function ExecutiveDashboard() {
  const { token } = useAuthStore();
  const [kpis, setKpis] = useState<KPI[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const data = await analyticsApi.getKpis();
      setKpis(data as KPI[]);
    } catch (error) {
      console.error("Failed to load KPIs:", error);
    } finally {
      setLoading(false);
    }
  };

  const executiveMetrics = [
    {
      name: "Total Revenue",
      value: "$1.2M",
      change: "+12%",
      trend: "up",
      icon: DollarSign,
      color: "text-green-600",
    },
    {
      name: "Active Users",
      value: "1,234",
      change: "+8%",
      trend: "up",
      icon: Users,
      color: "text-blue-600",
    },
    {
      name: "Risk Score",
      value: "23",
      change: "-15%",
      trend: "down",
      icon: AlertTriangle,
      color: "text-yellow-600",
    },
    {
      name: "Goals Met",
      value: "87%",
      change: "+3%",
      trend: "up",
      icon: Target,
      color: "text-purple-600",
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Executive Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Strategic overview and key performance indicators
        </p>
      </div>

      {/* Strategic KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {executiveMetrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div
              key={metric.name}
              className="bg-white dark:bg-gray-800 rounded-lg shadow p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-lg bg-gray-100 dark:bg-gray-700 ${metric.color}`}>
                  <Icon size={24} />
                </div>
                {metric.trend === "up" ? (
                  <TrendingUp className="text-green-500" size={20} />
                ) : (
                  <TrendingDown className="text-red-500" size={20} />
                )}
              </div>
              <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                {metric.name}
              </h3>
              <div className="flex items-end justify-between">
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  {metric.value}
                </p>
                <p
                  className={`text-sm font-medium ${
                    metric.trend === "up" ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {metric.change}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Organization Health */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Organization Health
          </h2>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-600 dark:text-gray-400">Employee Satisfaction</span>
              <div className="flex items-center gap-2">
                <div className="w-32 h-2 bg-gray-200 dark:bg-gray-700 rounded-full">
                  <div className="w-4/5 h-2 bg-green-500 rounded-full"></div>
                </div>
                <span className="text-sm font-medium">85%</span>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600 dark:text-gray-400">Compliance Rate</span>
              <div className="flex items-center gap-2">
                <div className="w-32 h-2 bg-gray-200 dark:bg-gray-700 rounded-full">
                  <div className="w-11/12 h-2 bg-blue-500 rounded-full"></div>
                </div>
                <span className="text-sm font-medium">92%</span>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600 dark:text-gray-400">Risk Mitigation</span>
              <div className="flex items-center gap-2">
                <div className="w-32 h-2 bg-gray-200 dark:bg-gray-700 rounded-full">
                  <div className="w-3/4 h-2 bg-yellow-500 rounded-full"></div>
                </div>
                <span className="text-sm font-medium">78%</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Strategic Initiatives
          </h2>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-2 w-2 bg-green-500 rounded-full"></div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  Q1 2026 Goals
                </p>
                <p className="text-xs text-gray-500">On track - 87% complete</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-2 w-2 bg-yellow-500 rounded-full"></div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  Digital Transformation
                </p>
                <p className="text-xs text-gray-500">In progress - 62% complete</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-2 w-2 bg-blue-500 rounded-full"></div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  Risk Management Review
                </p>
                <p className="text-xs text-gray-500">Scheduled for review</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Critical Events */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Critical Events Requiring Attention
        </h2>
        <div className="space-y-2">
          <div className="text-center text-sm text-gray-500 dark:text-gray-400 py-4">
            No critical events at this time
          </div>
        </div>
      </div>
    </div>
  );
}
