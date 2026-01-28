import { useEffect, useState } from "react";
import { analyticsApi } from "../../lib/tauri";
import { useAuthStore } from "../../stores/authStore";
import { TrendingUp, TrendingDown, AlertTriangle, CheckCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface KPI {
  name: string;
  value: number;
  trend: string;
  change: number;
}

export default function Dashboard() {
  const { token } = useAuthStore();
  const [kpis, setKpis] = useState<KPI[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      loadKpis();
    }
  }, [token]);

  const loadKpis = async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    
    try {
      const data = await analyticsApi.getKpis(token);
      setKpis(data as KPI[]);
    } catch (error) {
      console.error("Failed to load KPIs:", error);
      // Set empty KPIs on error instead of leaving in loading state
      setKpis([]);
    } finally {
      setLoading(false);
    }
  };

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
          Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Welcome to your operations dashboard
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpis.map((kpi) => (
          <div
            key={kpi.name}
            className="bg-white dark:bg-gray-800 rounded-lg shadow p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
                {kpi.name}
              </h3>
              {kpi.trend === "up" && <TrendingUp className="text-green-500" size={20} />}
              {kpi.trend === "down" && <TrendingDown className="text-red-500" size={20} />}
              {kpi.trend === "stable" && <CheckCircle className="text-blue-500" size={20} />}
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">
                  {kpi.value}
                </p>
                <p
                  className={`text-sm mt-1 ${
                    kpi.change > 0
                      ? "text-green-600"
                      : kpi.change < 0
                      ? "text-red-600"
                      : "text-gray-600"
                  }`}
                >
                  {kpi.change > 0 ? "+" : ""}
                  {kpi.change}%
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg hover:border-primary-500 transition-colors text-left">
            <h3 className="font-medium text-gray-900 dark:text-white">
              Create Knowledge Item
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Document new knowledge or decision
            </p>
          </button>
          <button className="p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg hover:border-primary-500 transition-colors text-left">
            <h3 className="font-medium text-gray-900 dark:text-white">
              Report Incident
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Log a new security or operational incident
            </p>
          </button>
          <button className="p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg hover:border-primary-500 transition-colors text-left">
            <h3 className="font-medium text-gray-900 dark:text-white">
              Add Asset
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Register a new asset in the system
            </p>
          </button>
        </div>
      </div>

      {/* Alerts */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Recent Alerts
        </h2>
        <div className="space-y-3">
          <div className="flex items-start gap-3 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
            <AlertTriangle className="text-yellow-600 mt-0.5" size={20} />
            <div>
              <h3 className="font-medium text-gray-900 dark:text-white">
                Compliance Check Due
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Annual compliance review is due in 7 days
              </p>
            </div>
          </div>
          <div className="text-center text-sm text-gray-600 dark:text-gray-400 py-4">
            No other alerts at this time
          </div>
        </div>
      </div>
    </div>
  );
}
