import { useEffect, useState } from "react";
import { Plus, TrendingUp, Check, X, Lightbulb } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { operationsApi } from "../../lib/tauri";
import { toast } from "../../lib/toast";
import { usePermission } from "../../hooks/usePermission";
import { ProtectedButton } from "../../components/auth/ProtectedRoute";

interface ProcessImprovement {
  id: string;
  process_id: string;
  submitted_by: string;
  title: string;
  description: string;
  expected_benefit: string | null;
  status: string;
  reviewed_by: string | null;
  implemented_at: string | null;
  created_at: string;
}

interface Process {
  id: string;
  name: string;
}

export default function ProcessImprovements() {
  const { token } = useAuthStore();
  const { hasPermission } = usePermission();
  const [improvements, setImprovements] = useState<ProcessImprovement[]>([]);
  const [processes, setProcesses] = useState<Process[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newImprovement, setNewImprovement] = useState({
    processId: "",
    title: "",
    description: "",
    expectedBenefit: "",
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    if (!token) return;
    try {
      const [improvementsData, processesData] = await Promise.all([
        operationsApi.getProcessImprovements(token),
        operationsApi.getProcesses(token),
      ]);
      setImprovements(improvementsData as ProcessImprovement[]);
      setProcesses(processesData as Process[]);
    } catch (error) {
      console.error("Failed to load data:", error);
      toast.error("Failed to load process improvements");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      await toast.promise(
        operationsApi.createProcessImprovement(
          token,
          newImprovement.processId,
          newImprovement.title,
          newImprovement.description,
          newImprovement.expectedBenefit || null
        ),
        {
          pending: "Submitting improvement...",
          success: "Improvement suggestion submitted!",
          error: "Failed to submit improvement",
        }
      );
      setShowModal(false);
      setNewImprovement({
        processId: "",
        title: "",
        description: "",
        expectedBenefit: "",
      });
      loadData();
    } catch (error) {
      console.error("Failed to create improvement:", error);
    }
  };

  const handleApprove = async (improvementId: string) => {
    if (!token) return;
    try {
      await toast.promise(
        operationsApi.approveProcessImprovement(token, improvementId),
        {
          pending: "Approving improvement...",
          success: "Improvement approved!",
          error: "Failed to approve improvement",
        }
      );
      loadData();
    } catch (error) {
      console.error("Failed to approve:", error);
    }
  };

  const handleReject = async (improvementId: string) => {
    if (!token) return;
    if (!confirm("Are you sure you want to reject this improvement suggestion?"))
      return;

    try {
      await toast.promise(
        operationsApi.rejectProcessImprovement(token, improvementId),
        {
          pending: "Rejecting improvement...",
          success: "Improvement rejected",
          error: "Failed to reject improvement",
        }
      );
      loadData();
    } catch (error) {
      console.error("Failed to reject:", error);
    }
  };

  const handleImplement = async (improvementId: string) => {
    if (!token) return;
    try {
      await toast.promise(
        operationsApi.implementProcessImprovement(token, improvementId),
        {
          pending: "Marking as implemented...",
          success: "Improvement marked as implemented!",
          error: "Failed to mark as implemented",
        }
      );
      loadData();
    } catch (error) {
      console.error("Failed to implement:", error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "implemented":
        return "text-green-600 bg-green-100 dark:bg-green-900/20 dark:text-green-400";
      case "approved":
        return "text-blue-600 bg-blue-100 dark:bg-blue-900/20 dark:text-blue-400";
      case "rejected":
        return "text-red-600 bg-red-100 dark:bg-red-900/20 dark:text-red-400";
      case "submitted":
        return "text-yellow-600 bg-yellow-100 dark:bg-yellow-900/20 dark:text-yellow-400";
      default:
        return "text-gray-600 bg-gray-100 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  const getProcessName = (processId: string) => {
    const process = processes.find((p) => p.id === processId);
    return process?.name || "Unknown Process";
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
            Process Improvements
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Submit and review continuous improvement suggestions
          </p>
        </div>
        <ProtectedButton
          permission="operations:improvements:write"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
        >
          <Plus size={20} className="mr-2" />
          Suggest Improvement
        </ProtectedButton>
      </div>

      {/* Improvements Grid */}
      <div className="grid gap-4">
        {improvements.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow">
            <TrendingUp size={48} className="mx-auto text-gray-400 mb-3" />
            <p className="text-gray-600 dark:text-gray-400">
              No improvement suggestions yet
            </p>
          </div>
        ) : (
          improvements.map((improvement) => (
            <div
              key={improvement.id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow p-6"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <Lightbulb className="text-yellow-500" size={24} />
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {improvement.title}
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Process: {getProcessName(improvement.process_id)}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-gray-700 dark:text-gray-300">
                    {improvement.description}
                  </p>
                  {improvement.expected_benefit && (
                    <div className="mt-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3">
                      <p className="text-sm font-medium text-blue-900 dark:text-blue-300">
                        Expected Benefit:
                      </p>
                      <p className="text-sm text-blue-700 dark:text-blue-400 mt-1">
                        {improvement.expected_benefit}
                      </p>
                    </div>
                  )}
                  <div className="mt-4 flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                    <span>
                      Submitted: {new Date(improvement.created_at).toLocaleDateString()}
                    </span>
                    {improvement.implemented_at && (
                      <span>
                        Implemented:{" "}
                        {new Date(improvement.implemented_at).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span
                    className={`px-3 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                      improvement.status
                    )}`}
                  >
                    {improvement.status}
                  </span>
                  {improvement.status === "submitted" && hasPermission("operations:improvements:approve") && (
                    <div className="flex flex-col gap-2 mt-2">
                      <button
                        onClick={() => handleApprove(improvement.id)}
                        className="text-sm px-3 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors inline-flex items-center gap-1"
                      >
                        <Check size={14} />
                        Approve
                      </button>
                      <button
                        onClick={() => handleReject(improvement.id)}
                        className="text-sm px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors inline-flex items-center gap-1"
                      >
                        <X size={14} />
                        Reject
                      </button>
                    </div>
                  )}
                  {improvement.status === "approved" && hasPermission("operations:improvements:write") && (
                    <button
                      onClick={() => handleImplement(improvement.id)}
                      className="text-sm px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors mt-2"
                    >
                      Mark as Implemented
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Improvement Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                Suggest Process Improvement
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Process *
                  </label>
                  <select
                    value={newImprovement.processId}
                    onChange={(e) =>
                      setNewImprovement({ ...newImprovement, processId: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    required
                  >
                    <option value="">Select a process...</option>
                    {processes.map((process) => (
                      <option key={process.id} value={process.id}>
                        {process.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Improvement Title *
                  </label>
                  <input
                    type="text"
                    value={newImprovement.title}
                    onChange={(e) =>
                      setNewImprovement({ ...newImprovement, title: e.target.value })
                    }
                    placeholder="Brief title for the improvement..."
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Description *
                  </label>
                  <textarea
                    value={newImprovement.description}
                    onChange={(e) =>
                      setNewImprovement({ ...newImprovement, description: e.target.value })
                    }
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
                    placeholder="Describe the proposed improvement in detail..."
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Expected Benefit
                  </label>
                  <textarea
                    value={newImprovement.expectedBenefit}
                    onChange={(e) =>
                      setNewImprovement({
                        ...newImprovement,
                        expectedBenefit: e.target.value,
                      })
                    }
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
                    placeholder="What benefits will this bring? (e.g., time savings, cost reduction, quality improvement)"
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
                    Submit Suggestion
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
