import { useEffect, useState } from "react";
import { Plus, Link as LinkIcon, Mail, MessageSquare, Webhook, Edit2, Trash2, TestTube } from "lucide-react";
import { integrationsApi } from "../../lib/tauri";
import { useAuthStore } from "../../stores/authStore";
import { usePermission } from "../../hooks/usePermission";

interface Integration {
  id: string;
  integration_type: string;
  name: string;
  config: any;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export default function IntegrationsConfig() {
  const { token } = useAuthStore();
  const { isAdmin } = usePermission();
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedType, setSelectedType] = useState<string>("");

  const [formData, setFormData] = useState({
    name: "",
    type: "",
    config: {} as any,
  });

  useEffect(() => {
    loadIntegrations();
  }, []);

  const loadIntegrations = async () => {
    try {
      const data = await integrationsApi.getAll(null, token!);
      setIntegrations(data as Integration[]);
    } catch (error) {
      console.error("Failed to load integrations:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    try {
      await integrationsApi.create(
        formData.type,
        formData.name,
        formData.config,
        token!
      );
      await loadIntegrations();
      setShowCreateModal(false);
      resetForm();
    } catch (error) {
      console.error("Failed to create integration:", error);
      alert(`Error: ${error}`);
    }
  };

  const handleDelete = async (integrationId: string) => {
    if (!confirm("Delete this integration?")) return;
    try {
      await integrationsApi.delete(integrationId, token!);
      await loadIntegrations();
    } catch (error) {
      console.error("Failed to delete integration:", error);
      alert(`Error: ${error}`);
    }
  };

  const handleTest = async (integrationId: string) => {
    try {
      const result = await integrationsApi.test(integrationId, token!);
      alert(result);
    } catch (error) {
      console.error("Failed to test integration:", error);
      alert(`Error: ${error}`);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      type: "",
      config: {},
    });
  };

  const getIntegrationIcon = (type: string) => {
    switch (type) {
      case "slack":
        return <MessageSquare className="text-purple-500" />;
      case "email":
        return <Mail className="text-blue-500" />;
      case "webhook":
        return <Webhook className="text-green-500" />;
      default:
        return <LinkIcon className="text-gray-500" />;
    }
  };

  const renderConfigForm = () => {
    switch (formData.type) {
      case "webhook":
        return (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Webhook URL *
              </label>
              <input
                type="url"
                value={formData.config.url || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    config: { ...formData.config, url: e.target.value },
                  })
                }
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="https://example.com/webhook"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Authorization Header (Optional)
              </label>
              <input
                type="text"
                value={formData.config.auth_header || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    config: { ...formData.config, auth_header: e.target.value },
                  })
                }
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="Bearer token123..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                HTTP Method
              </label>
              <select
                value={formData.config.method || "POST"}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    config: { ...formData.config, method: e.target.value },
                  })
                }
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="PATCH">PATCH</option>
              </select>
            </div>
          </>
        );

      case "slack":
        return (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Slack Webhook URL *
              </label>
              <input
                type="url"
                value={formData.config.webhook_url || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    config: { ...formData.config, webhook_url: e.target.value },
                  })
                }
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="https://hooks.slack.com/services/..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Channel (Optional)
              </label>
              <input
                type="text"
                value={formData.config.channel || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    config: { ...formData.config, channel: e.target.value },
                  })
                }
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="#general"
              />
            </div>
          </>
        );

      case "email":
        return (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                SMTP Host *
              </label>
              <input
                type="text"
                value={formData.config.smtp_host || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    config: { ...formData.config, smtp_host: e.target.value },
                  })
                }
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="smtp.gmail.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                SMTP Port *
              </label>
              <input
                type="number"
                value={formData.config.smtp_port || 587}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    config: { ...formData.config, smtp_port: parseInt(e.target.value) },
                  })
                }
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Username *
              </label>
              <input
                type="text"
                value={formData.config.smtp_username || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    config: { ...formData.config, smtp_username: e.target.value },
                  })
                }
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Password *
              </label>
              <input
                type="password"
                value={formData.config.smtp_password || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    config: { ...formData.config, smtp_password: e.target.value },
                  })
                }
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                From Email *
              </label>
              <input
                type="email"
                value={formData.config.from_email || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    config: { ...formData.config, from_email: e.target.value },
                  })
                }
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                placeholder="noreply@example.com"
              />
            </div>
          </>
        );

      default:
        return null;
    }
  };

  if (!isAdmin()) {
    return (
      <div className="text-center py-12">
        <LinkIcon className="mx-auto h-12 w-12 text-gray-400" />
        <h2 className="mt-4 text-lg font-medium text-gray-900 dark:text-white">
          Access Denied
        </h2>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          You don't have permission to manage integrations.
        </p>
      </div>
    );
  }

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
            Integrations
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Configure external integrations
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
          Add Integration
        </button>
      </div>

      {/* Integrations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {integrations.map((integration) => (
          <div
            key={integration.id}
            className="bg-white dark:bg-gray-800 rounded-lg shadow p-6"
          >
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center gap-3">
                {getIntegrationIcon(integration.integration_type)}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {integration.name}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 capitalize">
                    {integration.integration_type}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <span
                  className={`px-2 py-1 rounded text-xs font-medium ${
                    integration.active
                      ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                      : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                  }`}
                >
                  {integration.active ? "Active" : "Inactive"}
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => handleTest(integration.id)}
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-sm"
              >
                <TestTube size={16} />
                Test
              </button>
              <button
                onClick={() => handleDelete(integration.id)}
                className="p-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <Trash2 size={16} className="text-red-500" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {integrations.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          No integrations configured. Add one to get started.
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
              Add Integration
            </h2>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Integration Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="e.g., Main Slack Workspace"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Integration Type *
                </label>
                <select
                  value={formData.type}
                  onChange={(e) =>
                    setFormData({ ...formData, type: e.target.value, config: {} })
                  }
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">Select type...</option>
                  <option value="webhook">Webhook</option>
                  <option value="slack">Slack</option>
                  <option value="email">Email (SMTP)</option>
                </select>
              </div>

              {formData.type && renderConfigForm()}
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
                disabled={!formData.name || !formData.type}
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
