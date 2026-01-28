import { useEffect, useState } from "react";
import { Plus, Gavel, User, AlertCircle, CheckCircle } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { legalApi } from "../../lib/tauri";
import { toast } from "../../lib/toast";
import { usePermission } from "../../hooks/usePermission";
import { ProtectedButton } from "../../components/auth/ProtectedRoute";

interface LegalCase {
  id: string;
  case_number: string;
  title: string;
  case_type: string;
  description: string | null;
  status: string;
  priority: string;
  assigned_to: string | null;
  opposing_party: string | null;
  filing_date: string | null;
  resolution: string | null;
  created_at: string;
  closed_at: string | null;
}

export default function LegalCases() {
  const { token } = useAuthStore();
  const { hasPermission } = usePermission();
  const [cases, setCases] = useState<LegalCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [selectedCase, setSelectedCase] = useState<string | null>(null);
  const [resolution, setResolution] = useState("");
  const [newCase, setNewCase] = useState({
    title: "",
    caseType: "litigation",
    description: "",
    priority: "medium",
    opposingParty: "",
    filingDate: "",
  });

  useEffect(() => {
    loadCases();
  }, []);

  const loadCases = async () => {
    if (!token) return;
    try {
      const data = await legalApi.getLegalCases(token);
      setCases(data as LegalCase[]);
    } catch (error) {
      console.error("Failed to load legal cases:", error);
      toast.error("Failed to load legal cases");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      await toast.promise(
        legalApi.createLegalCase(
          token,
          newCase.title,
          newCase.caseType,
          newCase.description || null,
          newCase.priority,
          null, // assigned_to
          newCase.opposingParty || null,
          newCase.filingDate || null
        ),
        {
          pending: "Creating legal case...",
          success: "Legal case created successfully!",
          error: "Failed to create legal case",
        }
      );
      setShowModal(false);
      setNewCase({
        title: "",
        caseType: "litigation",
        description: "",
        priority: "medium",
        opposingParty: "",
        filingDate: "",
      });
      loadCases();
    } catch (error) {
      console.error("Failed to create case:", error);
    }
  };

  const handleClose = async () => {
    if (!token || !selectedCase) return;
    try {
      await toast.promise(
        legalApi.closeLegalCase(token, selectedCase, resolution),
        {
          pending: "Closing case...",
          success: "Case closed successfully!",
          error: "Failed to close case",
        }
      );
      setShowCloseModal(false);
      setSelectedCase(null);
      setResolution("");
      loadCases();
    } catch (error) {
      console.error("Failed to close case:", error);
    }
  };

  const handleUpdateStatus = async (caseId: string, status: string) => {
    if (!token) return;
    try {
      await toast.promise(
        legalApi.updateLegalCase(token, caseId, status, null, null),
        {
          pending: "Updating status...",
          success: `Case status updated to ${status}!`,
          error: "Failed to update status",
        }
      );
      loadCases();
    } catch (error) {
      console.error("Failed to update status:", error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "closed":
      case "settled":
        return "text-green-600 bg-green-100 dark:bg-green-900/20 dark:text-green-400";
      case "in_progress":
        return "text-blue-600 bg-blue-100 dark:bg-blue-900/20 dark:text-blue-400";
      case "open":
        return "text-yellow-600 bg-yellow-100 dark:bg-yellow-900/20 dark:text-yellow-400";
      default:
        return "text-gray-600 bg-gray-100 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "critical":
        return "text-red-600";
      case "high":
        return "text-orange-600";
      case "medium":
        return "text-yellow-600";
      case "low":
        return "text-green-600";
      default:
        return "text-gray-600";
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
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Legal Cases
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Track litigation, disputes, and legal proceedings
          </p>
        </div>
        <ProtectedButton
          permission="legal:cases:write"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
        >
          <Plus size={20} className="mr-2" />
          New Case
        </ProtectedButton>
      </div>

      {/* Cases Grid */}
      <div className="grid gap-4">
        {cases.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow">
            <Gavel size={48} className="mx-auto text-gray-400 mb-3" />
            <p className="text-gray-600 dark:text-gray-400">No legal cases yet</p>
          </div>
        ) : (
          cases.map((legalCase) => (
            <div
              key={legalCase.id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow p-6"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <Gavel className="text-red-500" size={24} />
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {legalCase.title}
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {legalCase.case_number}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Type
                      </p>
                      <p className="font-medium text-gray-900 dark:text-white capitalize">
                        {legalCase.case_type}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Priority
                      </p>
                      <p className={`font-medium ${getPriorityColor(legalCase.priority)}`}>
                        {legalCase.priority.toUpperCase()}
                      </p>
                    </div>
                    {legalCase.opposing_party && (
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Opposing Party
                        </p>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {legalCase.opposing_party}
                        </p>
                      </div>
                    )}
                    {legalCase.filing_date && (
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Filing Date
                        </p>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {new Date(legalCase.filing_date).toLocaleDateString()}
                        </p>
                      </div>
                    )}
                    {legalCase.description && (
                      <div className="col-span-2">
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Description
                        </p>
                        <p className="text-gray-900 dark:text-white mt-1">
                          {legalCase.description}
                        </p>
                      </div>
                    )}
                    {legalCase.resolution && (
                      <div className="col-span-2">
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Resolution
                        </p>
                        <p className="text-gray-900 dark:text-white mt-1">
                          {legalCase.resolution}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span
                    className={`px-3 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                      legalCase.status
                    )}`}
                  >
                    {legalCase.status}
                  </span>
                  <div className="flex flex-col gap-2 mt-2">
                    {legalCase.status === "open" && (
                      <button
                        onClick={() => handleUpdateStatus(legalCase.id, "in_progress")}
                        className="text-sm px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
                      >
                        Start Progress
                      </button>
                    )}
                    {legalCase.status !== "closed" && legalCase.status !== "settled" && (
                      <ProtectedButton
                        permission="legal:cases:write"
                        onClick={() => {
                          setSelectedCase(legalCase.id);
                          setShowCloseModal(true);
                        }}
                        className="text-sm px-3 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors"
                      >
                        Close Case
                      </ProtectedButton>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Case Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                Create New Legal Case
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Case Title *
                    </label>
                    <input
                      type="text"
                      value={newCase.title}
                      onChange={(e) =>
                        setNewCase({ ...newCase, title: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Case Type *
                    </label>
                    <select
                      value={newCase.caseType}
                      onChange={(e) =>
                        setNewCase({ ...newCase, caseType: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value="litigation">Litigation</option>
                      <option value="contract_dispute">Contract Dispute</option>
                      <option value="employment">Employment</option>
                      <option value="intellectual_property">Intellectual Property</option>
                      <option value="regulatory">Regulatory</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Priority *
                    </label>
                    <select
                      value={newCase.priority}
                      onChange={(e) =>
                        setNewCase({ ...newCase, priority: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Opposing Party
                    </label>
                    <input
                      type="text"
                      value={newCase.opposingParty}
                      onChange={(e) =>
                        setNewCase({ ...newCase, opposingParty: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Filing Date
                    </label>
                    <input
                      type="date"
                      value={newCase.filingDate}
                      onChange={(e) =>
                        setNewCase({ ...newCase, filingDate: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Description *
                    </label>
                    <textarea
                      value={newCase.description}
                      onChange={(e) =>
                        setNewCase({ ...newCase, description: e.target.value })
                      }
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
                      required
                    />
                  </div>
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
                    Create Case
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Close Case Modal */}
      {showCloseModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md">
            <div className="p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                Close Legal Case
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Resolution Details *
                  </label>
                  <textarea
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
                    placeholder="Describe the case resolution..."
                    required
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowCloseModal(false);
                    setSelectedCase(null);
                    setResolution("");
                  }}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleClose}
                  disabled={!resolution}
                  className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Close Case
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
