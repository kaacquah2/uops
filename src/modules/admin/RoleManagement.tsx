import { useEffect, useState } from "react";
import { Plus, Trash2, Edit2, Shield } from "lucide-react";
import { rolesApi } from "../../lib/tauri";
import { useAuthStore } from "../../stores/authStore";
import { usePermission } from "../../hooks/usePermission";

interface Role {
  id: string;
  name: string;
  description: string | null;
  permissions: string[];
  created_at: string;
}

interface Permission {
  id: string;
  module: string;
  resource: string;
  action: string;
  description: string | null;
}

export default function RoleManagement() {
  const { token } = useAuthStore();
  const { isAdmin } = usePermission();
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    selectedPermissions: [] as string[],
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [rolesData, permsData] = await Promise.all([
        rolesApi.getAll(token!),
        rolesApi.getAvailablePermissions(token!),
      ]);
      setRoles(rolesData as Role[]);
      setPermissions(permsData as Permission[]);
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    try {
      await rolesApi.create(
        formData.name,
        formData.description || null,
        formData.selectedPermissions,
        token!
      );
      await loadData();
      setShowCreateModal(false);
      resetForm();
    } catch (error) {
      console.error("Failed to create role:", error);
      alert(`Error: ${error}`);
    }
  };

  const handleUpdate = async () => {
    if (!editingRole) return;
    try {
      await rolesApi.update(
        editingRole.id,
        formData.name,
        formData.description || null,
        formData.selectedPermissions,
        token!
      );
      await loadData();
      setEditingRole(null);
      resetForm();
    } catch (error) {
      console.error("Failed to update role:", error);
      alert(`Error: ${error}`);
    }
  };

  const handleDelete = async (roleId: string) => {
    if (!confirm("Are you sure you want to delete this role?")) return;
    try {
      await rolesApi.delete(roleId, token!);
      await loadData();
    } catch (error) {
      console.error("Failed to delete role:", error);
      alert(`Error: ${error}`);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      selectedPermissions: [],
    });
  };

  const openEditModal = (role: Role) => {
    setFormData({
      name: role.name,
      description: role.description || "",
      selectedPermissions: role.permissions,
    });
    setEditingRole(role);
  };

  const togglePermission = (permId: string) => {
    setFormData((prev) => ({
      ...prev,
      selectedPermissions: prev.selectedPermissions.includes(permId)
        ? prev.selectedPermissions.filter((p) => p !== permId)
        : [...prev.selectedPermissions, permId],
    }));
  };

  const groupPermissionsByModule = () => {
    const grouped: Record<string, Permission[]> = {};
    permissions.forEach((perm) => {
      if (!grouped[perm.module]) {
        grouped[perm.module] = [];
      }
      grouped[perm.module].push(perm);
    });
    return grouped;
  };

  if (!isAdmin()) {
    return (
      <div className="text-center py-12">
        <Shield className="mx-auto h-12 w-12 text-gray-400" />
        <h2 className="mt-4 text-lg font-medium text-gray-900 dark:text-white">
          Access Denied
        </h2>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          You don't have permission to manage roles.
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
            Role Management
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage user roles and permissions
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
          Create Role
        </button>
      </div>

      {/* Roles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {roles.map((role) => (
          <div
            key={role.id}
            className="bg-white dark:bg-gray-800 rounded-lg shadow p-6"
          >
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {role.name}
                </h3>
                {role.description && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    {role.description}
                  </p>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => openEditModal(role)}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                >
                  <Edit2 size={16} className="text-blue-500" />
                </button>
                <button
                  onClick={() => handleDelete(role.id)}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                >
                  <Trash2 size={16} className="text-red-500" />
                </button>
              </div>
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              <span className="font-medium">{role.permissions.length}</span>{" "}
              permissions
            </div>
          </div>
        ))}
      </div>

      {/* Create/Edit Modal */}
      {(showCreateModal || editingRole) && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                {editingRole ? "Edit Role" : "Create New Role"}
              </h2>

              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Role Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    placeholder="e.g., Project Manager"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    rows={2}
                    placeholder="Optional description"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Permissions
                  </label>
                  <div className="border border-gray-300 dark:border-gray-600 rounded-lg p-4 max-h-96 overflow-y-auto">
                    {Object.entries(groupPermissionsByModule()).map(
                      ([module, perms]) => (
                        <div key={module} className="mb-4 last:mb-0">
                          <h4 className="font-semibold text-gray-900 dark:text-white mb-2 capitalize">
                            {module}
                          </h4>
                          <div className="space-y-2">
                            {perms.map((perm) => (
                              <label
                                key={perm.id}
                                className="flex items-center gap-2 cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={formData.selectedPermissions.includes(
                                    perm.id
                                  )}
                                  onChange={() => togglePermission(perm.id)}
                                  className="rounded"
                                />
                                <span className="text-sm text-gray-700 dark:text-gray-300">
                                  {perm.action} {perm.resource}
                                  {perm.description && (
                                    <span className="text-gray-500">
                                      {" "}
                                      - {perm.description}
                                    </span>
                                  )}
                                </span>
                              </label>
                            ))}
                          </div>
                        </div>
                      )
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  onClick={() => {
                    setShowCreateModal(false);
                    setEditingRole(null);
                    resetForm();
                  }}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  onClick={editingRole ? handleUpdate : handleCreate}
                  className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600"
                >
                  {editingRole ? "Update" : "Create"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
