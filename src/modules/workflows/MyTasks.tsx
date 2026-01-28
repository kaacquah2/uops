import { useEffect, useState } from "react";
import { CheckCircle, Clock, AlertTriangle } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";

interface WorkflowTask {
  id: string;
  instance_id: string;
  step_id: string;
  assigned_to: string;
  status: string;
  action_taken: string | null;
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
}

export default function MyTasks() {
  const { token } = useAuthStore();
  const [tasks, setTasks] = useState<WorkflowTask[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    try {
      const { invoke } = await import("@tauri-apps/api/tauri");
      const data = await invoke("get_my_workflow_tasks", { token });
      setTasks(data as WorkflowTask[]);
    } catch (error) {
      console.error("Failed to load tasks:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async (taskId: string, action: string) => {
    try {
      const { invoke } = await import("@tauri-apps/api/tauri");
      await invoke("complete_workflow_task", {
        taskId,
        action,
        token,
      });
      await loadTasks();
    } catch (error) {
      console.error("Failed to complete task:", error);
      alert(`Error: ${error}`);
    }
  };

  const isOverdue = (dueDate: string | null) => {
    if (!dueDate) return false;
    return new Date(dueDate) < new Date();
  };

  const formatDueDate = (dueDate: string | null) => {
    if (!dueDate) return "No deadline";
    const date = new Date(dueDate);
    const now = new Date();
    const diffHours = Math.floor(
      (date.getTime() - now.getTime()) / (1000 * 60 * 60)
    );

    if (diffHours < 0) return "Overdue";
    if (diffHours < 24) return `Due in ${diffHours}h`;
    return date.toLocaleDateString();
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
          My Tasks
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Workflow tasks assigned to you
        </p>
      </div>

      {/* Task Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <Clock className="text-blue-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Pending
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            {tasks.filter((t) => t.status === "pending").length}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <AlertTriangle className="text-red-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Overdue
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            {tasks.filter((t) => isOverdue(t.due_date)).length}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <CheckCircle className="text-green-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Due Soon
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            {
              tasks.filter(
                (t) =>
                  t.due_date &&
                  new Date(t.due_date).getTime() - new Date().getTime() < 86400000
              ).length
            }
          </p>
        </div>
      </div>

      {/* Tasks List */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        {tasks.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <CheckCircle className="mx-auto h-12 w-12 mb-2 opacity-50" />
            <p>No pending tasks. Great job!</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {tasks.map((task) => (
              <div key={task.id} className="p-6">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">
                      Workflow Task
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                      Instance: {task.instance_id.slice(0, 8)}...
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded text-xs font-medium ${
                      isOverdue(task.due_date)
                        ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                        : "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                    }`}
                  >
                    {formatDueDate(task.due_date)}
                  </span>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleComplete(task.id, "approved")}
                    className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 text-sm"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => handleComplete(task.id, "rejected")}
                    className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 text-sm"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => handleComplete(task.id, "completed")}
                    className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 text-sm"
                  >
                    Complete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
