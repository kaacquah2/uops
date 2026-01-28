import { useState, useEffect } from "react";
import { Scale, Plus, X, FileText, Calendar, User } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { invoke } from "@tauri-apps/api/tauri";

interface LegalCase {
  id: string;
  case_number: string;
  title: string;
  description: string;
  case_type: string;
  priority: string;
  status: string;
  assigned_to: string | null;
  assigned_to_email: string | null;
  plaintiff: string | null;
  defendant: string | null;
  court: string | null;
  filing_date: string | null;
  hearing_date: string | null;
  resolution: string | null;
  created_at: string;
  closed_at: string | null;
}

export default function LegalCasesPage() {
  const { token } = useAuthStore();
  const [cases, setCases] = useState<LegalCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    case_type: "litigation",
    priority: "medium",
    plaintiff: "",
    defendant: "",
    court: "",
    filing_date: "",
    hearing_date: "",
  });

  useEffect(() => {
    loadCases();
  }, []);

  const loadCases = async () => {
    if (!token) return;
    try {
      const data = await invoke<LegalCase[]>("get_legal_cases", { token });
      setCases(data);
    } catch (error) {
      console.error("Failed to load cases:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      await invoke("create_legal_case", {
        title: formData.title,
        description: formData.description,
        caseType: formData.case_type,
        priority: formData.priority,
        plaintiff: formData.plaintiff || null,
        defendant: formData.defendant || null,
        court: formData.court || null,
        filingDate: formData.filing_date || null,
        hearingDate: formData.hearing_date || null,
        token,
      });

      setShowModal(false);
      setFormData({
        title: "",
        description: "",
        case_type: "litigation",
        priority: "medium",
        plaintiff: "",
        defendant: "",
        court: "",
        filing_date: "",
        hearing_date: "",
      });
      loadCases();
    } catch (error) {
      console.error("Failed to create case:", error);
      alert("Failed to create legal case");
    }
  };

  const getPriorityBadge = (priority: string) => {
    const colors = {
      low: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
      medium: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      high: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
      critical: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
    };
    return colors[priority as keyof typeof colors] || colors.medium;
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      open: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      "under-review": "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
      "in-progress": "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      settled: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      closed: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
    };
    return colors[status as keyof typeof colors] || colors.open;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Legal Cases
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage litigation, disputes, and legal matters
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={20} />
          New Case
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <Scale className="text-blue-500" size={24} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Cases</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{cases.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <Scale className="text-blue-500" size={20} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Open</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {cases.filter((c) => c.status === "open").length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <Scale className="text-yellow-500" size={20} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">In Progress</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {cases.filter((c) => c.status === "in-progress").length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <Scale className="text-green-500" size={20} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Settled</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {cases.filter((c) => c.status === "settled").length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <Scale className="text-gray-500" size={20} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Closed</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {cases.filter((c) => c.status === "closed").length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Cases List */}
      <div className="space-y-4">
        {cases.map((legalCase) => (
          <div
            key={legalCase.id}
            className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-sm font-mono">
                    {legalCase.case_number}
                  </span>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {legalCase.title}
                  </h3>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getPriorityBadge(legalCase.priority)}`}>
                    {legalCase.priority}
                  </span>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusBadge(legalCase.status)}`}>
                    {legalCase.status}
                  </span>
                </div>

                <p className="text-gray-600 dark:text-gray-400 mb-3">
                  {legalCase.description}
                </p>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                      <FileText size={14} />
                      Type
                    </p>
                    <p className="font-medium text-gray-900 dark:text-white capitalize">
                      {legalCase.case_type}
                    </p>
                  </div>
                  {legalCase.plaintiff && (
                    <div>
                      <p className="text-gray-500 dark:text-gray-400">Plaintiff</p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {legalCase.plaintiff}
                      </p>
                    </div>
                  )}
                  {legalCase.defendant && (
                    <div>
                      <p className="text-gray-500 dark:text-gray-400">Defendant</p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {legalCase.defendant}
                      </p>
                    </div>
                  )}
                  {legalCase.court && (
                    <div>
                      <p className="text-gray-500 dark:text-gray-400">Court</p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {legalCase.court}
                      </p>
                    </div>
                  )}
                  {legalCase.filing_date && (
                    <div>
                      <p className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                        <Calendar size={14} />
                        Filed
                      </p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {new Date(legalCase.filing_date).toLocaleDateString()}
                      </p>
                    </div>
                  )}
                  {legalCase.hearing_date && (
                    <div>
                      <p className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                        <Calendar size={14} />
                        Hearing
                      </p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {new Date(legalCase.hearing_date).toLocaleDateString()}
                      </p>
                    </div>
                  )}
                  {legalCase.assigned_to_email && (
                    <div>
                      <p className="text-gray-500 dark:text-gray-400 flex items-center gap-1">
                        <User size={14} />
                        Assigned
                      </p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {legalCase.assigned_to_email}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <button className="text-blue-600 hover:text-blue-800 dark:text-blue-400 text-sm font-medium">
                Manage
              </button>
            </div>
          </div>
        ))}

        {cases.length === 0 && (
          <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg">
            <Scale className="mx-auto text-gray-400 mb-4" size={48} />
            <p className="text-gray-600 dark:text-gray-400">No legal cases yet</p>
            <button
              onClick={() => setShowModal(true)}
              className="mt-4 text-blue-600 hover:text-blue-700"
            >
              Create your first case
            </button>
          </div>
        )}
      </div>

      {/* Create Case Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Create Legal Case
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Case Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="e.g., Contract Dispute with Vendor"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Brief description of the case..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Case Type
                  </label>
                  <select
                    value={formData.case_type}
                    onChange={(e) => setFormData({ ...formData, case_type: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="litigation">Litigation</option>
                    <option value="arbitration">Arbitration</option>
                    <option value="mediation">Mediation</option>
                    <option value="compliance">Compliance</option>
                    <option value="corporate">Corporate</option>
                    <option value="employment">Employment</option>
                    <option value="intellectual-property">Intellectual Property</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Priority
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Plaintiff
                  </label>
                  <input
                    type="text"
                    value={formData.plaintiff}
                    onChange={(e) => setFormData({ ...formData, plaintiff: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Defendant
                  </label>
                  <input
                    type="text"
                    value={formData.defendant}
                    onChange={(e) => setFormData({ ...formData, defendant: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Court/Venue
                </label>
                <input
                  type="text"
                  value={formData.court}
                  onChange={(e) => setFormData({ ...formData, court: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="e.g., Superior Court of California"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Filing Date
                  </label>
                  <input
                    type="date"
                    value={formData.filing_date}
                    onChange={(e) => setFormData({ ...formData, filing_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Hearing Date
                  </label>
                  <input
                    type="date"
                    value={formData.hearing_date}
                    onChange={(e) => setFormData({ ...formData, hearing_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Create Case
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
