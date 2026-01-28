import { useState, useEffect } from "react";
import { TrendingUp, Plus, X, DollarSign, Calendar } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { invoke } from "@tauri-apps/api/tauri";

interface Deal {
  id: string;
  deal_name: string;
  lead_id: string | null;
  company_name: string;
  value: number;
  currency: string;
  stage: string;
  probability: number;
  expected_close_date: string | null;
  assigned_to: string;
  assigned_to_email: string | null;
  notes: string | null;
  created_at: string;
  closed_at: string | null;
}

const stages = [
  "prospecting",
  "qualification",
  "proposal",
  "negotiation",
  "closed-won",
  "closed-lost",
];

export default function Deals() {
  const { token } = useAuthStore();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    deal_name: "",
    company_name: "",
    value: "",
    currency: "USD",
    expected_close_date: "",
    notes: "",
  });

  useEffect(() => {
    loadDeals();
  }, []);

  const loadDeals = async () => {
    if (!token) return;
    try {
      const data = await invoke<Deal[]>("get_deals", { token });
      setDeals(data);
    } catch (error) {
      console.error("Failed to load deals:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      await invoke("create_deal", {
        dealName: formData.deal_name,
        companyName: formData.company_name,
        value: parseFloat(formData.value),
        currency: formData.currency,
        expectedCloseDate: formData.expected_close_date || null,
        notes: formData.notes || null,
        token,
      });

      setShowModal(false);
      setFormData({
        deal_name: "",
        company_name: "",
        value: "",
        currency: "USD",
        expected_close_date: "",
        notes: "",
      });
      loadDeals();
    } catch (error) {
      console.error("Failed to create deal:", error);
      alert("Failed to create deal");
    }
  };

  const getStageBadge = (stage: string) => {
    const colors = {
      prospecting: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      qualification: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
      proposal: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      negotiation: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
      "closed-won": "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      "closed-lost": "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
    };
    return colors[stage as keyof typeof colors] || colors.prospecting;
  };

  const formatCurrency = (value: number, currency: string) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency,
    }).format(value);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const dealsByStage = stages.reduce((acc, stage) => {
    acc[stage] = deals.filter((d) => d.stage === stage);
    return acc;
  }, {} as Record<string, Deal[]>);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Deal Pipeline
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Track opportunities through the sales pipeline
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={20} />
          New Deal
        </button>
      </div>

      {/* Pipeline Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <TrendingUp className="text-blue-500" size={24} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Deals</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{deals.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <DollarSign className="text-green-500" size={24} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Value</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {formatCurrency(deals.reduce((sum, d) => sum + d.value, 0), "USD")}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <TrendingUp className="text-green-500" size={24} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Won</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {deals.filter((d) => d.stage === "closed-won").length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <TrendingUp className="text-red-500" size={24} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Lost</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {deals.filter((d) => d.stage === "closed-lost").length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="overflow-x-auto">
        <div className="flex gap-4 min-w-max">
          {stages.map((stage) => (
            <div
              key={stage}
              className="flex-shrink-0 w-80 bg-gray-50 dark:bg-gray-900 rounded-lg p-4"
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-gray-900 dark:text-white capitalize">
                  {stage.replace("-", " ")}
                </h3>
                <span className="px-2 py-1 bg-gray-200 dark:bg-gray-700 rounded text-sm font-medium">
                  {dealsByStage[stage]?.length || 0}
                </span>
              </div>

              <div className="space-y-3">
                {dealsByStage[stage]?.map((deal) => (
                  <div
                    key={deal.id}
                    className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 hover:shadow-md transition-shadow cursor-pointer"
                  >
                    <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                      {deal.deal_name}
                    </h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      {deal.company_name}
                    </p>
                    <div className="flex justify-between items-center text-sm">
                      <span className="font-bold text-green-600 dark:text-green-400">
                        {formatCurrency(deal.value, deal.currency)}
                      </span>
                      <span className="text-gray-500 dark:text-gray-400">
                        {deal.probability}%
                      </span>
                    </div>
                    {deal.expected_close_date && (
                      <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                        <Calendar size={12} />
                        Close: {new Date(deal.expected_close_date).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Create Deal Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full mx-4">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Create New Deal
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
                  Deal Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.deal_name}
                  onChange={(e) => setFormData({ ...formData, deal_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="e.g., Enterprise License Agreement"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Company Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.company_name}
                  onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Value *
                  </label>
                  <input
                    type="number"
                    required
                    step="0.01"
                    value={formData.value}
                    onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Currency
                  </label>
                  <select
                    value={formData.currency}
                    onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Expected Close Date
                </label>
                <input
                  type="date"
                  value={formData.expected_close_date}
                  onChange={(e) => setFormData({ ...formData, expected_close_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Notes
                </label>
                <textarea
                  rows={3}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Deal details, key contacts, etc..."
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
                  Create Deal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
