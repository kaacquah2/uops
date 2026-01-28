import { useEffect, useState } from "react";
import { Calendar, AlertTriangle, CheckCircle, Upload, X } from "lucide-react";
import { useAuthStore } from "../../../stores/authStore";
import { invoke } from "../../../lib/tauriSafe";
import { toast } from "../../../lib/toast";
import { format, addDays, differenceInCalendarDays } from "date-fns";

interface LeaveType {
  id: string;
  name: string;
  code: string;
  is_paid: boolean;
  requires_documents: boolean;
  max_days_per_year: number | null;
  color: string;
}

interface LeaveBalance {
  id: string;
  leave_type_id: string;
  leave_type_name: string;
  available_days: number;
  pending_days: number;
  leave_type_color: string;
}

interface OverlapCheck {
  has_overlap: boolean;
  overlapping_requests: any[];
  message: string | null;
}

interface LeaveRequestFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function LeaveRequestForm({ onSuccess, onCancel }: LeaveRequestFormProps) {
  const { token } = useAuthStore();
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [formData, setFormData] = useState({
    leaveTypeId: "",
    startDate: "",
    endDate: "",
    reason: "",
  });
  const [calculatedDays, setCalculatedDays] = useState(0);
  const [selectedTypeDetails, setSelectedTypeDetails] = useState<LeaveType | null>(null);
  const [selectedBalance, setSelectedBalance] = useState<LeaveBalance | null>(null);
  const [overlapCheck, setOverlapCheck] = useState<OverlapCheck | null>(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (formData.leaveTypeId) {
      const type = leaveTypes.find(t => t.id === formData.leaveTypeId);
      setSelectedTypeDetails(type || null);
      
      const balance = balances.find(b => b.leave_type_id === formData.leaveTypeId);
      setSelectedBalance(balance || null);
    } else {
      setSelectedTypeDetails(null);
      setSelectedBalance(null);
    }
  }, [formData.leaveTypeId, leaveTypes, balances]);

  useEffect(() => {
    if (formData.startDate && formData.endDate) {
      calculateBusinessDays();
      checkOverlap();
    } else {
      setCalculatedDays(0);
      setOverlapCheck(null);
    }
  }, [formData.startDate, formData.endDate]);

  const loadData = async () => {
    if (!token) return;
    try {
      const [typesData, balancesData] = await Promise.all([
        invoke("get_leave_types", { token }),
        invoke("get_my_leave_balances", { token }),
      ]);
      setLeaveTypes(typesData as LeaveType[]);
      setBalances(balancesData as LeaveBalance[]);
    } catch (error) {
      console.error("Failed to load data:", error);
      toast.error("Failed to load leave types and balances");
    }
  };

  const calculateBusinessDays = () => {
    try {
      const start = new Date(formData.startDate);
      const end = new Date(formData.endDate);
      
      if (end < start) {
        setCalculatedDays(0);
        return;
      }

      let days = 0;
      let current = new Date(start);

      while (current <= end) {
        const dayOfWeek = current.getDay();
        // Skip weekends (0 = Sunday, 6 = Saturday)
        if (dayOfWeek !== 0 && dayOfWeek !== 6) {
          days++;
        }
        current = addDays(current, 1);
      }

      setCalculatedDays(days);
    } catch (error) {
      setCalculatedDays(0);
    }
  };

  const checkOverlap = async () => {
    if (!token || !formData.startDate || !formData.endDate) return;
    
    setChecking(true);
    try {
      const result = await invoke("check_leave_overlap", {
        employeeId: "", // Will use current user on backend
        startDate: formData.startDate,
        endDate: formData.endDate,
        excludeLeaveId: null,
        token,
      });
      setOverlapCheck(result as OverlapCheck);
    } catch (error) {
      console.error("Failed to check overlap:", error);
    } finally {
      setChecking(false);
    }
  };

  const validateRequest = (): string | null => {
    if (!formData.leaveTypeId) return "Please select a leave type";
    if (!formData.startDate) return "Please select start date";
    if (!formData.endDate) return "Please select end date";
    if (calculatedDays <= 0) return "End date must be after start date";
    
    // Check balance
    if (selectedBalance && selectedBalance.available_days < calculatedDays) {
      return `Insufficient leave balance. Available: ${selectedBalance.available_days.toFixed(1)} days, Requested: ${calculatedDays} days`;
    }

    // Check overlap
    if (overlapCheck?.has_overlap) {
      return "Your request overlaps with existing leave. Please choose different dates.";
    }

    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    const validationError = validateRequest();
    if (validationError) {
      toast.error(validationError);
      return;
    }

    setLoading(true);
    try {
      await toast.promise(
        invoke("create_leave_request_v2", {
          leaveTypeId: formData.leaveTypeId,
          startDate: formData.startDate,
          endDate: formData.endDate,
          reason: formData.reason || null,
          token,
        }),
        {
          pending: "Submitting leave request...",
          success: "Leave request submitted successfully!",
          error: "Failed to submit leave request",
        }
      );

      // Reset form
      setFormData({
        leaveTypeId: "",
        startDate: "",
        endDate: "",
        reason: "",
      });
      
      if (onSuccess) onSuccess();
    } catch (error: any) {
      console.error("Failed to create leave request:", error);
    } finally {
      setLoading(false);
    }
  };

  const getBalanceWarning = () => {
    if (!selectedBalance || calculatedDays === 0) return null;

    const remainingAfter = selectedBalance.available_days - calculatedDays;
    
    if (remainingAfter < 0) {
      return {
        type: "error",
        message: `Insufficient balance! You need ${Math.abs(remainingAfter).toFixed(1)} more days.`,
      };
    } else if (remainingAfter < 2) {
      return {
        type: "warning",
        message: `Low balance warning! Only ${remainingAfter.toFixed(1)} days will remain.`,
      };
    }

    return null;
  };

  const balanceWarning = getBalanceWarning();

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Request Leave
        </h2>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Submit a new leave request for approval
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Leave Type Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Leave Type *
          </label>
          <select
            value={formData.leaveTypeId}
            onChange={(e) => setFormData({ ...formData, leaveTypeId: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            required
          >
            <option value="">Select leave type...</option>
            {leaveTypes.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name} {type.is_paid ? "(Paid)" : "(Unpaid)"}
              </option>
            ))}
          </select>

          {/* Show balance for selected type */}
          {selectedBalance && (
            <div className="mt-2 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <div className="flex items-center justify-between text-sm">
                <span className="text-blue-900 dark:text-blue-100 font-medium">
                  Current Balance:
                </span>
                <span className="text-blue-600 dark:text-blue-400 font-bold">
                  {selectedBalance.available_days.toFixed(1)} days available
                </span>
              </div>
              {selectedBalance.pending_days > 0 && (
                <div className="mt-1 text-xs text-blue-700 dark:text-blue-300">
                  ({selectedBalance.pending_days.toFixed(1)} days pending approval)
                </div>
              )}
            </div>
          )}
        </div>

        {/* Date Range */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Start Date *
            </label>
            <input
              type="date"
              value={formData.startDate}
              onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
              min={format(new Date(), "yyyy-MM-dd")}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              End Date *
            </label>
            <input
              type="date"
              value={formData.endDate}
              onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
              min={formData.startDate || format(new Date(), "yyyy-MM-dd")}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              required
            />
          </div>
        </div>

        {/* Calculated Days Display */}
        {calculatedDays > 0 && (
          <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Calendar size={20} className="text-gray-600 dark:text-gray-400 mr-2" />
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  Total Business Days:
                </span>
              </div>
              <span className="text-2xl font-bold text-gray-900 dark:text-white">
                {calculatedDays}
              </span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Weekends excluded from calculation
            </p>
          </div>
        )}

        {/* Balance Warning */}
        {balanceWarning && (
          <div className={`p-4 rounded-lg border flex items-start ${
            balanceWarning.type === "error"
              ? "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800"
              : "bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800"
          }`}>
            <AlertTriangle
              size={20}
              className={`mr-3 mt-0.5 flex-shrink-0 ${
                balanceWarning.type === "error" ? "text-red-600" : "text-yellow-600"
              }`}
            />
            <span className={`text-sm ${
              balanceWarning.type === "error"
                ? "text-red-800 dark:text-red-200"
                : "text-yellow-800 dark:text-yellow-200"
            }`}>
              {balanceWarning.message}
            </span>
          </div>
        )}

        {/* Overlap Check */}
        {checking && (
          <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
            <span className="text-sm text-blue-800 dark:text-blue-200">
              Checking for overlapping leave requests...
            </span>
          </div>
        )}

        {overlapCheck && overlapCheck.has_overlap && (
          <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
            <div className="flex items-start">
              <X size={20} className="text-red-600 mr-3 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-red-800 dark:text-red-200">
                <strong>Overlap Detected!</strong> {overlapCheck.message}
              </div>
            </div>
          </div>
        )}

        {overlapCheck && !overlapCheck.has_overlap && calculatedDays > 0 && (
          <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
            <div className="flex items-center">
              <CheckCircle size={20} className="text-green-600 mr-3" />
              <span className="text-sm text-green-800 dark:text-green-200">
                No overlapping leave found. You're good to proceed!
              </span>
            </div>
          </div>
        )}

        {/* Reason */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Reason {selectedTypeDetails?.requires_documents && "(Required)"}
          </label>
          <textarea
            value={formData.reason}
            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            rows={3}
            placeholder="Please provide a reason for your leave request..."
            required={selectedTypeDetails?.requires_documents}
          />
        </div>

        {/* Document Upload Reminder */}
        {selectedTypeDetails?.requires_documents && (
          <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
            <div className="flex items-start">
              <Upload size={20} className="text-yellow-600 mr-3 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-yellow-800 dark:text-yellow-200">
                <strong>Documents Required:</strong> This leave type requires supporting
                documentation. Please prepare your documents for upload after submission.
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-6 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={loading || (overlapCheck?.has_overlap ?? false) || (balanceWarning?.type === "error")}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
          >
            {loading ? (
              "Submitting..."
            ) : (
              <>
                <Calendar size={16} className="mr-2" />
                Submit Request
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
