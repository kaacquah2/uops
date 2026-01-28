import { useState, useEffect } from "react";
import { AlertTriangle, Plus, X, TrendingUp, Shield } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { invoke } from "@tauri-apps/api/tauri";

interface Risk {
  id: string;
  title: string;
  description: string;
  category: string;
  likelihood: string;
  impact: string;
  risk_score: number;
  status: string;
  mitigation_plan: string | null;
  owner_id: string | null;
  owner_email: string | null;
  identified_at: string;
  last_review: string | null;
}

export default function RiskManagement() {
  const { token } = useAuthStore();
  const [risks, setRisks] = useState<Risk[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "operational",
    likelihood: "medium",
    impact: "medium",
    mitigation_plan: "",
  });

  useEffect(() => {
    loadRisks();
  }, []);

  const loadRisks = async () => {
    if (!token) return;
    try {
      const data = await invoke<Risk[]>("get_risks", { token });
      setRisks(data);
    } catch (error) {
      console.error("Failed to load risks:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      await invoke("create_risk", {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        likelihood: formData.likelihood,
        impact: formData.impact,
        mitigationPlan: formData.mitigation_plan || null,
        token,
      });

      setShowModal(false);
      setFormData({
        title: "",
        description: "",
        category: "operational",
        likelihood: "medium",
        impact: "medium",
        mitigation_plan: "",
      });
      loadRisks();
    } catch (error) {
      console.error("Failed to create risk:", error);
      alert("Failed to create risk");
    }
  };

  const calculateRiskScore = (likelihood: string, impact: string): number => {
    const likelihoodValues = { low: 1, medium: 2, high: 3, critical: 4 };
    const impactValues = { low: 1, medium: 2, high: 3, critical: 4 };
    return (likelihoodValues[likelihood as keyof typeof likelihoodValues] || 2) *
           (impactValues[impact as keyof typeof impactValues] || 2);
  };

  const getRiskLevel = (score: number): { label: string; color: string } => {
    if (score >= 12) return { label: "Critical", color: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200" };
    if (score >= 8) return { label: "High", color: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200" };
    if (score >= 4) return { label: "Medium", color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200" };
    return { label: "Low", color: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" };
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      identified: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      assessed: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
      mitigated: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      accepted: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
    };
    return colors[status as keyof typeof colors] || colors.identified;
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
            Risk Management
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Identify, assess, and mitigate organizational risks
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={20} />
          Add Risk
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="text-blue-500" size={24} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Risks</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{risks.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="text-red-500" size={20} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Critical</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {risks.filter((r) => r.risk_score >= 12).length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="text-orange-500" size={20} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">High</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {risks.filter((r) => r.risk_score >= 8 && r.risk_score < 12).length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <Shield className="text-green-500" size={20} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Mitigated</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {risks.filter((r) => r.status === "mitigated").length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <TrendingUp className="text-purple-500" size={20} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Active</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {risks.filter((r) => r.status !== "mitigated" && r.status !== "accepted").length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Risk Matrix Visual */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Risk Heat Map
        </h3>
        <div className="grid grid-cols-5 gap-2">
          {/* Headers */}
          <div></div>
          <div className="text-center text-sm font-medium text-gray-600 dark:text-gray-400">Low</div>
          <div className="text-center text-sm font-medium text-gray-600 dark:text-gray-400">Medium</div>
          <div className="text-center text-sm font-medium text-gray-600 dark:text-gray-400">High</div>
          <div className="text-center text-sm font-medium text-gray-600 dark:text-gray-400">Critical</div>
          
          {/* Critical Impact Row */}
          <div className="text-right text-sm font-medium text-gray-600 dark:text-gray-400 pr-2">Critical</div>
          <div className="h-16 bg-orange-200 dark:bg-orange-900 rounded flex items-center justify-center font-bold">
            {risks.filter((r) => r.impact === "critical" && r.likelihood === "low").length}
          </div>
          <div className="h-16 bg-orange-300 dark:bg-orange-800 rounded flex items-center justify-center font-bold">
            {risks.filter((r) => r.impact === "critical" && r.likelihood === "medium").length}
          </div>
          <div className="h-16 bg-red-400 dark:bg-red-800 rounded flex items-center justify-center font-bold">
            {risks.filter((r) => r.impact === "critical" && r.likelihood === "high").length}
          </div>
          <div className="h-16 bg-red-600 dark:bg-red-900 rounded flex items-center justify-center font-bold text-white">
            {risks.filter((r) => r.impact === "critical" && r.likelihood === "critical").length}
          </div>
          
          {/* High Impact Row */}
          <div className="text-right text-sm font-medium text-gray-600 dark:text-gray-400 pr-2">High</div>
          <div className="h-16 bg-yellow-200 dark:bg-yellow-900 rounded flex items-center justify-center font-bold">
            {risks.filter((r) => r.impact === "high" && r.likelihood === "low").length}
          </div>
          <div className="h-16 bg-orange-300 dark:bg-orange-800 rounded flex items-center justify-center font-bold">
            {risks.filter((r) => r.impact === "high" && r.likelihood === "medium").length}
          </div>
          <div className="h-16 bg-orange-400 dark:bg-orange-700 rounded flex items-center justify-center font-bold">
            {risks.filter((r) => r.impact === "high" && r.likelihood === "high").length}
          </div>
          <div className="h-16 bg-red-500 dark:bg-red-800 rounded flex items-center justify-center font-bold">
            {risks.filter((r) => r.impact === "high" && r.likelihood === "critical").length}
          </div>
          
          {/* Medium Impact Row */}
          <div className="text-right text-sm font-medium text-gray-600 dark:text-gray-400 pr-2">Medium</div>
          <div className="h-16 bg-green-200 dark:bg-green-900 rounded flex items-center justify-center font-bold">
            {risks.filter((r) => r.impact === "medium" && r.likelihood === "low").length}
          </div>
          <div className="h-16 bg-yellow-300 dark:bg-yellow-800 rounded flex items-center justify-center font-bold">
            {risks.filter((r) => r.impact === "medium" && r.likelihood === "medium").length}
          </div>
          <div className="h-16 bg-yellow-400 dark:bg-yellow-700 rounded flex items-center justify-center font-bold">
            {risks.filter((r) => r.impact === "medium" && r.likelihood === "high").length}
          </div>
          <div className="h-16 bg-orange-400 dark:bg-orange-700 rounded flex items-center justify-center font-bold">
            {risks.filter((r) => r.impact === "medium" && r.likelihood === "critical").length}
          </div>
          
          {/* Low Impact Row */}
          <div className="text-right text-sm font-medium text-gray-600 dark:text-gray-400 pr-2">Low</div>
          <div className="h-16 bg-green-300 dark:bg-green-800 rounded flex items-center justify-center font-bold">
            {risks.filter((r) => r.impact === "low" && r.likelihood === "low").length}
          </div>
          <div className="h-16 bg-green-400 dark:bg-green-700 rounded flex items-center justify-center font-bold">
            {risks.filter((r) => r.impact === "low" && r.likelihood === "medium").length}
          </div>
          <div className="h-16 bg-yellow-400 dark:bg-yellow-700 rounded flex items-center justify-center font-bold">
            {risks.filter((r) => r.impact === "low" && r.likelihood === "high").length}
          </div>
          <div className="h-16 bg-yellow-500 dark:bg-yellow-600 rounded flex items-center justify-center font-bold">
            {risks.filter((r) => r.impact === "low" && r.likelihood === "critical").length}
          </div>
        </div>
        <div className="mt-4 text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Likelihood (horizontal) × Impact (vertical)
          </p>
        </div>
      </div>

      {/* Risks List */}
      <div className="space-y-4">
        {risks.sort((a, b) => b.risk_score - a.risk_score).map((risk) => {
          const riskLevel = getRiskLevel(risk.risk_score);
          return (
            <div
              key={risk.id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {risk.title}
                    </h3>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${riskLevel.color}`}>
                      {riskLevel.label} ({risk.risk_score})
                    </span>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusBadge(risk.status)}`}>
                      {risk.status}
                    </span>
                  </div>

                  <p className="text-gray-600 dark:text-gray-400 mb-3">
                    {risk.description}
                  </p>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500 dark:text-gray-400">Category</p>
                      <p className="font-medium text-gray-900 dark:text-white capitalize">
                        {risk.category}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500 dark:text-gray-400">Likelihood</p>
                      <p className="font-medium text-gray-900 dark:text-white capitalize">
                        {risk.likelihood}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500 dark:text-gray-400">Impact</p>
                      <p className="font-medium text-gray-900 dark:text-white capitalize">
                        {risk.impact}
                      </p>
                    </div>
                    {risk.owner_email && (
                      <div>
                        <p className="text-gray-500 dark:text-gray-400">Owner</p>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {risk.owner_email}
                        </p>
                      </div>
                    )}
                  </div>

                  {risk.mitigation_plan && (
                    <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded">
                      <p className="text-sm font-medium text-blue-900 dark:text-blue-200 mb-1">
                        Mitigation Plan:
                      </p>
                      <p className="text-sm text-blue-800 dark:text-blue-300">
                        {risk.mitigation_plan}
                      </p>
                    </div>
                  )}
                </div>

                <button className="text-blue-600 hover:text-blue-800 dark:text-blue-400 text-sm font-medium">
                  Manage
                </button>
              </div>
            </div>
          );
        })}

        {risks.length === 0 && (
          <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg">
            <AlertTriangle className="mx-auto text-gray-400 mb-4" size={48} />
            <p className="text-gray-600 dark:text-gray-400">No risks identified yet</p>
            <button
              onClick={() => setShowModal(true)}
              className="mt-4 text-blue-600 hover:text-blue-700"
            >
              Add your first risk
            </button>
          </div>
        )}
      </div>

      {/* Create Risk Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Add Risk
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
                  Risk Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="e.g., Data Breach Risk"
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
                  placeholder="Detailed description of the risk..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Category
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="operational">Operational</option>
                  <option value="financial">Financial</option>
                  <option value="strategic">Strategic</option>
                  <option value="compliance">Compliance</option>
                  <option value="reputational">Reputational</option>
                  <option value="technology">Technology</option>
                  <option value="security">Security</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Likelihood
                  </label>
                  <select
                    value={formData.likelihood}
                    onChange={(e) => setFormData({ ...formData, likelihood: e.target.value })}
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
                    Impact
                  </label>
                  <select
                    value={formData.impact}
                    onChange={(e) => setFormData({ ...formData, impact: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>

              <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded">
                <p className="text-sm font-medium text-gray-900 dark:text-white mb-1">
                  Risk Score Preview:
                </p>
                <p className="text-lg font-bold">
                  {calculateRiskScore(formData.likelihood, formData.impact)} -{" "}
                  <span className={getRiskLevel(calculateRiskScore(formData.likelihood, formData.impact)).color.replace("bg-", "text-").replace("-100", "-700")}>
                    {getRiskLevel(calculateRiskScore(formData.likelihood, formData.impact)).label}
                  </span>
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Mitigation Plan
                </label>
                <textarea
                  rows={3}
                  value={formData.mitigation_plan}
                  onChange={(e) => setFormData({ ...formData, mitigation_plan: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="How will this risk be mitigated?"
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
                  Add Risk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
