import { useEffect, useState } from "react";
import { Plus, UserCheck, Calendar, ShieldOff } from "lucide-react";
import { delegationApi, usersApi } from "../../lib/tauri";
import { useAuthStore } from "../../stores/authStore";

interface Delegation {
  id: string;
  from_user_id: string;
  from_user_email: string;
  to_user_id: string;
  to_user_email: string;
  permissions: string[];
  start_date: string;
  end_date: string;
  active: boolean;
  created_at: string;
}

export default function DelegationList() {
  const { user, token } = useAuthStore();
  const [delegations, setDelegations] = useState<Delegation[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [formData, setFormData] = useState({
    toUserId: "",
    permissions: [] as string[],
    startDate: "",
    endDate: "",
  });

  useEffect(() => {
    loadDelegations();
  }, []);

  const loadDelegations = async () => {
    try {
      const data = await delegationApi.getMy(token!);
      setDelegations(data as Delegation[]);
    } catch (error) {
      console.error("Failed to load delegations:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    try {
      await delegationApi.create(
        formData.toUserId,
        formData.permissions,
        formData.startDate,
        formData.endDate,
        token!
      );
      await loadDelegations();
      setShowCreateModal(false);
      resetForm();
    } catch (error) {
      console.error("Failed to create delegation:", error);
      alert(`Error: ${error}`);
    }
  };

  const handleRevoke = async (delegationId: string) => {
    if (!confirm("Revoke this delegation?")) return;
    try {
      await delegationApi.revoke(delegationId, token!);
      await loadDelegations();
    } catch (error) {
      console.error("Failed to revoke delegation:", error);
      alert(`Error: ${error}`);
    }
  };

  const resetForm = () => {
    setFormData({
      toUserId: "",
      permissions: [],
      startDate: "",
      endDate: "",
    });
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString();
  };

  const isActive = (delegation: Delegation) => {
    const now = new Date();
    const start = new Date(delegation.start_date);
    const end = new Date(delegation.end_date);
    return delegation.active && now >= start && now <= end;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Delegations
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage temporary access delegations
          </p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowCreateModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600"
        >
          <Plus size={20} />
          Create Delegation
        </button>
      </div>

      {/* Delegations List */}
      <div className="space-y-4">
        {delegations.map((delegation) => {
          const active = isActive(delegation);
          const isFromMe = delegation.from_user_id === user?.id;

          return (
            <div
              key={delegation.id}
              className={`bg-white dark:bg-gray-800 rounded-lg shadow p-6 border-l-4 ${
                active
                  ? "border-green-500"
                  : "border-gray-300 dark:border-gray-600"
              }`}
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <UserCheck size={20} className="text-primary-500" />
                    <h3 className="font-semibold text-gray-900 dark:text-white">
                      {isFromMe
                        ? `Delegated to ${delegation.to_user_email}`
                        : `Received from ${delegation.from_user_email}`}
                    </h3>
                  </div>

                  <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                    <div className="flex items-center gap-2">
                      <Calendar size={16} />
                      <span>
                        {formatDate(delegation.start_date)} -{" "}
                        {formatDate(delegation.end_date)}
                      </span>
                    </div>

                    <div>
                      <span className="font-medium">Permissions: </span>
                      <span>{delegation.permissions.join(", ")}</span>
                    </div>

                    <div>
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                          active
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                        }`}
                      >
                        {active ? "Active" : "Inactive"}
                      </span>
                    </div>
                  </div>
                </div>

                {isFromMe && active && (
                  <button
                    onClick={() => handleRevoke(delegation.id)}
                    className="flex items-center gap-2 px-3 py-2 border border-red-300 dark:border-red-700 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-sm"
                  >
                    <ShieldOff size={16} />
                    Revoke
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {delegations.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          No delegations yet.
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
              Create Delegation
            </h2>

            <div className="space-y-4 mb-6">
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  Delegation allows you to temporarily grant your permissions to another user.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Delegate To (User ID) *
                </label>
                <input
                  type="text"
                  value={formData.toUserId}
                  onChange={(e) =>
                    setFormData({ ...formData, toUserId: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="User ID"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Start Date *
                </label>
                <input
                  type="datetime-local"
                  value={formData.startDate.slice(0, 16)}
                  onChange={(e) =>
                    setFormData({ ...formData, startDate: new Date(e.target.value).toISOString() })
                  }
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  End Date *
                </label>
                <input
                  type="datetime-local"
                  value={formData.endDate.slice(0, 16)}
                  onChange={(e) =>
                    setFormData({ ...formData, endDate: new Date(e.target.value).toISOString() })
                  }
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Permissions to Delegate
                </label>
                <textarea
                  value={formData.permissions.join("\n")}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      permissions: e.target.value.split("\n").filter((p) => p.trim()),
                    })
                  }
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white font-mono text-sm"
                  rows={4}
                  placeholder="knowledge:items:read&#10;assets:items:read&#10;..."
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  One permission per line (e.g., knowledge:items:read)
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  resetForm();
                }}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={!formData.toUserId || !formData.startDate || !formData.endDate}
                className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
