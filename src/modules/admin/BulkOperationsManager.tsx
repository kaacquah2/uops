import { useState, useEffect } from "react";
import { invoke } from "../../lib/tauriSafe";
import { useAuthStore } from "../../stores/authStore";
import {
  Upload,
  Users,
  Key,
  Shield,
  Download,
  AlertCircle,
  Check,
  FileText,
  Clock,
} from "lucide-react";

interface BulkOperation {
  id: string;
  operation_type: string;
  initiated_by: string;
  total_count: number;
  success_count: number;
  failure_count: number;
  status: string;
  started_at?: string;
  completed_at?: string;
  created_at: string;
  error_log?: string;
}

interface BulkUserRow {
  email: string;
  full_name: string;
  department?: string;
  roles: string[];
  must_change_password: boolean;
}

export default function BulkOperationsManager() {
  const { token } = useAuthStore();
  const [operations, setOperations] = useState<BulkOperation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedTab, setSelectedTab] = useState<"create" | "reset" | "roles">("create");

  // Bulk user creation state
  const [csvData, setCsvData] = useState("");
  const [parsedUsers, setParsedUsers] = useState<BulkUserRow[]>([]);

  // Bulk password reset state
  const [resetEmails, setResetEmails] = useState("");

  // Bulk role assignment state
  const [roleUserIds, setRoleUserIds] = useState("");
  const [rolesToAssign, setRolesToAssign] = useState<string[]>([]);

  useEffect(() => {
    loadOperations();
  }, []);

  const loadOperations = async () => {
    try {
      const data = await invoke<BulkOperation[]>("get_bulk_operations", {
        adminToken: token,
        operationType: null,
      });
      setOperations(data);
    } catch (err: any) {
      console.error("Failed to load operations:", err);
    }
  };

  const handleBulkCreateUsers = async () => {
    if (parsedUsers.length === 0) {
      setError("No users to create. Please parse CSV data first.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const result = await invoke<any>("bulk_create_users", {
        adminToken: token,
        usersData: parsedUsers,
      });

      setSuccess(
        `Bulk operation completed! Created ${result.success} users. Failed: ${result.failed}`
      );
      setCsvData("");
      setParsedUsers([]);
      loadOperations();
    } catch (err: any) {
      setError(err?.toString() || "Failed to create users");
    } finally {
      setLoading(false);
    }
  };

  const handleParseCsv = () => {
    try {
      const lines = csvData.trim().split("\n");
      if (lines.length < 2) {
        setError("CSV must have at least a header row and one data row");
        return;
      }

      const header = lines[0].split(",").map((h) => h.trim());
      const users: BulkUserRow[] = [];

      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(",").map((v) => v.trim());
        const user: any = {};

        header.forEach((col, idx) => {
          user[col] = values[idx] || "";
        });

        users.push({
          email: user.email || "",
          full_name: user.full_name || user.name || "",
          department: user.department || undefined,
          roles: user.roles ? user.roles.split(";") : ["user"],
          must_change_password: user.must_change_password !== "false",
        });
      }

      setParsedUsers(users);
      setSuccess(`Parsed ${users.length} users from CSV`);
      setError("");
    } catch (err: any) {
      setError("Failed to parse CSV: " + err.toString());
    }
  };

  const handleBulkPasswordReset = async () => {
    const emails = resetEmails
      .split("\n")
      .map((e) => e.trim())
      .filter((e) => e);

    if (emails.length === 0) {
      setError("Please enter at least one email address");
      return;
    }

    if (!confirm(`Reset passwords for ${emails.length} users?`)) return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const result = await invoke<any>("bulk_password_reset", {
        adminToken: token,
        userEmails: emails,
        notifyUsers: true,
      });

      setSuccess(
        `Bulk reset completed! Success: ${result.success}, Failed: ${result.failed}`
      );
      setResetEmails("");
      loadOperations();
    } catch (err: any) {
      setError(err?.toString() || "Failed to reset passwords");
    } finally {
      setLoading(false);
    }
  };

  const handleBulkAssignRoles = async () => {
    const userIds = roleUserIds
      .split("\n")
      .map((id) => id.trim())
      .filter((id) => id);

    if (userIds.length === 0 || rolesToAssign.length === 0) {
      setError("Please enter user IDs and select roles");
      return;
    }

    if (!confirm(`Assign ${rolesToAssign.length} roles to ${userIds.length} users?`)) return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const result = await invoke<any>("bulk_assign_roles", {
        adminToken: token,
        userIds,
        roles: rolesToAssign,
      });

      setSuccess(
        `Bulk assignment completed! Success: ${result.success}, Failed: ${result.failed}`
      );
      setRoleUserIds("");
      setRolesToAssign([]);
      loadOperations();
    } catch (err: any) {
      setError(err?.toString() || "Failed to assign roles");
    } finally {
      setLoading(false);
    }
  };

  const getOperationIcon = (type: string) => {
    switch (type) {
      case "user_creation":
        return <Users size={16} />;
      case "password_reset":
        return <Key size={16} />;
      case "role_assignment":
        return <Shield size={16} />;
      default:
        return <FileText size={16} />;
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Upload size={28} />
          Bulk Operations
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Perform batch operations on users, roles, and passwords
        </p>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded">
          {success}
        </div>
      )}

      <div className="flex gap-4 border-b border-gray-200 dark:border-gray-700">
        <button
          onClick={() => setSelectedTab("create")}
          className={`px-4 py-2 font-medium transition-colors flex items-center gap-2 ${
            selectedTab === "create"
              ? "text-primary-600 border-b-2 border-primary-600"
              : "text-gray-500 hover:text-gray-700 dark:text-gray-400"
          }`}
        >
          <Users size={18} />
          Create Users
        </button>
        <button
          onClick={() => setSelectedTab("reset")}
          className={`px-4 py-2 font-medium transition-colors flex items-center gap-2 ${
            selectedTab === "reset"
              ? "text-primary-600 border-b-2 border-primary-600"
              : "text-gray-500 hover:text-gray-700 dark:text-gray-400"
          }`}
        >
          <Key size={18} />
          Reset Passwords
        </button>
        <button
          onClick={() => setSelectedTab("roles")}
          className={`px-4 py-2 font-medium transition-colors flex items-center gap-2 ${
            selectedTab === "roles"
              ? "text-primary-600 border-b-2 border-primary-600"
              : "text-gray-500 hover:text-gray-700 dark:text-gray-400"
          }`}
        >
          <Shield size={18} />
          Assign Roles
        </button>
      </div>

      {selectedTab === "create" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
              Bulk User Creation from CSV
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  CSV Data
                </label>
                <textarea
                  value={csvData}
                  onChange={(e) => setCsvData(e.target.value)}
                  rows={10}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-white font-mono text-sm"
                  placeholder="email,full_name,department,roles,must_change_password&#10;john@company.com,John Doe,IT,user;it_staff,true"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  CSV format: email,full_name,department,roles (semicolon-separated),must_change_password
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleParseCsv}
                  className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
                >
                  Parse CSV
                </button>
                {parsedUsers.length > 0 && (
                  <button
                    onClick={handleBulkCreateUsers}
                    disabled={loading}
                    className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors disabled:opacity-50"
                  >
                    {loading
                      ? "Creating..."
                      : `Create ${parsedUsers.length} Users`}
                  </button>
                )}
              </div>

              {parsedUsers.length > 0 && (
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded">
                  <h3 className="font-medium text-gray-900 dark:text-white mb-2">
                    Parsed Users ({parsedUsers.length})
                  </h3>
                  <div className="max-h-48 overflow-y-auto space-y-1 text-sm">
                    {parsedUsers.map((user, idx) => (
                      <div
                        key={idx}
                        className="text-gray-700 dark:text-gray-300"
                      >
                        {idx + 1}. {user.email} - {user.full_name} ({user.roles.join(", ")})
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {selectedTab === "reset" && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
            Bulk Password Reset
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Email Addresses (one per line)
              </label>
              <textarea
                value={resetEmails}
                onChange={(e) => setResetEmails(e.target.value)}
                rows={10}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-white font-mono text-sm"
                placeholder="john@company.com&#10;jane@company.com&#10;bob@company.com"
              />
            </div>

            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 p-3 rounded text-sm text-yellow-800 dark:text-yellow-200">
              <strong>⚠️ Warning:</strong> This will reset passwords and invalidate
              all sessions for these users. They will be required to change their
              password on next login.
            </div>

            <button
              onClick={handleBulkPasswordReset}
              disabled={loading || !resetEmails.trim()}
              className="w-full py-3 px-4 bg-orange-500 hover:bg-orange-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Processing..." : "Reset Passwords"}
            </button>
          </div>
        </div>
      )}

      {selectedTab === "roles" && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
            Bulk Role Assignment
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                User IDs (one per line)
              </label>
              <textarea
                value={roleUserIds}
                onChange={(e) => setRoleUserIds(e.target.value)}
                rows={8}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-white font-mono text-sm"
                placeholder="user-uuid-1&#10;user-uuid-2&#10;user-uuid-3"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Roles to Assign
              </label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {[
                  "user",
                  "admin",
                  "hr_manager",
                  "finance_manager",
                  "it_manager",
                ].map((role) => (
                  <label
                    key={role}
                    className="flex items-center gap-2 p-3 border border-gray-300 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700"
                  >
                    <input
                      type="checkbox"
                      checked={rolesToAssign.includes(role)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setRolesToAssign([...rolesToAssign, role]);
                        } else {
                          setRolesToAssign(
                            rolesToAssign.filter((r) => r !== role)
                          );
                        }
                      }}
                      className="w-4 h-4 text-primary-500 rounded"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                      {role.replace("_", " ")}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <button
              onClick={handleBulkAssignRoles}
              disabled={loading || !roleUserIds.trim() || rolesToAssign.length === 0}
              className="w-full py-3 px-4 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Processing..." : "Assign Roles"}
            </button>
          </div>
        </div>
      )}

      {/* Operation History */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
            Recent Operations
          </h3>
        </div>
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-900">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Type
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Total
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Success
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Failed
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Date
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {operations.map((op) => (
              <tr key={op.id}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    {getOperationIcon(op.operation_type)}
                    <span className="text-sm text-gray-900 dark:text-white">
                      {op.operation_type.replace("_", " ")}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                  {op.total_count}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600 dark:text-green-400">
                  {op.success_count}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600 dark:text-red-400">
                  {op.failure_count}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${
                      op.status === "completed"
                        ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                        : op.status === "processing"
                        ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                        : "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200"
                    }`}
                  >
                    {op.status === "processing" && <Clock size={12} />}
                    {op.status === "completed" && <Check size={12} />}
                    {op.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                  {new Date(op.created_at).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {operations.length === 0 && (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            No bulk operations yet
          </div>
        )}
      </div>
    </div>
  );
}
