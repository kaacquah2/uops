import { useState, useEffect } from "react";
import { GitBranch, Plus, X, CheckCircle, Clock, TrendingUp } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { invoke } from "@tauri-apps/api/tauri";

interface Process {
  id: string;
  name: string;
  description: string;
  category: string;
  owner_id: string | null;
  owner_email: string | null;
  status: string;
  efficiency_score: number | null;
  last_review: string | null;
  next_review: string | null;
  created_at: string;
  updated_at: string;
}

export default function ProcessManagement() {
  const { token } = useAuthStore();
  const [processes, setProcesses] = useState<Process[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    category: "core",
    efficiency_score: "",
    next_review: "",
  });

  useEffect(() => {
    loadProcesses();
  }, []);

  const loadProcesses = async () => {
    if (!token) return;
    try {
      const data = await invoke<Process[]>("get_processes", { token });
      setProcesses(data);
    } catch (error) {
      console.error("Failed to load processes:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      await invoke("create_process", {
        name: formData.name,
        description: formData.description,
        category: formData.category,
        efficiencyScore: formData.efficiency_score ? parseFloat(formData.efficiency_score) : null,
        nextReview: formData.next_review || null,
        token,
      });

      setShowModal(false);
      setFormData({
        name: "",
        description: "",
        category: "core",
        efficiency_score: "",
        next_review: "",
      });
      loadProcesses();
    } catch (error) {
      console.error("Failed to create process:", error);
      alert("Failed to create process");
    }
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      active: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      "under-review": "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      optimizing: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      deprecated: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
    };
    return colors[status as keyof typeof colors] || colors.active;
  };

  const getEfficiencyColor = (score: number | null) => {
    if (!score) return "text-gray-500";
    if (score >= 90) return "text-green-600 dark:text-green-400";
    if (score >= 75) return "text-blue-600 dark:text-blue-400";
    if (score >= 60) return "text-yellow-600 dark:text-yellow-400";
    return "text-red-600 dark:text-red-400";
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
            Process Management
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Document, optimize, and track organizational processes
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={20} />
          Add Process
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <GitBranch className="text-blue-500" size={24} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Processes</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{processes.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <CheckCircle className="text-green-500" size={24} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Active</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {processes.filter((p) => p.status === "active").length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <TrendingUp className="text-blue-500" size={24} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Avg Efficiency</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {processes.length > 0
                  ? Math.round(
                      processes.reduce((sum, p) => sum + (p.efficiency_score || 0), 0) / processes.length
                    )
                  : 0}
                %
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
                {processes.filter((p) => p.status === "under-review").length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Process List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {processes.map((process) => (
          <div
            key={process.id}
            className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
          >
            <div className="flex justify-between items-start mb-3">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {process.name}
                  </h3>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusBadge(process.status)}`}>
                    {process.status}
                  </span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  {process.description}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-500 dark:text-gray-400">Category</p>
                <p className="font-medium text-gray-900 dark:text-white capitalize">
                  {process.category}
                </p>
              </div>
              {process.efficiency_score !== null && (
                <div>
                  <p className="text-gray-500 dark:text-gray-400">Efficiency</p>
                  <p className={`font-bold text-lg ${getEfficiencyColor(process.efficiency_score)}`}>
                    {process.efficiency_score}%
                  </p>
                </div>
              )}
              {process.owner_email && (
                <div>
                  <p className="text-gray-500 dark:text-gray-400">Owner</p>
                  <p className="font-medium text-gray-900 dark:text-white text-xs">
                    {process.owner_email}
                  </p>
                </div>
              )}
              {process.next_review && (
                <div>
                  <p className="text-gray-500 dark:text-gray-400">Next Review</p>
                  <p className="font-medium text-gray-900 dark:text-white text-xs">
                    {new Date(process.next_review).toLocaleDateString()}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 flex justify-between">
              <button className="text-blue-600 hover:text-blue-800 dark:text-blue-400 text-sm font-medium">
                View Details
              </button>
              <button className="text-green-600 hover:text-green-800 dark:text-green-400 text-sm font-medium">
                Suggest Improvement
              </button>
            </div>
          </div>
        ))}

        {processes.length === 0 && (
          <div className="col-span-full text-center py-12 bg-white dark:bg-gray-800 rounded-lg">
            <GitBranch className="mx-auto text-gray-400 mb-4" size={48} />
            <p className="text-gray-600 dark:text-gray-400">No processes documented yet</p>
            <button
              onClick={() => setShowModal(true)}
              className="mt-4 text-blue-600 hover:text-blue-700"
            >
              Document your first process
            </button>
          </div>
        )}
      </div>

      {/* Create Process Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full mx-4">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Document New Process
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
                  Process Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="e.g., Employee Onboarding Process"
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
                  placeholder="Detailed process description, steps, and requirements..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="core">Core Business</option>
                    <option value="support">Support</option>
                    <option value="management">Management</option>
                    <option value="hr">Human Resources</option>
                    <option value="finance">Finance</option>
                    <option value="it">IT</option>
                    <option value="operations">Operations</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Current Efficiency (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={formData.efficiency_score}
                    onChange={(e) => setFormData({ ...formData, efficiency_score: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    placeholder="0-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Next Review Date
                </label>
                <input
                  type="date"
                  value={formData.next_review}
                  onChange={(e) => setFormData({ ...formData, next_review: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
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
                  Document Process
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
