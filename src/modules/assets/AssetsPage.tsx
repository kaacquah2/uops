import { useEffect, useState } from "react";
import { assetsApi } from "../../lib/tauri";
import { Plus, Package } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { ProtectedButton } from "../../components/auth/ProtectedRoute";
import { toast } from "../../lib/toast";

interface Asset {
  id: string;
  name: string;
  type: string;
  serial: string | null;
  location: string | null;
  owner: string | null;
  status: string;
  purchase_date: string | null;
  purchase_cost: number | null;
  created_at: string;
  updated_at: string;
}

export default function AssetsPage() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newAsset, setNewAsset] = useState({
    name: "",
    type: "hardware",
    serial: "",
    location: "",
    status: "active",
  });
  const { user } = useAuthStore();

  useEffect(() => {
    loadAssets();
  }, []);

  const loadAssets = async () => {
    try {
      const data = await assetsApi.getAll();
      setAssets(data as Asset[]);
    } catch (error) {
      console.error("Failed to load assets:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await toast.promise(
        assetsApi.create({
          name: newAsset.name,
          assetType: newAsset.type,
          serial: newAsset.serial || null,
          location: newAsset.location || null,
          owner: user?.id || null,
          status: newAsset.status,
          purchaseDate: null,
          purchaseCost: null,
        }),
        {
          pending: "Creating asset...",
          success: "Asset created successfully!",
          error: "Failed to create asset",
        }
      );
      setShowModal(false);
      setNewAsset({ name: "", type: "hardware", serial: "", location: "", status: "active" });
      loadAssets();
    } catch (error) {
      console.error("Failed to create asset:", error);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-full"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Assets & Inventory</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Track and manage your organization's assets</p>
        </div>
        <ProtectedButton
          permission="assets:items:write"
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
        >
          <Plus size={20} />
          New Asset
        </ProtectedButton>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {assets.map((asset) => (
          <div key={asset.id} className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-start justify-between mb-4">
              <Package className="text-primary-500" size={24} />
              <span className={`text-xs px-2 py-1 rounded ${asset.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                {asset.status}
              </span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{asset.name}</h3>
            <div className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
              <p>Type: {asset.type}</p>
              {asset.serial && <p>Serial: {asset.serial}</p>}
              {asset.location && <p>Location: {asset.location}</p>}
            </div>
          </div>
        ))}
      </div>

      {assets.length === 0 && (
        <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow">
          <Package className="mx-auto text-gray-400 mb-4" size={48} />
          <p className="text-gray-600 dark:text-gray-400">No assets yet. Add your first one!</p>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">New Asset</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Name</label>
                <input type="text" value={newAsset.name} onChange={(e) => setNewAsset({ ...newAsset, name: e.target.value })} required className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Type</label>
                <select value={newAsset.type} onChange={(e) => setNewAsset({ ...newAsset, type: e.target.value })} className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white">
                  <option value="hardware">Hardware</option>
                  <option value="software">Software</option>
                  <option value="equipment">Equipment</option>
                  <option value="vehicle">Vehicle</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Serial Number</label>
                <input type="text" value={newAsset.serial} onChange={(e) => setNewAsset({ ...newAsset, serial: e.target.value })} className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Location</label>
                <input type="text" value={newAsset.location} onChange={(e) => setNewAsset({ ...newAsset, location: e.target.value })} className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white" />
              </div>
              <div className="flex gap-3 justify-end">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
