import { DollarSign, Receipt, PieChart, FileText } from "lucide-react";
import { Link } from "react-router-dom";

export default function FinanceDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Finance Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Financial management and oversight
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <DollarSign className="text-green-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Total Budget
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            $2.4M
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <Receipt className="text-blue-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Pending Expenses
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            12
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <FileText className="text-orange-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Unpaid Invoices
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            8
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <PieChart className="text-purple-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Budget Used
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            67%
          </p>
        </div>
      </div>

      {/* Finance Modules */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Link
          to="/finance/expenses"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <Receipt className="text-blue-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Expense Reports
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Submit and manage employee expense reports
          </p>
        </Link>

        <Link
          to="/finance/budgets"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <PieChart className="text-green-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Budgets
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Manage department and project budgets
          </p>
        </Link>

        <Link
          to="/finance/invoices"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <FileText className="text-orange-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Invoices
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Track and manage vendor invoices
          </p>
        </Link>

        <Link
          to="/finance/reports"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <DollarSign className="text-purple-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Financial Reports
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Generate financial statements and analytics
          </p>
        </Link>

        <Link
          to="/finance/approvals"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <Receipt className="text-teal-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Approvals
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Review and approve pending expense reports
          </p>
        </Link>

        <Link
          to="/finance/analytics"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <PieChart className="text-red-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Analytics
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Financial analytics and insights
          </p>
        </Link>
      </div>
    </div>
  );
}
