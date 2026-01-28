import { Wrench, Server, AlertCircle, CheckCircle2 } from "lucide-react";
import { Link } from "react-router-dom";

export default function ITDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          IT Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          IT infrastructure and support management
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <AlertCircle className="text-red-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Open Tickets
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            23
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <Wrench className="text-yellow-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            In Progress
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            12
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <CheckCircle2 className="text-green-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Resolved Today
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            8
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <Server className="text-blue-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            IT Assets
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            347
          </p>
        </div>
      </div>

      {/* IT Modules */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Link
          to="/it/tickets"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <Wrench className="text-blue-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            IT Tickets
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Manage help desk tickets and support requests
          </p>
        </Link>

        <Link
          to="/it/assets"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <Server className="text-purple-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            IT Assets
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Track hardware, software, and equipment inventory
          </p>
        </Link>

        <Link
          to="/it/reports"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <CheckCircle2 className="text-green-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            IT Reports
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            View performance metrics and SLA reports
          </p>
        </Link>
      </div>
    </div>
  );
}
