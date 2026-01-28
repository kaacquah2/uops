import { useState, useEffect } from "react";
import { Server, Plus, X, Monitor, Smartphone, Printer } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { invoke } from "@tauri-apps/api/tauri";

interface ITAsset {
  id: string;
  asset_tag: string;
  asset_type: string;
  make: string | null;
  model: string | null;
  serial_number: string | null;
  assigned_to: string | null;
  assigned_to_email: string | null;
  purchase_date: string | null;
  warranty_end: string | null;
  status: string;
  location: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export default function ITAssets() {
  const { token } = useAuthStore();
  const [assets, setAssets] = useState<ITAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    asset_type: "laptop",
    make: "",
    model: "",
    serial_number: "",
    purchase_date: "",
    warranty_end: "",
    location: "",
    notes: "",
  });

  useEffect(() => {
    loadAssets();
  }, []);

  const loadAssets = async () => {
    if (!token) return;
    try {
      const data = await invoke<ITAsset[]>("get_it_assets", { token });
      setAssets(data);
    } catch (error) {
      console.error("Failed to load assets:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      await invoke("create_it_asset", {
        assetType: formData.asset_type,
        make: formData.make || null,
        model: formData.model || null,
        serialNumber: formData.serial_number || null,
        purchaseDate: formData.purchase_date || null,
        warrantyEnd: formData.warranty_end || null,
        location: formData.location || null,
        notes: formData.notes || null,
        token,
      });

      setShowModal(false);
      setFormData({
        asset_type: "laptop",
        make: "",
        model: "",
        serial_number: "",
        purchase_date: "",
        warranty_end: "",
        location: "",
        notes: "",
      });
      loadAssets();
    } catch (error) {
      console.error("Failed to create asset:", error);
      alert("Failed to create asset");
    }
  };

  const getAssetIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case "laptop":
      case "desktop":
        return <Monitor className="text-blue-500" size={24} />;
      case "phone":
      case "tablet":
        return <Smartphone className="text-purple-500" size={24} />;
      case "printer":
        return <Printer className="text-green-500" size={24} />;
      default:
        return <Server className="text-gray-500" size={24} />;
    }
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      available: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      assigned: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      maintenance: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      faulty: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
      retired: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
    };
    return colors[status as keyof typeof colors] || colors.available;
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
            IT Assets
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Track hardware, software, and equipment inventory
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={20} />
          Add Asset
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <Server className="text-blue-500" size={24} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Assets</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{assets.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <Server className="text-green-500" size={24} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Available</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {assets.filter((a) => a.status === "available").length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <Server className="text-blue-500" size={24} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Assigned</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {assets.filter((a) => a.status === "assigned").length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <Server className="text-yellow-500" size={24} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Maintenance</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {assets.filter((a) => a.status === "maintenance").length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <Server className="text-red-500" size={24} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Faulty</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {assets.filter((a) => a.status === "faulty").length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Assets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {assets.map((asset) => (
          <div
            key={asset.id}
            className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-start gap-3 mb-4">
              {getAssetIcon(asset.asset_type)}
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    {asset.asset_tag}
                  </h3>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusBadge(asset.status)}`}>
                    {asset.status}
                  </span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 capitalize">
                  {asset.asset_type}
                </p>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              {asset.make && asset.model && (
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Model:</span>{" "}
                  <span className="text-gray-900 dark:text-white">
                    {asset.make} {asset.model}
                  </span>
                </div>
              )}
              {asset.serial_number && (
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Serial:</span>{" "}
                  <span className="text-gray-900 dark:text-white font-mono text-xs">
                    {asset.serial_number}
                  </span>
                </div>
              )}
              {asset.assigned_to_email && (
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Assigned to:</span>{" "}
                  <span className="text-gray-900 dark:text-white">{asset.assigned_to_email}</span>
                </div>
              )}
              {asset.location && (
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Location:</span>{" "}
                  <span className="text-gray-900 dark:text-white">{asset.location}</span>
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 flex justify-between">
              <button className="text-blue-600 hover:text-blue-800 dark:text-blue-400 text-sm font-medium">
                View Details
              </button>
              {asset.status === "available" && (
                <button className="text-green-600 hover:text-green-800 dark:text-green-400 text-sm font-medium">
                  Assign
                </button>
              )}
            </div>
          </div>
        ))}

        {assets.length === 0 && (
          <div className="col-span-full text-center py-12 bg-white dark:bg-gray-800 rounded-lg">
            <Server className="mx-auto text-gray-400 mb-4" size={48} />
            <p className="text-gray-600 dark:text-gray-400">No IT assets yet</p>
            <button
              onClick={() => setShowModal(true)}
              className="mt-4 text-blue-600 hover:text-blue-700"
            >
              Add your first asset
            </button>
          </div>
        )}
      </div>

      {/* Create Asset Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Add IT Asset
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
                  Asset Type *
                </label>
                <select
                  value={formData.asset_type}
                  onChange={(e) => setFormData({ ...formData, asset_type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="laptop">Laptop</option>
                  <option value="desktop">Desktop</option>
                  <option value="phone">Phone</option>
                  <option value="tablet">Tablet</option>
                  <option value="printer">Printer</option>
                  <option value="monitor">Monitor</option>
                  <option value="server">Server</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Make
                  </label>
                  <input
                    type="text"
                    value={formData.make}
                    onChange={(e) => setFormData({ ...formData, make: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    placeholder="e.g., Dell, Apple"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Model
                  </label>
                  <input
                    type="text"
                    value={formData.model}
                    onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    placeholder="e.g., Latitude 5520"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Serial Number
                </label>
                <input
                  type="text"
                  value={formData.serial_number}
                  onChange={(e) => setFormData({ ...formData, serial_number: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="e.g., SN123456789"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Purchase Date
                  </label>
                  <input
                    type="date"
                    value={formData.purchase_date}
                    onChange={(e) => setFormData({ ...formData, purchase_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Warranty End
                  </label>
                  <input
                    type="date"
                    value={formData.warranty_end}
                    onChange={(e) => setFormData({ ...formData, warranty_end: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Location
                </label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="e.g., Floor 3, IT Room"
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
                  placeholder="Additional information..."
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
                  Add Asset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
