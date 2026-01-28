import { CheckSquare, Clock, AlertCircle, Activity } from "lucide-react";
import { useEffect, useState } from "react";
import { statsApi } from "../../lib/tauri";
import { useAuthStore } from "../../stores/authStore";

interface UserStats {
  pending_tasks: number;
  overdue_tasks: number;
  completed_tasks: number;
  unread_notifications: number;
  active_delegations_to_me: number;
  my_active_delegations: number;
}

export default function ContributorDashboard() {
  const { token } = useAuthStore();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    if (!token) return;
    try {
      const data = await statsApi.getUserStats(token);
      setStats(data as UserStats);
    } catch (error) {
      console.error("Failed to load user stats:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          My Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Your tasks and recent activity
        </p>
      </div>

      {/* Personal Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center gap-3 mb-2">
            <CheckSquare className="text-green-500" size={24} />
            <h3 className="font-medium text-gray-600 dark:text-gray-400">
              Pending Tasks
            </h3>
          </div>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats?.pending_tasks || 0}</p>
          <p className="text-sm text-gray-500 mt-1">{stats?.completed_tasks || 0} completed total</p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center gap-3 mb-2">
            <AlertCircle className="text-red-500" size={24} />
            <h3 className="font-medium text-gray-600 dark:text-gray-400">
              Overdue
            </h3>
          </div>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats?.overdue_tasks || 0}</p>
          <p className="text-sm text-gray-500 mt-1">Needs attention</p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center gap-3 mb-2">
            <Activity className="text-blue-500" size={24} />
            <h3 className="font-medium text-gray-600 dark:text-gray-400">
              Notifications
            </h3>
          </div>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats?.unread_notifications || 0}</p>
          <p className="text-sm text-gray-500 mt-1">Unread messages</p>
        </div>
      </div>

      {/* My Tasks */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          My Tasks
        </h2>
        <div className="space-y-2">
          <div className="flex items-center gap-3 p-3 border border-gray-200 dark:border-gray-700 rounded-lg">
            <input type="checkbox" className="h-4 w-4 rounded" />
            <div className="flex-1">
              <p className="font-medium text-gray-900 dark:text-white">
                Review Q1 budget proposal
              </p>
              <p className="text-sm text-gray-500">Due: Today, 5:00 PM</p>
            </div>
            <span className="px-2 py-1 bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 rounded text-xs font-medium">
              High
            </span>
          </div>
          
          <div className="text-center text-sm text-gray-500 dark:text-gray-400 py-4">
            No other tasks
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          My Recent Activity
        </h2>
        <div className="space-y-3">
          <div className="flex gap-3 text-sm">
            <div className="text-gray-400">2h ago</div>
            <div className="flex-1 text-gray-700 dark:text-gray-300">
              You updated <span className="font-medium">Asset #1234</span>
            </div>
          </div>
          <div className="flex gap-3 text-sm">
            <div className="text-gray-400">5h ago</div>
            <div className="flex-1 text-gray-700 dark:text-gray-300">
              You created <span className="font-medium">Knowledge Item: API Guidelines</span>
            </div>
          </div>
          <div className="text-center text-sm text-gray-500 dark:text-gray-400 py-2">
            View all activity
          </div>
        </div>
      </div>
    </div>
  );
}
