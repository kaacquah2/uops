import { useEffect, useState } from "react";
import { Plus, PieChart } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { invoke } from "../../lib/tauriSafe";
import { toast } from "../../lib/toast";
import { ProtectedButton } from "../../components/auth/ProtectedRoute";

interface Budget {
  id: string;
  department_id: string | null;
  department_name: string | null;
  category: string;
  fiscal_year: string;
  allocated_amount: number;
  spent_amount: number;
  currency: string;
  notes: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export default function Budgets() {
  const { token } = useAuthStore();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newBudget, setNewBudget] = useState({
    departmentId: "",
    category: "",
    fiscalYear: new Date().getFullYear().toString(),
    allocatedAmount: 0,
    currency: "USD",
    notes: "",
  });

  useEffect(() => {
    loadBudgets();
  }, []);

  const loadBudgets = async () => {
    if (!token) return;
    try {
      const data = await invoke("get_budgets", { token });
      setBudgets(data as Budget[]);
    } catch (error) {
      console.error("Failed to load budgets:", error);
      toast.error("Failed to load budgets");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      await toast.promise(
        invoke("create_budget", {
          departmentId: newBudget.departmentId || null,
          category: newBudget.category,
          fiscalYear: newBudget.fiscalYear,
          allocatedAmount: newBudget.allocatedAmount,
          currency: newBudget.currency,
          notes: newBudget.notes || null,
          token,
        }),
        {
          pending: "Creating budget...",
          success: "Budget created successfully!",
          error: "Failed to create budget",
        }
      );
      setShowModal(false);
      setNewBudget({
        departmentId: "",
        category: "",
        fiscalYear: new Date().getFullYear().toString(),
        allocatedAmount: 0,
        currency: "USD",
        notes: "",
      });
      loadBudgets();
    } catch (error) {
      console.error("Failed to create budget:", error);
    }
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency,
    }).format(amount);
  };

  const calculatePercentage = (spent: number, allocated: number) => {
    if (allocated === 0) return 0;
    return Math.round((spent / allocated) * 100);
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
            Budgets
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage department and project budgets
          </p>
        </div>
        <ProtectedButton
          permission="finance:budgets:write"
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
        >
          <Plus size={20} />
          New Budget
        </ProtectedButton>
      </div>

      {/* Budgets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {budgets.map((budget) => {
          const percentage = calculatePercentage(
            budget.spent_amount,
            budget.allocated_amount
          );
          const isOverBudget = percentage > 100;
          const isNearLimit = percentage > 80 && percentage <= 100;

          return (
            <div
              key={budget.id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow p-6"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {budget.category}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {budget.department_name || "Company-wide"} • FY{" "}
                    {budget.fiscal_year}
                  </p>
                </div>
                <PieChart className="text-primary-500" size={24} />
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">
                    Allocated:
                  </span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {formatCurrency(budget.allocated_amount, budget.currency)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">
                    Spent:
                  </span>
                  <span
                    className={`font-medium ${
                      isOverBudget
                        ? "text-red-600 dark:text-red-400"
                        : "text-gray-900 dark:text-white"
                    }`}
                  >
                    {formatCurrency(budget.spent_amount, budget.currency)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">
                    Remaining:
                  </span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    {formatCurrency(
                      budget.allocated_amount - budget.spent_amount,
                      budget.currency
                    )}
                  </span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-500">Usage</span>
                  <span
                    className={`font-medium ${
                      isOverBudget
                        ? "text-red-600"
                        : isNearLimit
                        ? "text-yellow-600"
                        : "text-green-600"
                    }`}
                  >
                    {percentage}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all ${
                      isOverBudget
                        ? "bg-red-500"
                        : isNearLimit
                        ? "bg-yellow-500"
                        : "bg-green-500"
                    }`}
                    style={{ width: `${Math.min(percentage, 100)}%` }}
                  ></div>
                </div>
              </div>

              {budget.notes && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-3">
                  {budget.notes}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Create Budget Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Create Budget
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Category
                </label>
                <input
                  type="text"
                  value={newBudget.category}
                  onChange={(e) =>
                    setNewBudget({ ...newBudget, category: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="Marketing Q1"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Fiscal Year
                  </label>
                  <input
                    type="text"
                    value={newBudget.fiscalYear}
                    onChange={(e) =>
                      setNewBudget({ ...newBudget, fiscalYear: e.target.value })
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
                    value={newBudget.currency}
                    onChange={(e) =>
                      setNewBudget({ ...newBudget, currency: e.target.value })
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
                  Allocated Amount
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={newBudget.allocatedAmount}
                  onChange={(e) =>
                    setNewBudget({
                      ...newBudget,
                      allocatedAmount: parseFloat(e.target.value),
                    })
                  }
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Notes (Optional)
                </label>
                <textarea
                  value={newBudget.notes}
                  onChange={(e) =>
                    setNewBudget({ ...newBudget, notes: e.target.value })
                  }
                  rows={2}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="Budget notes..."
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
                >
                  Create Budget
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
