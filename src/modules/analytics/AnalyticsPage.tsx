import { useEffect, useState } from "react";
import { analyticsApi } from "../../lib/tauri";
import { BarChart3, TrendingUp } from "lucide-react";

interface Dashboard {
  id: string;
  name: string;
  widgets: string;
  owner: string;
  created_at: string;
  updated_at: string;
}

export default function AnalyticsPage() {
  const [dashboards, setDashboards] = useState<Dashboard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboards();
  }, []);

  const loadDashboards = async () => {
    try {
      const data = await analyticsApi.getDashboards();
      setDashboards(data as Dashboard[]);
    } catch (error) {
      console.error("Failed to load dashboards:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-full"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Business Intelligence</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Analyze your data and generate insights</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center gap-3 mb-4">
            <BarChart3 className="text-primary-500" size={24} />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Sample Chart</h2>
          </div>
          <div className="h-64 flex items-center justify-center bg-gray-50 dark:bg-gray-700 rounded">
            <p className="text-gray-500">Chart visualization would appear here</p>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center gap-3 mb-4">
            <TrendingUp className="text-primary-500" size={24} />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Trends</h2>
          </div>
          <div className="h-64 flex items-center justify-center bg-gray-50 dark:bg-gray-700 rounded">
            <p className="text-gray-500">Trend analysis would appear here</p>
          </div>
        </div>
      </div>

      {dashboards.length === 0 && (
        <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow">
          <BarChart3 className="mx-auto text-gray-400 mb-4" size={48} />
          <p className="text-gray-600 dark:text-gray-400">No dashboards configured yet</p>
        </div>
      )}
    </div>
  );
}
