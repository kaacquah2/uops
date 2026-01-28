import { useEffect, useState } from "react";
import { Plus, Receipt, Check, X, Send } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { invoke } from "../../lib/tauriSafe";
import { toast } from "../../lib/toast";
import { usePermission } from "../../hooks/usePermission";
import { ProtectedButton } from "../../components/auth/ProtectedRoute";

interface ExpenseReport {
  id: string;
  employee_id: string;
  employee_email: string | null;
  title: string;
  total_amount: number;
  currency: string;
  category: string;
  description: string | null;
  receipt_urls: string | null;
  status: string;
  submitted_at: string | null;
  approved_by: string | null;
  approved_at: string | null;
  paid_at: string | null;
  created_at: string;
}

export default function ExpenseReports() {
  const { token, user } = useAuthStore();
  const { hasPermission } = usePermission();
  const [reports, setReports] = useState<ExpenseReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newReport, setNewReport] = useState({
    title: "",
    totalAmount: 0,
    currency: "USD",
    category: "travel",
    description: "",
    receiptUrls: "",
  });

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    if (!token) return;
    try {
      const data = await invoke("get_expense_reports", { token });
      setReports(data as ExpenseReport[]);
    } catch (error) {
      console.error("Failed to load expense reports:", error);
      toast.error("Failed to load expense reports");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      await toast.promise(
        invoke("create_expense_report", {
          title: newReport.title,
          totalAmount: newReport.totalAmount,
          currency: newReport.currency,
          category: newReport.category,
          description: newReport.description || null,
          receiptUrls: newReport.receiptUrls || null,
          token,
        }),
        {
          pending: "Creating expense report...",
          success: "Expense report created successfully!",
          error: "Failed to create expense report",
        }
      );
      setShowModal(false);
      setNewReport({
        title: "",
        totalAmount: 0,
        currency: "USD",
        category: "travel",
        description: "",
        receiptUrls: "",
      });
      loadReports();
    } catch (error) {
      console.error("Failed to create expense report:", error);
    }
  };

  const handleSubmit = async (reportId: string) => {
    if (!token) return;
    try {
      await toast.promise(
        invoke("submit_expense_report", { expenseId: reportId, token }),
        {
          pending: "Submitting report...",
          success: "Expense report submitted for approval!",
          error: "Failed to submit report",
        }
      );
      loadReports();
    } catch (error) {
      console.error("Failed to submit:", error);
    }
  };

  const handleApprove = async (reportId: string) => {
    if (!token) return;
    try {
      await toast.promise(
        invoke("approve_expense", { expenseId: reportId, token }),
        {
          pending: "Approving expense...",
          success: "Expense report approved!",
          error: "Failed to approve expense",
        }
      );
      loadReports();
    } catch (error) {
      console.error("Failed to approve:", error);
    }
  };

  const handleReject = async (reportId: string) => {
    if (!token) return;
    if (!confirm("Are you sure you want to reject this expense report?")) return;

    try {
      await toast.promise(
        invoke("reject_expense", { expenseId: reportId, token }),
        {
          pending: "Rejecting expense...",
          success: "Expense report rejected",
          error: "Failed to reject expense",
        }
      );
      loadReports();
    } catch (error) {
      console.error("Failed to reject:", error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
        return "text-green-600 bg-green-100 dark:bg-green-900/20 dark:text-green-400";
      case "rejected":
        return "text-red-600 bg-red-100 dark:bg-red-900/20 dark:text-red-400";
      case "submitted":
        return "text-blue-600 bg-blue-100 dark:bg-blue-900/20 dark:text-blue-400";
      case "paid":
        return "text-purple-600 bg-purple-100 dark:bg-purple-900/20 dark:text-purple-400";
      default:
        return "text-gray-600 bg-gray-100 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Expense Reports
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Submit and track expense reimbursements
          </p>
        </div>
        <ProtectedButton
          permission="finance:expenses:write"
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
        >
          <Plus size={20} />
          New Expense Report
        </ProtectedButton>
      </div>

      {/* Expense Reports List */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Title
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Employee
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {reports.map((report) => (
                <tr key={report.id}>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Receipt size={16} className="text-gray-400" />
                      <span className="text-gray-900 dark:text-white font-medium">
                        {report.title}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                    {report.employee_email || "Unknown"}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                    <span className="capitalize">{report.category}</span>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white">
                    {formatCurrency(report.total_amount, report.currency)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 py-1 text-xs font-medium rounded-full capitalize ${getStatusColor(
                        report.status
                      )}`}
                    >
                      {report.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className="flex gap-2">
                      {report.status === "draft" &&
                        report.employee_id === user?.id && (
                          <button
                            onClick={() => handleSubmit(report.id)}
                            className="p-1 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                            title="Submit for Approval"
                          >
                            <Send size={18} />
                          </button>
                        )}
                      {hasPermission("finance:expenses:approve") &&
                        report.status === "submitted" && (
                          <>
                            <button
                              onClick={() => handleApprove(report.id)}
                              className="p-1 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded"
                              title="Approve"
                            >
                              <Check size={18} />
                            </button>
                            <button
                              onClick={() => handleReject(report.id)}
                              className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                              title="Reject"
                            >
                              <X size={18} />
                            </button>
                          </>
                        )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Report Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              New Expense Report
            </h2>
            <form onSubmit={handleSubmitNew} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Title
                </label>
                <input
                  type="text"
                  value={newReport.title}
                  onChange={(e) =>
                    setNewReport({ ...newReport, title: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="Business trip to NYC"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Amount
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={newReport.totalAmount}
                    onChange={(e) =>
                      setNewReport({
                        ...newReport,
                        totalAmount: parseFloat(e.target.value),
                      })
                    }
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Currency
                  </label>
                  <select
                    value={newReport.currency}
                    onChange={(e) =>
                      setNewReport({ ...newReport, currency: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Category
                </label>
                <select
                  value={newReport.category}
                  onChange={(e) =>
                    setNewReport({ ...newReport, category: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  required
                >
                  <option value="travel">Travel</option>
                  <option value="meals">Meals & Entertainment</option>
                  <option value="supplies">Office Supplies</option>
                  <option value="equipment">Equipment</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Description
                </label>
                <textarea
                  value={newReport.description}
                  onChange={(e) =>
                    setNewReport({ ...newReport, description: e.target.value })
                  }
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="Details about the expense..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Receipt URLs (Optional)
                </label>
                <input
                  type="text"
                  value={newReport.receiptUrls}
                  onChange={(e) =>
                    setNewReport({ ...newReport, receiptUrls: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="https://receipts.com/image.jpg"
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
                >
                  Create Draft
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
