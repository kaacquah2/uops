import { useState, useEffect } from "react";
import { invoke } from "../../lib/tauriSafe";
import { useAuthStore } from "../../stores/authStore";
import {
  Clock,
  Check,
  X,
  AlertCircle,
  History,
  Mail,
  FileText,
} from "lucide-react";

interface MyRequest {
  id: string;
  request_type: string;
  email: string;
  status: string;
  reason?: string;
  created_at: string;
  approved_at?: string;
  completed_at?: string;
  cancelled_at?: string;
  can_cancel: boolean;
}

export default function MyRequestsPage() {
  const { token } = useAuthStore();
  const [requests, setRequests] = useState<MyRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await invoke<MyRequest[]>("get_my_requests", { token });
      setRequests(data);
    } catch (err: any) {
      setError(err?.toString() || "Failed to load requests");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRequest = async (
    requestId: string,
    requestType: string
  ) => {
    const reason = prompt("Enter cancellation reason:");
    if (!reason) return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await invoke("cancel_request", {
        token,
        requestId,
        requestType,
        cancellationReason: reason,
      });

      setSuccess("Request cancelled successfully");
      loadRequests();
    } catch (err: any) {
      setError(err?.toString() || "Failed to cancel request");
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      approved: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      rejected: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
      completed: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      cancelled: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
    };

    const icons = {
      pending: <Clock size={12} />,
      approved: <Check size={12} />,
      rejected: <X size={12} />,
      completed: <Check size={12} />,
      cancelled: <X size={12} />,
    };

    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${
          styles[status as keyof typeof styles] || styles.pending
        }`}
      >
        {icons[status as keyof typeof icons]}
        {status}
      </span>
    );
  };

  const getRequestTypeLabel = (type: string) => {
    return type === "password_reset" ? "Password Reset" : "Account Creation";
  };

  const getRequestTypeIcon = (type: string) => {
    return type === "password_reset" ? (
      <AlertCircle size={16} className="text-orange-500" />
    ) : (
      <Mail size={16} className="text-blue-500" />
    );
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <History size={28} />
          My Requests
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Track status of your password reset and account requests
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

      {loading && requests.length === 0 ? (
        <div className="text-center py-12">
          <Clock className="animate-spin mx-auto text-gray-400" size={48} />
          <p className="text-gray-500 dark:text-gray-400 mt-4">
            Loading your requests...
          </p>
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-12 text-center">
          <FileText className="mx-auto text-gray-400 mb-4" size={48} />
          <p className="text-gray-500 dark:text-gray-400 text-lg">
            No requests found
          </p>
          <p className="text-gray-400 dark:text-gray-500 text-sm mt-2">
            You haven't submitted any requests yet
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Type
                  </th>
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
                    Submitted
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {requests.map((request) => (
                  <tr key={request.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {getRequestTypeIcon(request.request_type)}
                        <span className="text-sm text-gray-900 dark:text-white">
                          {getRequestTypeLabel(request.request_type)}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-900 dark:text-white">
                        {request.email}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400 max-w-xs truncate">
                      {request.reason || "N/A"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(request.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {new Date(request.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {request.can_cancel && (
                        <button
                          onClick={() =>
                            handleCancelRequest(
                              request.id,
                              request.request_type
                            )
                          }
                          disabled={loading}
                          className="flex items-center gap-1 px-3 py-1 bg-red-500 hover:bg-red-600 text-white rounded transition-colors disabled:opacity-50"
                        >
                          <X size={14} />
                          Cancel
                        </button>
                      )}
                      {!request.can_cancel && request.status === "approved" && (
                        <span className="text-xs text-green-600 dark:text-green-400">
                          Check your email
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 p-4 rounded">
        <h3 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
          Request Status Guide
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-blue-700 dark:text-blue-300">
          <div>
            <strong>Pending:</strong> Awaiting admin review
          </div>
          <div>
            <strong>Approved:</strong> Admin approved, check email for link
          </div>
          <div>
            <strong>Rejected:</strong> Request was denied
          </div>
          <div>
            <strong>Completed:</strong> Action completed successfully
          </div>
          <div>
            <strong>Cancelled:</strong> You cancelled this request
          </div>
        </div>
      </div>
    </div>
  );
}
