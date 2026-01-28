import { useState, useEffect } from "react";
import { invoke } from "../../lib/tauriSafe";
import { useAuthStore } from "../../stores/authStore";
import { Shield, Check, X, Clock, Copy, Mail, AlertCircle } from "lucide-react";

interface PasswordResetRequest {
  id: string;
  user_id?: string;
  email: string;
  reason?: string;
  status: string;
  approved_by?: string;
  approved_at?: string;
  created_at: string;
}

interface AccountCreationRequest {
  id: string;
  email: string;
  full_name: string;
  department?: string;
  position?: string;
  manager_email?: string;
  business_justification: string;
  requested_roles?: string;
  status: string;
  created_at: string;
}

export default function AdminPasswordResets() {
  const { token } = useAuthStore();
  const [resetRequests, setResetRequests] = useState<PasswordResetRequest[]>([]);
  const [accountRequests, setAccountRequests] = useState<AccountCreationRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedTab, setSelectedTab] = useState<"resets" | "accounts">("resets");
  const [generatedToken, setGeneratedToken] = useState<string | null>(null);

  useEffect(() => {
    loadRequests();
  }, [selectedTab]);

  const loadRequests = async () => {
    setLoading(true);
    setError("");
    try {
      if (selectedTab === "resets") {
        const data = await invoke<PasswordResetRequest[]>(
          "admin_list_password_reset_requests",
          { adminToken: token, status: null }
        );
        setResetRequests(data);
      } else {
        const data = await invoke<AccountCreationRequest[]>(
          "admin_list_account_creation_requests",
          { adminToken: token, status: null }
        );
        setAccountRequests(data);
      }
    } catch (err: any) {
      setError(err?.toString() || "Failed to load requests");
    } finally {
      setLoading(false);
    }
  };

  const handleApproveReset = async (requestId: string) => {
    setLoading(true);
    setError("");
    setSuccess("");
    setGeneratedToken(null);

    try {
      const resetToken = await invoke<string>("admin_approve_password_reset", {
        adminToken: token,
        requestId,
      });

      setSuccess("Password reset approved! Token generated.");
      setGeneratedToken(resetToken);
      loadRequests();
    } catch (err: any) {
      setError(err?.toString() || "Failed to approve request");
    } finally {
      setLoading(false);
    }
  };

  const handleRejectReset = async (requestId: string) => {
    const reason = prompt("Enter rejection reason:");
    if (!reason) return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await invoke("admin_reject_password_reset", {
        adminToken: token,
        requestId,
        reason,
      });

      setSuccess("Password reset request rejected.");
      loadRequests();
    } catch (err: any) {
      setError(err?.toString() || "Failed to reject request");
    } finally {
      setLoading(false);
    }
  };

  const copyResetLink = (resetToken: string) => {
    const resetLink = `${window.location.origin}/reset-password?token=${resetToken}`;
    navigator.clipboard.writeText(resetLink);
    setSuccess("Reset link copied to clipboard!");
  };

  function getStatusBadge(status: string) {
    const styles = {
      pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      approved: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      rejected: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
      completed: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
    };

    return (
      <span
        className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
          styles[status as keyof typeof styles] || styles.pending
        }`}
      >
        {status === "pending" && <Clock size={12} className="mr-1" />}
        {status === "approved" && <Check size={12} className="mr-1" />}
        {status === "rejected" && <X size={12} className="mr-1" />}
        {status === "completed" && <Check size={12} className="mr-1" />}
        {status}
      </span>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Password Reset & Account Requests
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Manage user password reset and account creation requests
        </p>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded flex items-start gap-2">
          <AlertCircle size={20} className="flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded flex items-start gap-2">
          <Check size={20} className="flex-shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      {generatedToken && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 p-4 rounded">
          <p className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-2">
            Password Reset Link Generated
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 bg-white dark:bg-gray-800 px-3 py-2 rounded text-sm font-mono break-all">
              {window.location.origin}/reset-password?token={generatedToken}
            </code>
            <button
              onClick={() => copyResetLink(generatedToken)}
              className="flex items-center gap-2 px-3 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors"
            >
              <Copy size={16} />
              Copy
            </button>
          </div>
          <p className="text-xs text-blue-700 dark:text-blue-300 mt-2">
            Share this link with the user. It expires in 24 hours.
          </p>
        </div>
      )}

      <div className="flex gap-4 border-b border-gray-200 dark:border-gray-700">
        <button
          onClick={() => setSelectedTab("resets")}
          className={`px-4 py-2 font-medium transition-colors ${
            selectedTab === "resets"
              ? "text-primary-600 border-b-2 border-primary-600"
              : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
          }`}
        >
          Password Resets
        </button>
        <button
          onClick={() => setSelectedTab("accounts")}
          className={`px-4 py-2 font-medium transition-colors ${
            selectedTab === "accounts"
              ? "text-primary-600 border-b-2 border-primary-600"
              : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
          }`}
        >
          Account Requests
        </button>
      </div>

      {selectedTab === "resets" ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Reason
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Requested
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {resetRequests.map((request) => (
                <tr key={request.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <Mail className="text-gray-400 mr-2" size={16} />
                      <span className="text-sm text-gray-900 dark:text-white">
                        {request.email}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400 max-w-xs truncate">
                    {request.reason || "No reason provided"}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(request.status)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    {new Date(request.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    {request.status === "pending" && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleApproveReset(request.id)}
                          disabled={loading}
                          className="flex items-center gap-1 px-3 py-1 bg-green-500 hover:bg-green-600 text-white rounded transition-colors disabled:opacity-50"
                        >
                          <Check size={14} />
                          Approve
                        </button>
                        <button
                          onClick={() => handleRejectReset(request.id)}
                          disabled={loading}
                          className="flex items-center gap-1 px-3 py-1 bg-red-500 hover:bg-red-600 text-white rounded transition-colors disabled:opacity-50"
                        >
                          <X size={14} />
                          Reject
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {resetRequests.length === 0 && (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              No password reset requests
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Department
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Justification
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {accountRequests.map((request) => (
                <tr key={request.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {request.full_name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <Mail className="text-gray-400 mr-2" size={16} />
                      <span className="text-sm text-gray-900 dark:text-white">
                        {request.email}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    {request.department || "N/A"}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400 max-w-xs truncate">
                    {request.business_justification}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(request.status)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {accountRequests.length === 0 && (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              No account creation requests
            </div>
          )}
        </div>
      )}
    </div>
  );
}
