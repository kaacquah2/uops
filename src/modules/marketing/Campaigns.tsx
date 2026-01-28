import { useEffect, useState } from "react";
import { Plus, Megaphone, Calendar, DollarSign, TrendingUp, Trash2, BarChart3 } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { marketingApi } from "../../lib/tauri";
import { toast } from "../../lib/toast";
import { usePermission } from "../../hooks/usePermission";
import { ProtectedButton } from "../../components/auth/ProtectedRoute";

interface Campaign {
  id: string;
  name: string;
  campaign_type: string;
  description: string | null;
  start_date: string;
  end_date: string | null;
  budget: number | null;
  spent: number;
  target_audience: string | null;
  status: string;
  created_by: string;
  created_at: string;
}

interface CampaignMetrics {
  id: string;
  campaign_id: string;
  metric_date: string;
  impressions: number;
  clicks: number;
  conversions: number;
  cost: number;
  revenue: number;
}

export default function Campaigns() {
  const { token } = useAuthStore();
  const { hasPermission } = usePermission();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showMetricsModal, setShowMetricsModal] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<CampaignMetrics[]>([]);
  const [newMetrics, setNewMetrics] = useState({
    metricDate: new Date().toISOString().split('T')[0],
    impressions: "",
    clicks: "",
    conversions: "",
    cost: "",
    revenue: "",
  });
  const [newCampaign, setNewCampaign] = useState({
    name: "",
    campaignType: "digital",
    description: "",
    startDate: "",
    endDate: "",
    budget: "",
    targetAudience: "",
  });

  useEffect(() => {
    loadCampaigns();
  }, []);

  const loadCampaigns = async () => {
    if (!token) return;
    try {
      const data = await marketingApi.getCampaigns(token);
      setCampaigns(data as Campaign[]);
    } catch (error) {
      console.error("Failed to load campaigns:", error);
      toast.error("Failed to load campaigns");
    } finally {
      setLoading(false);
    }
  };

  const loadMetrics = async (campaignId: string) => {
    if (!token) return;
    try {
      const data = await marketingApi.getCampaignMetrics(token, campaignId);
      setMetrics(data as CampaignMetrics[]);
    } catch (error) {
      console.error("Failed to load metrics:", error);
      toast.error("Failed to load metrics");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      await toast.promise(
        marketingApi.createCampaign(
          token,
          newCampaign.name,
          newCampaign.campaignType,
          newCampaign.description || null,
          newCampaign.startDate,
          newCampaign.endDate || null,
          newCampaign.budget ? parseFloat(newCampaign.budget) : null,
          newCampaign.targetAudience || null
        ),
        {
          pending: "Creating campaign...",
          success: "Campaign created successfully!",
          error: "Failed to create campaign",
        }
      );
      setShowModal(false);
      setNewCampaign({
        name: "",
        campaignType: "digital",
        description: "",
        startDate: "",
        endDate: "",
        budget: "",
        targetAudience: "",
      });
      loadCampaigns();
    } catch (error) {
      console.error("Failed to create campaign:", error);
    }
  };

  const handleStatusChange = async (campaignId: string, status: string) => {
    if (!token) return;
    try {
      await toast.promise(
        marketingApi.updateCampaignStatus(token, campaignId, status),
        {
          pending: "Updating status...",
          success: `Campaign ${status}!`,
          error: "Failed to update status",
        }
      );
      loadCampaigns();
    } catch (error) {
      console.error("Failed to update status:", error);
    }
  };

  const handleDelete = async (campaignId: string) => {
    if (!token) return;
    if (!confirm("Are you sure you want to delete this campaign?")) return;

    try {
      await toast.promise(marketingApi.deleteCampaign(token, campaignId), {
        pending: "Deleting campaign...",
        success: "Campaign deleted!",
        error: "Failed to delete campaign",
      });
      loadCampaigns();
    } catch (error) {
      console.error("Failed to delete:", error);
    }
  };

  const handleAddMetrics = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !selectedCampaign) return;

    try {
      await toast.promise(
        marketingApi.addCampaignMetrics(
          token,
          selectedCampaign,
          newMetrics.metricDate,
          parseInt(newMetrics.impressions),
          parseInt(newMetrics.clicks),
          parseInt(newMetrics.conversions),
          parseFloat(newMetrics.cost),
          parseFloat(newMetrics.revenue)
        ),
        {
          pending: "Adding metrics...",
          success: "Metrics added successfully!",
          error: "Failed to add metrics",
        }
      );
      setNewMetrics({
        metricDate: new Date().toISOString().split('T')[0],
        impressions: "",
        clicks: "",
        conversions: "",
        cost: "",
        revenue: "",
      });
      loadMetrics(selectedCampaign);
      loadCampaigns(); // Refresh spent amount
    } catch (error) {
      console.error("Failed to add metrics:", error);
    }
  };

  const openMetricsModal = (campaignId: string) => {
    setSelectedCampaign(campaignId);
    setShowMetricsModal(true);
    loadMetrics(campaignId);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "text-green-600 bg-green-100 dark:bg-green-900/20 dark:text-green-400";
      case "completed":
        return "text-blue-600 bg-blue-100 dark:bg-blue-900/20 dark:text-blue-400";
      case "paused":
        return "text-yellow-600 bg-yellow-100 dark:bg-yellow-900/20 dark:text-yellow-400";
      default:
        return "text-gray-600 bg-gray-100 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  const calculateROI = (campaign: Campaign) => {
    if (campaign.spent === 0) return "N/A";
    const totalRevenue = metrics
      .filter((m) => m.campaign_id === campaign.id)
      .reduce((sum, m) => sum + m.revenue, 0);
    const roi = ((totalRevenue - campaign.spent) / campaign.spent) * 100;
    return `${roi.toFixed(1)}%`;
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
            Marketing Campaigns
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Create, launch, and track marketing campaigns
          </p>
        </div>
        <ProtectedButton
          permission="marketing:campaigns:write"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
        >
          <Plus size={20} className="mr-2" />
          New Campaign
        </ProtectedButton>
      </div>

      {/* Campaigns Grid */}
      <div className="grid gap-4">
        {campaigns.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow">
            <Megaphone size={48} className="mx-auto text-gray-400 mb-3" />
            <p className="text-gray-600 dark:text-gray-400">No campaigns yet</p>
          </div>
        ) : (
          campaigns.map((campaign) => (
            <div
              key={campaign.id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow p-6"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <Megaphone className="text-blue-500" size={24} />
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {campaign.name}
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400 capitalize">
                        {campaign.campaign_type} Campaign
                      </p>
                    </div>
                  </div>
                  {campaign.description && (
                    <p className="mt-3 text-gray-700 dark:text-gray-300">
                      {campaign.description}
                    </p>
                  )}
                  <div className="mt-4 grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Period
                      </p>
                      <p className="font-medium text-gray-900 dark:text-white text-sm">
                        {new Date(campaign.start_date).toLocaleDateString()} -{" "}
                        {campaign.end_date
                          ? new Date(campaign.end_date).toLocaleDateString()
                          : "Ongoing"}
                      </p>
                    </div>
                    {campaign.budget && (
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Budget
                        </p>
                        <p className="font-medium text-gray-900 dark:text-white">
                          ${campaign.budget.toLocaleString()}
                        </p>
                      </div>
                    )}
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Spent
                      </p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        ${campaign.spent.toLocaleString()}
                      </p>
                    </div>
                    {campaign.target_audience && (
                      <div className="col-span-3">
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Target Audience
                        </p>
                        <p className="text-gray-900 dark:text-white">
                          {campaign.target_audience}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span
                    className={`px-3 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                      campaign.status
                    )}`}
                  >
                    {campaign.status}
                  </span>
                  <div className="flex flex-col gap-2 mt-2">
                    <button
                      onClick={() => openMetricsModal(campaign.id)}
                      className="text-sm px-3 py-1 bg-purple-100 text-purple-700 rounded hover:bg-purple-200 transition-colors inline-flex items-center gap-1"
                    >
                      <BarChart3 size={14} />
                      Metrics
                    </button>
                    {campaign.status === "planning" && (
                      <button
                        onClick={() => handleStatusChange(campaign.id, "active")}
                        className="text-sm px-3 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors"
                      >
                        Launch
                      </button>
                    )}
                    {campaign.status === "active" && (
                      <>
                        <button
                          onClick={() => handleStatusChange(campaign.id, "paused")}
                          className="text-sm px-3 py-1 bg-yellow-100 text-yellow-700 rounded hover:bg-yellow-200 transition-colors"
                        >
                          Pause
                        </button>
                        <button
                          onClick={() => handleStatusChange(campaign.id, "completed")}
                          className="text-sm px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
                        >
                          Complete
                        </button>
                      </>
                    )}
                    {campaign.status === "paused" && (
                      <button
                        onClick={() => handleStatusChange(campaign.id, "active")}
                        className="text-sm px-3 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors"
                      >
                        Resume
                      </button>
                    )}
                    <ProtectedButton
                      permission="marketing:campaigns:write"
                      onClick={() => handleDelete(campaign.id)}
                      className="text-sm px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors"
                    >
                      <Trash2 size={14} />
                    </ProtectedButton>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Campaign Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                Create New Campaign
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Campaign Name *
                    </label>
                    <input
                      type="text"
                      value={newCampaign.name}
                      onChange={(e) =>
                        setNewCampaign({ ...newCampaign, name: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Campaign Type *
                    </label>
                    <select
                      value={newCampaign.campaignType}
                      onChange={(e) =>
                        setNewCampaign({ ...newCampaign, campaignType: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value="digital">Digital</option>
                      <option value="social_media">Social Media</option>
                      <option value="email">Email</option>
                      <option value="content">Content Marketing</option>
                      <option value="event">Event</option>
                      <option value="print">Print</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Budget
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={newCampaign.budget}
                      onChange={(e) =>
                        setNewCampaign({ ...newCampaign, budget: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Start Date *
                    </label>
                    <input
                      type="date"
                      value={newCampaign.startDate}
                      onChange={(e) =>
                        setNewCampaign({ ...newCampaign, startDate: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      End Date
                    </label>
                    <input
                      type="date"
                      value={newCampaign.endDate}
                      onChange={(e) =>
                        setNewCampaign({ ...newCampaign, endDate: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Target Audience
                    </label>
                    <input
                      type="text"
                      value={newCampaign.targetAudience}
                      onChange={(e) =>
                        setNewCampaign({ ...newCampaign, targetAudience: e.target.value })
                      }
                      placeholder="e.g., Enterprise customers, SMBs, B2C consumers"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Description
                    </label>
                    <textarea
                      value={newCampaign.description}
                      onChange={(e) =>
                        setNewCampaign({ ...newCampaign, description: e.target.value })
                      }
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
                      placeholder="Campaign objectives and strategy..."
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
                    Create Campaign
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Metrics Modal */}
      {showMetricsModal && selectedCampaign && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                Campaign Metrics
              </h2>
              
              {/* Add Metrics Form */}
              <form onSubmit={handleAddMetrics} className="mb-6 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Add Daily Metrics
                </h3>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Date *
                    </label>
                    <input
                      type="date"
                      value={newMetrics.metricDate}
                      onChange={(e) =>
                        setNewMetrics({ ...newMetrics, metricDate: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Impressions *
                    </label>
                    <input
                      type="number"
                      value={newMetrics.impressions}
                      onChange={(e) =>
                        setNewMetrics({ ...newMetrics, impressions: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Clicks *
                    </label>
                    <input
                      type="number"
                      value={newMetrics.clicks}
                      onChange={(e) =>
                        setNewMetrics({ ...newMetrics, clicks: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Conversions *
                    </label>
                    <input
                      type="number"
                      value={newMetrics.conversions}
                      onChange={(e) =>
                        setNewMetrics({ ...newMetrics, conversions: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Cost *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={newMetrics.cost}
                      onChange={(e) =>
                        setNewMetrics({ ...newMetrics, cost: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Revenue *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={newMetrics.revenue}
                      onChange={(e) =>
                        setNewMetrics({ ...newMetrics, revenue: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      required
                    />
                  </div>
                </div>
                <div className="flex justify-end mt-4">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
                  >
                    Add Metrics
                  </button>
                </div>
              </form>

              {/* Metrics List */}
              <div className="space-y-3">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Historical Metrics
                </h3>
                {metrics.length === 0 ? (
                  <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                    No metrics recorded yet
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 dark:bg-gray-900">
                        <tr>
                          <th className="px-4 py-2 text-left">Date</th>
                          <th className="px-4 py-2 text-right">Impressions</th>
                          <th className="px-4 py-2 text-right">Clicks</th>
                          <th className="px-4 py-2 text-right">Conversions</th>
                          <th className="px-4 py-2 text-right">Cost</th>
                          <th className="px-4 py-2 text-right">Revenue</th>
                          <th className="px-4 py-2 text-right">ROI</th>
                        </tr>
                      </thead>
                      <tbody>
                        {metrics.map((metric) => {
                          const roi = metric.cost > 0 
                            ? ((metric.revenue - metric.cost) / metric.cost * 100).toFixed(1)
                            : "N/A";
                          return (
                            <tr key={metric.id} className="border-t border-gray-200 dark:border-gray-700">
                              <td className="px-4 py-2">{new Date(metric.metric_date).toLocaleDateString()}</td>
                              <td className="px-4 py-2 text-right">{metric.impressions.toLocaleString()}</td>
                              <td className="px-4 py-2 text-right">{metric.clicks.toLocaleString()}</td>
                              <td className="px-4 py-2 text-right">{metric.conversions.toLocaleString()}</td>
                              <td className="px-4 py-2 text-right">${metric.cost.toLocaleString()}</td>
                              <td className="px-4 py-2 text-right">${metric.revenue.toLocaleString()}</td>
                              <td className="px-4 py-2 text-right font-medium text-green-600">{roi}%</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="flex justify-end mt-6">
                <button
                  onClick={() => {
                    setShowMetricsModal(false);
                    setSelectedCampaign(null);
                    setMetrics([]);
                  }}
                  className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
