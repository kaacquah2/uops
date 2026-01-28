import { Workflow, TrendingUp, Settings, FileText } from "lucide-react";
import { Link } from "react-router-dom";

export default function OperationsDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Operations Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Process management and operational efficiency
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <Workflow className="text-blue-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Active Processes
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            42
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <TrendingUp className="text-green-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Improvement Suggestions
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            18
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <Settings className="text-yellow-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Pending Approvals
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            7
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <FileText className="text-purple-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Implemented Changes
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            23
          </p>
        </div>
      </div>

      {/* Operations Modules */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Link
          to="/operations/processes"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <Workflow className="text-blue-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Process Management
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Document and manage business processes and workflows
          </p>
        </Link>

        <Link
          to="/operations/improvements"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <TrendingUp className="text-green-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Process Improvements
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Submit and review continuous improvement suggestions
          </p>
        </Link>

        <Link
          to="/operations/metrics"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <Settings className="text-purple-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Performance Metrics
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Track operational KPIs and performance indicators
          </p>
        </Link>

        <Link
          to="/operations/documentation"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <FileText className="text-orange-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Documentation
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Access standard operating procedures and guides
          </p>
        </Link>
      </div>

      {/* Recent Activity */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Recent Operations Activity
        </h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <TrendingUp className="text-green-500 mr-3" size={20} />
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  Customer Onboarding Process Improvement
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  New suggestion submitted for review
                </p>
              </div>
            </div>
            <span className="text-xs text-gray-500">1h ago</span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <Workflow className="text-blue-500 mr-3" size={20} />
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  Invoice Processing - v2.0 Activated
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Updated process now live in production
                </p>
              </div>
            </div>
            <span className="text-xs text-gray-500">4h ago</span>
          </div>
          <div className="flex items-center justify-between py-2">
            <div className="flex items-center">
              <Settings className="text-yellow-500 mr-3" size={20} />
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  Quarterly Process Audit Completed
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  95% compliance rate achieved
                </p>
              </div>
            </div>
            <span className="text-xs text-gray-500">2d ago</span>
          </div>
        </div>
      </div>
    </div>
  );
}
