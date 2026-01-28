import { useState, useEffect } from "react";
import { TrendingUp, Plus, X, Lightbulb, CheckCircle, Clock } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { invoke } from "@tauri-apps/api/tauri";

interface Improvement {
  id: string;
  title: string;
  description: string;
  process_id: string | null;
  proposed_by: string;
  proposed_by_email: string | null;
  status: string;
  priority: string;
  estimated_impact: string | null;
  estimated_savings: number | null;
  implementation_date: string | null;
  created_at: string;
  completed_at: string | null;
}

export default function ImprovementTracking() {
  const { token } = useAuthStore();
  const [improvements, setImprovements] = useState<Improvement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    priority: "medium",
    estimated_impact: "",
    estimated_savings: "",
    implementation_date: "",
  });

  useEffect(() => {
    loadImprovements();
  }, []);

  const loadImprovements = async () => {
    if (!token) return;
    try {
      const data = await invoke<Improvement[]>("get_improvements", { token });
      setImprovements(data);
    } catch (error) {
      console.error("Failed to load improvements:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      await invoke("create_improvement", {
        title: formData.title,
        description: formData.description,
        priority: formData.priority,
        estimatedImpact: formData.estimated_impact || null,
        estimatedSavings: formData.estimated_savings ? parseFloat(formData.estimated_savings) : null,
        implementationDate: formData.implementation_date || null,
        token,
      });

      setShowModal(false);
      setFormData({
        title: "",
        description: "",
        priority: "medium",
        estimated_impact: "",
        estimated_savings: "",
        implementation_date: "",
      });
      loadImprovements();
    } catch (error) {
      console.error("Failed to create improvement:", error);
      alert("Failed to create improvement");
    }
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      proposed: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      "under-review": "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      approved: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
      "in-progress": "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
      completed: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      rejected: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
    };
    return colors[status as keyof typeof colors] || colors.proposed;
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
            Process Improvements
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Track and implement continuous improvement initiatives
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={20} />
          Propose Improvement
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <Lightbulb className="text-blue-500" size={24} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Ideas</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {improvements.length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <Clock className="text-yellow-500" size={24} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Under Review</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {improvements.filter((i) => i.status === "under-review").length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <TrendingUp className="text-orange-500" size={24} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">In Progress</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {improvements.filter((i) => i.status === "in-progress").length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <CheckCircle className="text-green-500" size={24} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Completed</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {improvements.filter((i) => i.status === "completed").length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <TrendingUp className="text-purple-500" size={24} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Est. Savings</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                ${improvements.reduce((sum, i) => sum + (i.estimated_savings || 0), 0).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Improvements List */}
      <div className="space-y-4">
        {improvements.map((improvement) => (
          <div
            key={improvement.id}
            className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {improvement.title}
                  </h3>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getPriorityBadge(improvement.priority)}`}>
                    {improvement.priority}
                  </span>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusBadge(improvement.status)}`}>
                    {improvement.status}
                  </span>
                </div>

                <p className="text-gray-600 dark:text-gray-400 mb-3">
                  {improvement.description}
                </p>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  {improvement.proposed_by_email && (
                    <div>
                      <p className="text-gray-500 dark:text-gray-400">Proposed By</p>
                      <p className="font-medium text-gray-900 dark:text-white text-xs">
                        {improvement.proposed_by_email}
                      </p>
                    </div>
                  )}
                  {improvement.estimated_impact && (
                    <div>
                      <p className="text-gray-500 dark:text-gray-400">Expected Impact</p>
                      <p className="font-medium text-gray-900 dark:text-white capitalize">
                        {improvement.estimated_impact}
                      </p>
                    </div>
                  )}
                  {improvement.estimated_savings !== null && (
                    <div>
                      <p className="text-gray-500 dark:text-gray-400">Est. Savings</p>
                      <p className="font-bold text-green-600 dark:text-green-400">
                        ${improvement.estimated_savings.toLocaleString()}
                      </p>
                    </div>
                  )}
                  {improvement.implementation_date && (
                    <div>
                      <p className="text-gray-500 dark:text-gray-400">Target Date</p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {new Date(improvement.implementation_date).toLocaleDateString()}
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

        {improvements.length === 0 && (
          <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg">
            <Lightbulb className="mx-auto text-gray-400 mb-4" size={48} />
            <p className="text-gray-600 dark:text-gray-400">No improvement proposals yet</p>
            <button
              onClick={() => setShowModal(true)}
              className="mt-4 text-blue-600 hover:text-blue-700"
            >
              Propose your first improvement
            </button>
          </div>
        )}
      </div>

      {/* Create Improvement Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Propose Process Improvement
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
                  Improvement Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="e.g., Automate Invoice Processing"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description *
                </label>
                <textarea
                  required
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Detailed description of the proposed improvement..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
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

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Expected Impact
                  </label>
                  <select
                    value={formData.estimated_impact}
                    onChange={(e) => setFormData({ ...formData, estimated_impact: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="">Select impact...</option>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="transformative">Transformative</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Estimated Savings ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.estimated_savings}
                    onChange={(e) => setFormData({ ...formData, estimated_savings: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Target Implementation Date
                  </label>
                  <input
                    type="date"
                    value={formData.implementation_date}
                    onChange={(e) => setFormData({ ...formData, implementation_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>

              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  💡 <strong>Tip:</strong> Include specific metrics, KPIs, and expected outcomes to strengthen your proposal.
                </p>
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
                  Submit Proposal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
