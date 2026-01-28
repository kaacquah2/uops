import { Users, ClipboardList, CheckCircle2, AlertCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { statsApi } from "../../lib/tauri";
import { useAuthStore } from "../../stores/authStore";

interface UserStats {
  pending_tasks: number;
  overdue_tasks: number;
  completed_tasks: number;
  unread_notifications: number;
}

export default function SupervisorDashboard() {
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
      console.error("Failed to load stats:", error);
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
          Supervisor Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Team workload and task management
        </p>
      </div>

      {/* Team Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <Users className="text-blue-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            My Team
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            {/* Team size would come from team stats API */}
            -
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <ClipboardList className="text-purple-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Pending Tasks
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            {stats?.pending_tasks || 0}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <CheckCircle2 className="text-green-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Completed
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            {stats?.completed_tasks || 0}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <AlertCircle className="text-red-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Overdue
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            {stats?.overdue_tasks || 0}
          </p>
        </div>
      </div>

      {/* Team Workload */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Team Workload
        </h2>
        <div className="space-y-4">
          {[
            { name: "Alice Johnson", tasks: 5, completed: 3 },
            { name: "Bob Smith", tasks: 7, completed: 5 },
            { name: "Carol Davis", tasks: 4, completed: 4 },
            { name: "David Wilson", tasks: 6, completed: 2 },
          ].map((member) => (
            <div key={member.name} className="flex items-center justify-between">
              <div className="flex-1">
                <p className="font-medium text-gray-900 dark:text-white">
                  {member.name}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full max-w-xs">
                    <div
                      className="h-2 bg-green-500 rounded-full"
                      style={{
                        width: `${(member.completed / member.tasks) * 100}%`,
                      }}
                    ></div>
                  </div>
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {member.completed}/{member.tasks}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Task Assignment */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Quick Task Assignment
        </h2>
        <div className="flex gap-4">
          <select className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
            <option>Select team member...</option>
            <option>Alice Johnson</option>
            <option>Bob Smith</option>
            <option>Carol Davis</option>
            <option>David Wilson</option>
          </select>
          <button className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600">
            Assign Task
          </button>
        </div>
      </div>
    </div>
  );
}
