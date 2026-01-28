import { useEffect, useState } from "react";
import { DollarSign, Check, Calendar, Download, Filter } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { invoke } from "../../lib/tauriSafe";
import { toast } from "../../lib/toast";
import { format, parseISO } from "date-fns";

interface PayrollAdjustment {
  id: string;
  leave_request_id: string;
  employee_id: string;
  employee_name: string | null;
  adjustment_type: string;
  days_unpaid: number;
  amount_deducted: number;
  currency: string;
  pay_period: string;
  processed: boolean;
  processed_at: string | null;
  processed_by: string | null;
  notes: string | null;
  created_at: string;
}

export default function PayrollAdjustmentsView() {
  const { token } = useAuthStore();
  const [adjustments, setAdjustments] = useState<PayrollAdjustment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState<string | null>(null);
  const [showProcessModal, setShowProcessModal] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [processingNotes, setProcessingNotes] = useState("");

  useEffect(() => {
    loadAdjustments();
  }, [selectedPeriod]);

  const loadAdjustments = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await invoke("get_pending_payroll_adjustments", {
        payPeriod: selectedPeriod,
        token,
      });
      setAdjustments(data as PayrollAdjustment[]);
    } catch (error) {
      console.error("Failed to load payroll adjustments:", error);
      toast.error("Failed to load payroll adjustments");
    } finally {
      setLoading(false);
    }
  };

  const handleProcess = async () => {
    if (!token || !processingId) return;

    try {
      await toast.promise(
        invoke("mark_payroll_processed", {
          adjustmentId: processingId,
          notes: processingNotes || null,
          token,
        }),
        {
          pending: "Processing adjustment...",
          success: "Payroll adjustment processed!",
          error: "Failed to process adjustment",
        }
      );

      setShowProcessModal(false);
      setProcessingId(null);
      setProcessingNotes("");
      loadAdjustments();
    } catch (error) {
      console.error("Failed to process adjustment:", error);
    }
  };

  const openProcessModal = (adjustmentId: string) => {
    setProcessingId(adjustmentId);
    setShowProcessModal(true);
  };

  const exportToCSV = () => {
    const headers = ["Employee", "Type", "Days Unpaid", "Amount", "Currency", "Pay Period", "Processed"];
    const rows = adjustments.map((adj) => [
      adj.employee_name || "Unknown",
      adj.adjustment_type,
      adj.days_unpaid.toFixed(1),
      adj.amount_deducted.toFixed(2),
      adj.currency,
      adj.pay_period,
      adj.processed ? "Yes" : "No",
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `payroll_adjustments_${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    toast.success("Report exported successfully!");
  };

  // Get unique pay periods
  const payPeriods = Array.from(new Set(adjustments.map((a) => a.pay_period))).sort().reverse();

  // Calculate totals
  const totalDeductions = adjustments
    .filter((a) => !a.processed)
    .reduce((sum, a) => sum + a.amount_deducted, 0);
  const totalDaysUnpaid = adjustments
    .filter((a) => !a.processed)
    .reduce((sum, a) => sum + a.days_unpaid, 0);
  const pendingCount = adjustments.filter((a) => !a.processed).length;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Payroll Adjustments
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Process leave-related payroll deductions
          </p>
        </div>
        <button
          onClick={exportToCSV}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
        >
          <Download size={16} className="mr-2" />
          Export CSV
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-lg shadow-lg p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-100 text-sm font-medium">Pending Adjustments</p>
              <p className="text-4xl font-bold mt-2">{pendingCount}</p>
            </div>
            <DollarSign size={48} className="text-red-200 opacity-50" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-lg shadow-lg p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-100 text-sm font-medium">Total Deductions</p>
              <p className="text-4xl font-bold mt-2">${totalDeductions.toFixed(2)}</p>
              <p className="text-yellow-100 text-xs mt-1">Pending processing</p>
            </div>
            <DollarSign size={48} className="text-yellow-200 opacity-50" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-lg p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm font-medium">Unpaid Days</p>
              <p className="text-4xl font-bold mt-2">{totalDaysUnpaid.toFixed(1)}</p>
              <p className="text-purple-100 text-xs mt-1">Across all adjustments</p>
            </div>
            <Calendar size={48} className="text-purple-200 opacity-50" />
          </div>
        </div>
      </div>

      {/* Period Filter */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          <Filter size={16} className="inline mr-2" />
          Filter by Pay Period
        </label>
        <select
          value={selectedPeriod || ""}
          onChange={(e) => setSelectedPeriod(e.target.value || null)}
          className="w-full md:w-64 px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
        >
          <option value="">All Periods</option>
          {payPeriods.map((period) => (
            <option key={period} value={period}>
              {period}
            </option>
          ))}
        </select>
      </div>

      {/* Adjustments Table */}
      {loading ? (
        <div className="text-center py-12">
          <DollarSign size={48} className="mx-auto text-gray-400 mb-4 animate-spin" />
          <p className="text-gray-600 dark:text-gray-400">Loading adjustments...</p>
        </div>
      ) : adjustments.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-12 text-center">
          <Check size={48} className="mx-auto text-green-500 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            No Pending Adjustments
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            All payroll adjustments have been processed.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left font-medium text-gray-900 dark:text-white">
                    Employee
                  </th>
                  <th className="px-6 py-3 text-left font-medium text-gray-900 dark:text-white">
                    Type
                  </th>
                  <th className="px-6 py-3 text-right font-medium text-gray-900 dark:text-white">
                    Days Unpaid
                  </th>
                  <th className="px-6 py-3 text-right font-medium text-gray-900 dark:text-white">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-center font-medium text-gray-900 dark:text-white">
                    Pay Period
                  </th>
                  <th className="px-6 py-3 text-center font-medium text-gray-900 dark:text-white">
                    Status
                  </th>
                  <th className="px-6 py-3 text-center font-medium text-gray-900 dark:text-white">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {adjustments.map((adjustment) => (
                  <tr
                    key={adjustment.id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-700/50"
                  >
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {adjustment.employee_name || "Unknown Employee"}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {format(parseISO(adjustment.created_at), "MMM dd, yyyy")}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-1 text-xs rounded ${
                          adjustment.adjustment_type === "UNPAID_DEDUCTION"
                            ? "bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200"
                            : "bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200"
                        }`}
                      >
                        {adjustment.adjustment_type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right font-medium text-gray-900 dark:text-white">
                      {adjustment.days_unpaid.toFixed(1)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="font-bold text-red-600">
                        -{adjustment.currency} {adjustment.amount_deducted.toFixed(2)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center text-gray-900 dark:text-white">
                      {adjustment.pay_period}
                    </td>
                    <td className="px-6 py-4 text-center">
                      {adjustment.processed ? (
                        <span className="px-2 py-1 text-xs bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded">
                          Processed
                        </span>
                      ) : (
                        <span className="px-2 py-1 text-xs bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200 rounded">
                          Pending
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      {!adjustment.processed && (
                        <button
                          onClick={() => openProcessModal(adjustment.id)}
                          className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 flex items-center mx-auto"
                        >
                          <Check size={14} className="mr-1" />
                          Process
                        </button>
                      )}
                      {adjustment.processed && adjustment.processed_at && (
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {format(parseISO(adjustment.processed_at), "MMM dd, yyyy")}
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Process Modal */}
      {showProcessModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Process Payroll Adjustment
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Confirm that this adjustment has been included in payroll
              </p>
            </div>

            <div className="p-6">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Processing Notes (Optional)
              </label>
              <textarea
                value={processingNotes}
                onChange={(e) => setProcessingNotes(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                rows={3}
                placeholder="Add any notes about this processing..."
              />
            </div>

            <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowProcessModal(false);
                  setProcessingId(null);
                  setProcessingNotes("");
                }}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleProcess}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
              >
                <Check size={16} className="mr-2" />
                Mark as Processed
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
