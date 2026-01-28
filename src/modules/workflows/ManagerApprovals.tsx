import { useState, useEffect } from "react";
import { invoke } from "../../lib/tauriSafe";
import { useAuthStore } from "../../stores/authStore";
import { UserCheck, Check, X, Clock, AlertCircle, Mail } from "lucide-react";

interface ManagerApproval {
  id: string;
  request_id: string;
  request_type: string;
  requester_id: string;
  requester_email: string;
  manager_id: string;
  status: string;
  comments?: string;
  approved_at?: string;
  created_at: string;
}

export default function ManagerApprovals() {
  const { token } = useAuthStore();
  const [approvals, setApprovals] = useState<ManagerApproval[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    loadApprovals();
  }, []);

  const loadApprovals = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await invoke<ManagerApproval[]>(
        "get_my_manager_approvals",
        { token }
      );
      setApprovals(data);
    } catch (err: any) {
      setError(err?.toString() || "Failed to load approvals");
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (approvalId: string) => {
    const comments = prompt("Add optional comments:");

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await invoke("manager_approve_request", {
        token,
        approvalId,
        comments: comments || null,
      });

      setSuccess("Request approved successfully!");
      loadApprovals();
    } catch (err: any) {
      setError(err?.toString() || "Failed to approve request");
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async (approvalId: string) => {
    const comments = prompt("Enter rejection reason:");
    if (!comments) return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await invoke("manager_reject_request", {
        token,
        approvalId,
        comments,
      });

      setSuccess("Request rejected");
      loadApprovals();
    } catch (err: any) {
      setError(err?.toString() || "Failed to reject request");
    } finally {
      setLoading(false);
    }
  };

  const getRequestTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      password_reset: "Password Reset",
      account_creation: "Account Creation",
      leave_request: "Leave Request",
      expense: "Expense Report",
    };
    return labels[type] || type;
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <UserCheck size={28} />
          Manager Approvals
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Review and approve requests from your team members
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

      {loading && approvals.length === 0 ? (
        <div className="text-center py-12">
          <Clock className="animate-spin mx-auto text-gray-400" size={48} />
          <p className="text-gray-500 dark:text-gray-400 mt-4">
            Loading pending approvals...
          </p>
        </div>
      ) : approvals.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-12 text-center">
          <UserCheck className="mx-auto text-gray-400 mb-4" size={48} />
          <p className="text-gray-500 dark:text-gray-400 text-lg">
            No pending approvals
          </p>
          <p className="text-gray-400 dark:text-gray-500 text-sm mt-2">
            You don't have any requests requiring your approval
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Request Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Requester
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Submitted
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {approvals.map((approval) => (
                <tr key={approval.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      {getRequestTypeLabel(approval.request_type)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <Mail className="text-gray-400 mr-2" size={16} />
                      <span className="text-sm text-gray-900 dark:text-white">
                        {approval.requester_email}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    {new Date(approval.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleApprove(approval.id)}
                        disabled={loading}
                        className="flex items-center gap-1 px-3 py-1 bg-green-500 hover:bg-green-600 text-white rounded transition-colors disabled:opacity-50"
                      >
                        <Check size={14} />
                        Approve
                      </button>
                      <button
                        onClick={() => handleReject(approval.id)}
                        disabled={loading}
                        className="flex items-center gap-1 px-3 py-1 bg-red-500 hover:bg-red-600 text-white rounded transition-colors disabled:opacity-50"
                      >
                        <X size={14} />
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 p-4 rounded">
        <h3 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
          Manager Approval Workflow
        </h3>
        <p className="text-sm text-blue-700 dark:text-blue-300">
          As a manager, you are responsible for reviewing requests from team
          members reporting to you. Once you approve, the request moves to the
          next approval stage (typically admin or department head).
        </p>
      </div>
    </div>
  );
}
