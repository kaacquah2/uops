import { FileText, Scale, Gavel, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";

export default function LegalDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Legal Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Legal affairs, contracts, and compliance management
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <FileText className="text-blue-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Active Contracts
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            24
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <Gavel className="text-red-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Open Cases
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            7
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <AlertCircle className="text-yellow-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Pending Reviews
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            5
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <Scale className="text-green-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Contracts Expiring Soon
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            3
          </p>
        </div>
      </div>

      {/* Legal Modules */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Link
          to="/legal/contracts"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <FileText className="text-blue-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Contract Management
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Create, review, and manage all contracts and agreements
          </p>
        </Link>

        <Link
          to="/legal/cases"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <Gavel className="text-red-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Legal Cases
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Track litigation, disputes, and legal proceedings
          </p>
        </Link>

        <Link
          to="/legal/compliance"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <Scale className="text-green-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Compliance
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Monitor regulatory compliance and risk management
          </p>
        </Link>

        <Link
          to="/legal/templates"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <FileText className="text-purple-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Document Templates
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Access and manage legal document templates
          </p>
        </Link>
      </div>

      {/* Recent Activity */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Recent Legal Activity
        </h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <FileText className="text-blue-500 mr-3" size={20} />
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  Vendor Agreement - Acme Corp
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Contract created, pending review
                </p>
              </div>
            </div>
            <span className="text-xs text-gray-500">2h ago</span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <Gavel className="text-red-500 mr-3" size={20} />
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  Employment Dispute - Case #2024-03
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Case opened, assigned to legal team
                </p>
              </div>
            </div>
            <span className="text-xs text-gray-500">5h ago</span>
          </div>
          <div className="flex items-center justify-between py-2">
            <div className="flex items-center">
              <Scale className="text-green-500 mr-3" size={20} />
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  Compliance Review Completed
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Q4 2025 compliance check passed
                </p>
              </div>
            </div>
            <span className="text-xs text-gray-500">1d ago</span>
          </div>
        </div>
      </div>
    </div>
  );
}
