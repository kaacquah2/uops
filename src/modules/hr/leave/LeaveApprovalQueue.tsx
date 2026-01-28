import { useEffect, useState } from "react";
import { Check, X, Clock, User, Calendar, FileText, ChevronDown, ChevronUp } from "lucide-react";
import { useAuthStore } from "../../../stores/authStore";
import { invoke } from "../../../lib/tauriSafe";
import { toast } from "../../../lib/toast";
import { format, parseISO } from "date-fns";
import { usePermission } from "../../../hooks/usePermission";

interface LeaveRequest {
  id: string;
  employee_id: string;
  employee_name: string | null;
  leave_type_name: string | null;
  leave_type_color: string | null;
  start_date: string;
  end_date: string;
  days_count: number;
  reason: string | null;
  is_paid: boolean;
  status: string;
  current_approval_stage: string;
  document_required: boolean;
  documents_uploaded: boolean;
  created_at: string;
}

export default function LeaveApprovalQueue() {
  const { token, user } = useAuthStore();
  const { hasPermission } = usePermission();
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStage, setSelectedStage] = useState<string>("MANAGER");
  const [expandedRequest, setExpandedRequest] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectingId, setRejectingId] = useState<string | null>(null);

  // Determine which approval stages user can see
  const canApproveManager = hasPermission("hr:leave:approve");
  const canApproveHR = hasPermission("hr:leave:approve");
  const canApproveFinance = hasPermission("finance:*:approve");
  const canApproveOperations = hasPermission("operations:leave:approve");

  const availableStages = [
    ...(canApproveManager ? ["MANAGER"] : []),
    ...(canApproveHR ? ["HR"] : []),
    ...(canApproveFinance ? ["FINANCE"] : []),
    ...(canApproveOperations ? ["OPERATIONS"] : []),
  ];

  useEffect(() => {
    if (availableStages.length > 0) {
      setSelectedStage(availableStages[0]);
    }
  }, []);

  useEffect(() => {
    if (selectedStage) {
      loadPendingApprovals();
    }
  }, [selectedStage]);

  const loadPendingApprovals = async () => {
    if (!token || !selectedStage) return;
    setLoading(true);
    try {
      const data = await invoke("get_pending_approvals_by_stage", {
        stage: selectedStage,
        token,
      });
      setRequests(data as LeaveRequest[]);
    } catch (error) {
      console.error("Failed to load pending approvals:", error);
      toast.error("Failed to load pending approvals");
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (requestId: string, stage: string) => {
    if (!token) return;
    
    try {
      let command = "";
      switch (stage) {
        case "MANAGER":
          command = "approve_leave_by_manager";
          break;
        case "HR":
          command = "approve_leave_by_hr";
          break;
        case "FINANCE":
          command = "approve_leave_by_finance";
          break;
        case "OPERATIONS":
          command = "approve_by_operations";
          break;
        default:
          throw new Error("Unknown approval stage");
      }

      await toast.promise(
        invoke(command, { leaveId: requestId, token }),
        {
          pending: "Approving leave request...",
          success: "Leave request approved!",
          error: "Failed to approve request",
        }
      );

      loadPendingApprovals();
    } catch (error) {
      console.error("Failed to approve:", error);
    }
  };

  const handleReject = async () => {
    if (!token || !rejectingId || !rejectionReason.trim()) {
      toast.error("Please provide a rejection reason");
      return;
    }

    try {
      await toast.promise(
        invoke("reject_leave_request", {
          leaveId: rejectingId,
          reason: rejectionReason,
          token,
        }),
        {
          pending: "Rejecting leave request...",
          success: "Leave request rejected",
          error: "Failed to reject request",
        }
      );

      setShowRejectModal(false);
      setRejectingId(null);
      setRejectionReason("");
      loadPendingApprovals();
    } catch (error) {
      console.error("Failed to reject:", error);
    }
  };

  const openRejectModal = (requestId: string) => {
    setRejectingId(requestId);
    setShowRejectModal(true);
  };

  const getStageColor = (stage: string) => {
    switch (stage) {
      case "MANAGER": return "bg-blue-500";
      case "HR": return "bg-green-500";
      case "FINANCE": return "bg-yellow-500";
      case "OPERATIONS": return "bg-purple-500";
      default: return "bg-gray-500";
    }
  };

  const getStageIcon = (stage: string) => {
    switch (stage) {
      case "MANAGER": return <User size={16} />;
      case "HR": return <FileText size={16} />;
      case "FINANCE": return <Calendar size={16} />;
      case "OPERATIONS": return <Clock size={16} />;
      default: return <Clock size={16} />;
    }
  };

  if (availableStages.length === 0) {
    return (
      <div className="p-6">
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-6 text-center">
          <Clock size={48} className="mx-auto text-yellow-600 mb-4" />
          <h3 className="text-lg font-medium text-yellow-900 dark:text-yellow-100 mb-2">
            No Approval Permissions
          </h3>
          <p className="text-yellow-800 dark:text-yellow-200">
            You don't have permission to approve leave requests at any stage.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Leave Approval Queue
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Review and approve pending leave requests
        </p>
      </div>

      {/* Stage Selector */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
          Approval Stage
        </label>
        <div className="flex flex-wrap gap-2">
          {availableStages.map((stage) => (
            <button
              key={stage}
              onClick={() => setSelectedStage(stage)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                selectedStage === stage
                  ? `${getStageColor(stage)} text-white`
                  : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
            >
              <div className="flex items-center">
                {getStageIcon(stage)}
                <span className="ml-2">{stage}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Pending Approvals</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {requests.length}
              </p>
            </div>
            <Clock size={32} className="text-blue-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Days</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {requests.reduce((sum, r) => sum + r.days_count, 0).toFixed(1)}
              </p>
            </div>
            <Calendar size={32} className="text-green-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Requires Docs</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {requests.filter(r => r.document_required).length}
              </p>
            </div>
            <FileText size={32} className="text-yellow-500" />
          </div>
        </div>
      </div>

      {/* Requests List */}
      {loading ? (
        <div className="text-center py-12">
          <Clock size={48} className="mx-auto text-gray-400 mb-4 animate-spin" />
          <p className="text-gray-600 dark:text-gray-400">Loading pending approvals...</p>
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-12 text-center">
          <Check size={48} className="mx-auto text-green-500 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            All Caught Up!
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            No pending leave requests at the {selectedStage} stage.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((request) => (
            <div
              key={request.id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden border-l-4"
              style={{ borderLeftColor: request.leave_type_color || "#3B82F6" }}
            >
              <div className="p-6">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center mb-2">
                      <div
                        className="w-3 h-3 rounded-full mr-2"
                        style={{ backgroundColor: request.leave_type_color || "#3B82F6" }}
                      />
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {request.employee_name || "Unknown Employee"}
                      </h3>
                      <span className={`ml-3 px-2 py-1 text-xs rounded ${
                        request.is_paid
                          ? "bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200"
                          : "bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                      }`}>
                        {request.is_paid ? "Paid" : "Unpaid"}
                      </span>
                    </div>

                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                      {request.leave_type_name || "Unknown Type"}
                    </p>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-gray-500 dark:text-gray-400">Start Date</p>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {format(parseISO(request.start_date), "MMM dd, yyyy")}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-500 dark:text-gray-400">End Date</p>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {format(parseISO(request.end_date), "MMM dd, yyyy")}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-500 dark:text-gray-400">Duration</p>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {request.days_count.toFixed(1)} days
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-500 dark:text-gray-400">Requested</p>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {format(parseISO(request.created_at), "MMM dd")}
                        </p>
                      </div>
                    </div>

                    {request.document_required && (
                      <div className={`mt-3 p-2 rounded flex items-center text-sm ${
                        request.documents_uploaded
                          ? "bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-200"
                          : "bg-yellow-50 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-200"
                      }`}>
                        <FileText size={16} className="mr-2" />
                        {request.documents_uploaded
                          ? "Documents uploaded"
                          : "Documents required but not yet uploaded"}
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col space-y-2 ml-4">
                    <button
                      onClick={() => handleApprove(request.id, selectedStage)}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center"
                    >
                      <Check size={16} className="mr-2" />
                      Approve
                    </button>
                    <button
                      onClick={() => openRejectModal(request.id)}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center"
                    >
                      <X size={16} className="mr-2" />
                      Reject
                    </button>
                    <button
                      onClick={() => setExpandedRequest(expandedRequest === request.id ? null : request.id)}
                      className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 flex items-center"
                    >
                      {expandedRequest === request.id ? (
                        <>
                          <ChevronUp size={16} className="mr-2" />
                          Less
                        </>
                      ) : (
                        <>
                          <ChevronDown size={16} className="mr-2" />
                          Details
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Expanded Details */}
                {expandedRequest === request.id && request.reason && (
                  <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Reason:
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-700/50 p-3 rounded">
                      {request.reason}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Rejection Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Reject Leave Request
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Please provide a reason for rejection
              </p>
            </div>

            <div className="p-6">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Rejection Reason *
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                rows={4}
                placeholder="Explain why this leave request cannot be approved..."
                required
              />
            </div>

            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectingId(null);
                  setRejectionReason("");
                }}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={!rejectionReason.trim()}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
