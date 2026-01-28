import { TrendingUp, Target, DollarSign, Users } from "lucide-react";
import { Link } from "react-router-dom";

export default function SalesDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Sales Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Sales pipeline and revenue management
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <Target className="text-blue-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Active Leads
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            47
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <TrendingUp className="text-green-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Open Deals
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            18
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <DollarSign className="text-purple-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Pipeline Value
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            $2.4M
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <Users className="text-orange-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Win Rate
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            68%
          </p>
        </div>
      </div>

      {/* Sales Modules */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Link
          to="/sales/leads"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <Target className="text-blue-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Leads
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Manage and qualify potential customers
          </p>
        </Link>

        <Link
          to="/sales/deals"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <TrendingUp className="text-green-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Deals Pipeline
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Track opportunities through the sales pipeline
          </p>
        </Link>

        <Link
          to="/sales/activities"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <Users className="text-purple-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Activities
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Log calls, meetings, and customer interactions
          </p>
        </Link>

        <Link
          to="/sales/reports"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <DollarSign className="text-teal-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Sales Reports
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Revenue forecasts and performance analytics
          </p>
        </Link>
      </div>
    </div>
  );
}
