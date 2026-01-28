import { useEffect, useState } from "react";
import { Calendar, TrendingUp, Clock, AlertCircle } from "lucide-react";
import { useAuthStore } from "../../../stores/authStore";
import { invoke } from "../../../lib/tauriSafe";
import { toast } from "../../../lib/toast";
import { format, parseISO, differenceInDays } from "date-fns";

interface LeaveBalance {
  id: string;
  employee_id: string;
  leave_type_id: string;
  leave_type_name: string | null;
  leave_type_color: string | null;
  period_start_date: string;
  period_end_date: string;
  total_entitled_days: number;
  used_days: number;
  carried_over_days: number;
  pending_days: number;
  available_days: number;
  created_at: string;
  updated_at: string;
}

export default function LeaveBalanceDashboard() {
  const { token } = useAuthStore();
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);

  useEffect(() => {
    loadBalances();
  }, [selectedEmployeeId]);

  const loadBalances = async () => {
    if (!token) return;
    try {
      const command = selectedEmployeeId
        ? "get_employee_leave_balances"
        : "get_my_leave_balances";
      
      const params = selectedEmployeeId
        ? { employeeId: selectedEmployeeId, token }
        : { token };

      const data = await invoke(command, params);
      setBalances(data as LeaveBalance[]);
    } catch (error) {
      console.error("Failed to load leave balances:", error);
      toast.error("Failed to load leave balances");
    } finally {
      setLoading(false);
    }
  };

  const calculateUtilization = (balance: LeaveBalance) => {
    if (balance.total_entitled_days === 0) return 0;
    return (balance.used_days / balance.total_entitled_days) * 100;
  };

  const getDaysUntilExpiry = (endDate: string) => {
    try {
      const end = parseISO(endDate);
      const today = new Date();
      return differenceInDays(end, today);
    } catch {
      return 0;
    }
  };

  const getBalanceStatus = (balance: LeaveBalance) => {
    const utilization = calculateUtilization(balance);
    if (utilization >= 80) return { color: "text-red-600", label: "High Usage" };
    if (utilization >= 50) return { color: "text-yellow-600", label: "Moderate Usage" };
    return { color: "text-green-600", label: "Low Usage" };
  };

  if (loading) {
    return <div className="p-6 text-center">Loading leave balances...</div>;
  }

  const totalAvailable = balances.reduce((sum, b) => sum + b.available_days, 0);
  const totalUsed = balances.reduce((sum, b) => sum + b.used_days, 0);
  const totalPending = balances.reduce((sum, b) => sum + b.pending_days, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Leave Balance Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Track your available leave days and plan accordingly
        </p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-lg p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">Available Days</p>
              <p className="text-4xl font-bold mt-2">{totalAvailable.toFixed(1)}</p>
              <p className="text-blue-100 text-xs mt-1">Ready to use</p>
            </div>
            <Calendar size={48} className="text-blue-200 opacity-50" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-lg p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium">Used Days</p>
              <p className="text-4xl font-bold mt-2">{totalUsed.toFixed(1)}</p>
              <p className="text-green-100 text-xs mt-1">This period</p>
            </div>
            <TrendingUp size={48} className="text-green-200 opacity-50" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-lg shadow-lg p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-100 text-sm font-medium">Pending Days</p>
              <p className="text-4xl font-bold mt-2">{totalPending.toFixed(1)}</p>
              <p className="text-yellow-100 text-xs mt-1">Awaiting approval</p>
            </div>
            <Clock size={48} className="text-yellow-200 opacity-50" />
          </div>
        </div>
      </div>

      {/* Individual Balance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {balances.map((balance) => {
          const utilization = calculateUtilization(balance);
          const status = getBalanceStatus(balance);
          const daysUntilExpiry = getDaysUntilExpiry(balance.period_end_date);
          const isExpiringSoon = daysUntilExpiry <= 30 && balance.available_days > 0;

          return (
            <div
              key={balance.id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden"
            >
              {/* Header with color bar */}
              <div
                className="h-2"
                style={{ backgroundColor: balance.leave_type_color || "#3B82F6" }}
              />
              
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {balance.leave_type_name || "Unknown Type"}
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      Period: {format(parseISO(balance.period_start_date), "MMM dd, yyyy")} -{" "}
                      {format(parseISO(balance.period_end_date), "MMM dd, yyyy")}
                    </p>
                  </div>
                  <span className={`text-xs font-medium ${status.color}`}>
                    {status.label}
                  </span>
                </div>

                {/* Balance Visualization */}
                <div className="mb-4">
                  <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400 mb-2">
                    <span>Available: {balance.available_days.toFixed(1)}</span>
                    <span>{utilization.toFixed(0)}% Used</span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
                    <div className="flex h-full">
                      {/* Used Days */}
                      <div
                        className="bg-green-500"
                        style={{ width: `${(balance.used_days / balance.total_entitled_days) * 100}%` }}
                        title={`Used: ${balance.used_days.toFixed(1)} days`}
                      />
                      {/* Pending Days */}
                      <div
                        className="bg-yellow-500"
                        style={{ width: `${(balance.pending_days / balance.total_entitled_days) * 100}%` }}
                        title={`Pending: ${balance.pending_days.toFixed(1)} days`}
                      />
                      {/* Available Days */}
                      <div
                        className="bg-blue-500"
                        style={{ width: `${(balance.available_days / balance.total_entitled_days) * 100}%` }}
                        title={`Available: ${balance.available_days.toFixed(1)} days`}
                      />
                    </div>
                  </div>
                </div>

                {/* Detailed Stats */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="text-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {balance.total_entitled_days.toFixed(1)}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-gray-400">Total Entitled</p>
                  </div>
                  <div className="text-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {balance.carried_over_days.toFixed(1)}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-gray-400">Carried Over</p>
                  </div>
                </div>

                {/* Warnings/Alerts */}
                {isExpiringSoon && (
                  <div className="flex items-start p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                    <AlertCircle size={16} className="text-yellow-600 mr-2 mt-0.5 flex-shrink-0" />
                    <div className="text-sm text-yellow-800 dark:text-yellow-200">
                      <strong>Expiring Soon!</strong> You have {balance.available_days.toFixed(1)} days
                      that will expire in {daysUntilExpiry} days. Plan your leave soon!
                    </div>
                  </div>
                )}

                {balance.available_days <= 0 && balance.total_entitled_days > 0 && (
                  <div className="flex items-start p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                    <AlertCircle size={16} className="text-red-600 mr-2 mt-0.5 flex-shrink-0" />
                    <div className="text-sm text-red-800 dark:text-red-200">
                      <strong>No leave available</strong> for this type. Contact HR for adjustments.
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-6 py-3 bg-gray-50 dark:bg-gray-700/50 border-t border-gray-200 dark:border-gray-700">
                <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400">
                  <span>Updated: {format(parseISO(balance.updated_at), "MMM dd, yyyy")}</span>
                  <span>Expires in: {daysUntilExpiry} days</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {balances.length === 0 && (
        <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow">
          <Calendar size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            No Leave Balances Found
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            Leave balances will appear here once they are configured by HR.
          </p>
        </div>
      )}

      {/* Legend */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
        <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-3">
          Balance Legend
        </h4>
        <div className="flex flex-wrap gap-4 text-xs">
          <div className="flex items-center">
            <div className="w-4 h-4 bg-green-500 rounded mr-2"></div>
            <span className="text-gray-600 dark:text-gray-400">Used Days</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-4 bg-yellow-500 rounded mr-2"></div>
            <span className="text-gray-600 dark:text-gray-400">Pending Approval</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-4 bg-blue-500 rounded mr-2"></div>
            <span className="text-gray-600 dark:text-gray-400">Available to Use</span>
          </div>
        </div>
      </div>

      {/* Tips Section */}
      <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-6">
        <h4 className="text-lg font-medium text-blue-900 dark:text-blue-100 mb-3">
          Tips for Managing Your Leave
        </h4>
        <ul className="space-y-2 text-sm text-blue-800 dark:text-blue-200">
          <li className="flex items-start">
            <span className="mr-2">•</span>
            <span>Plan your annual leave early to ensure approval and avoid busy periods</span>
          </li>
          <li className="flex items-start">
            <span className="mr-2">•</span>
            <span>Use leave days before they expire - they won't roll over beyond the carryover limit</span>
          </li>
          <li className="flex items-start">
            <span className="mr-2">•</span>
            <span>Check with your manager before submitting long leave requests</span>
          </li>
          <li className="flex items-start">
            <span className="mr-2">•</span>
            <span>Keep your emergency leave for genuine emergencies only</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
