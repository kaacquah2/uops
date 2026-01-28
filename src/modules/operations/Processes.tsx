import { useEffect, useState } from "react";
import { Plus, Workflow, PlayCircle, PauseCircle, Archive } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { operationsApi } from "../../lib/tauri";
import { toast } from "../../lib/toast";
import { usePermission } from "../../hooks/usePermission";
import { ProtectedButton } from "../../components/auth/ProtectedRoute";

interface Process {
  id: string;
  name: string;
  description: string | null;
  category: string;
  owner_id: string;
  steps: string | null;
  status: string;
  version: string;
  created_at: string;
  updated_at: string;
}

export default function Processes() {
  const { token } = useAuthStore();
  const { hasPermission } = usePermission();
  const [processes, setProcesses] = useState<Process[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newProcess, setNewProcess] = useState({
    name: "",
    description: "",
    category: "operations",
    steps: "",
  });

  useEffect(() => {
    loadProcesses();
  }, []);

  const loadProcesses = async () => {
    if (!token) return;
    try {
      const data = await operationsApi.getProcesses(token);
      setProcesses(data as Process[]);
    } catch (error) {
      console.error("Failed to load processes:", error);
      toast.error("Failed to load processes");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      await toast.promise(
        operationsApi.createProcess(
          token,
          newProcess.name,
          newProcess.description || null,
          newProcess.category,
          newProcess.steps || null
        ),
        {
          pending: "Creating process...",
          success: "Process created successfully!",
          error: "Failed to create process",
        }
      );
      setShowModal(false);
      setNewProcess({
        name: "",
        description: "",
        category: "operations",
        steps: "",
      });
      loadProcesses();
    } catch (error) {
      console.error("Failed to create process:", error);
    }
  };

  const handleActivate = async (processId: string) => {
    if (!token) return;
    try {
      await toast.promise(operationsApi.activateProcess(token, processId), {
        pending: "Activating process...",
        success: "Process activated!",
        error: "Failed to activate process",
      });
      loadProcesses();
    } catch (error) {
      console.error("Failed to activate:", error);
    }
  };

  const handleDeprecate = async (processId: string) => {
    if (!token) return;
    if (!confirm("Are you sure you want to deprecate this process?")) return;

    try {
      await toast.promise(operationsApi.deprecateProcess(token, processId), {
        pending: "Deprecating process...",
        success: "Process deprecated!",
        error: "Failed to deprecate process",
      });
      loadProcesses();
    } catch (error) {
      console.error("Failed to deprecate:", error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "text-green-600 bg-green-100 dark:bg-green-900/20 dark:text-green-400";
      case "deprecated":
        return "text-red-600 bg-red-100 dark:bg-red-900/20 dark:text-red-400";
      default:
        return "text-gray-600 bg-gray-100 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      operations: "text-blue-600",
      finance: "text-green-600",
      hr: "text-purple-600",
      it: "text-orange-600",
      sales: "text-pink-600",
      marketing: "text-yellow-600",
    };
    return colors[category] || "text-gray-600";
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
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Business Processes
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Document and manage business processes and workflows
          </p>
        </div>
        <ProtectedButton
          permission="operations:processes:write"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
        >
          <Plus size={20} className="mr-2" />
          New Process
        </ProtectedButton>
      </div>

      {/* Processes Grid */}
      <div className="grid gap-4">
        {processes.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow">
            <Workflow size={48} className="mx-auto text-gray-400 mb-3" />
            <p className="text-gray-600 dark:text-gray-400">No processes yet</p>
          </div>
        ) : (
          processes.map((process) => (
            <div
              key={process.id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow p-6"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <Workflow className="text-blue-500" size={24} />
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {process.name}
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Version {process.version}
                      </p>
                    </div>
                  </div>
                  {process.description && (
                    <p className="mt-3 text-gray-700 dark:text-gray-300">
                      {process.description}
                    </p>
                  )}
                  <div className="mt-4 flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        Category:
                      </span>
                      <span className={`text-sm font-medium ${getCategoryColor(process.category)}`}>
                        {process.category}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        Updated:
                      </span>
                      <span className="text-sm text-gray-900 dark:text-white">
                        {new Date(process.updated_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  {process.steps && (
                    <div className="mt-4">
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Process Steps:
                      </p>
                      <div className="bg-gray-50 dark:bg-gray-900 rounded p-3">
                        <pre className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                          {process.steps}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span
                    className={`px-3 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                      process.status
                    )}`}
                  >
                    {process.status}
                  </span>
                  <div className="flex flex-col gap-2 mt-2">
                    {process.status === "draft" && (
                      <ProtectedButton
                        permission="operations:processes:write"
                        onClick={() => handleActivate(process.id)}
                        className="text-sm px-3 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors inline-flex items-center gap-1"
                      >
                        <PlayCircle size={14} />
                        Activate
                      </ProtectedButton>
                    )}
                    {process.status === "active" && (
                      <ProtectedButton
                        permission="operations:processes:write"
                        onClick={() => handleDeprecate(process.id)}
                        className="text-sm px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors inline-flex items-center gap-1"
                      >
                        <Archive size={14} />
                        Deprecate
                      </ProtectedButton>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Process Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                Create New Process
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Process Name *
                  </label>
                  <input
                    type="text"
                    value={newProcess.name}
                    onChange={(e) =>
                      setNewProcess({ ...newProcess, name: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Category *
                  </label>
                  <select
                    value={newProcess.category}
                    onChange={(e) =>
                      setNewProcess({ ...newProcess, category: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="operations">Operations</option>
                    <option value="finance">Finance</option>
                    <option value="hr">Human Resources</option>
                    <option value="it">IT</option>
                    <option value="sales">Sales</option>
                    <option value="marketing">Marketing</option>
                    <option value="legal">Legal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Description
                  </label>
                  <textarea
                    value={newProcess.description}
                    onChange={(e) =>
                      setNewProcess({ ...newProcess, description: e.target.value })
                    }
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
                    placeholder="Brief description of this process..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Process Steps
                  </label>
                  <textarea
                    value={newProcess.steps}
                    onChange={(e) =>
                      setNewProcess({ ...newProcess, steps: e.target.value })
                    }
                    rows={6}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none font-mono text-sm"
                    placeholder="1. Step one&#10;2. Step two&#10;3. Step three..."
                  />
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
                  >
                    Create Process
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
