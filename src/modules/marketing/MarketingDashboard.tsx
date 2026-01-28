import { Megaphone, TrendingUp, FileText, BarChart3 } from "lucide-react";
import { Link } from "react-router-dom";

export default function MarketingDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Marketing Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Campaign management and marketing analytics
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <Megaphone className="text-blue-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Active Campaigns
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            12
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <TrendingUp className="text-green-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Campaign ROI
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            245%
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <FileText className="text-yellow-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Content Pieces
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            87
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <BarChart3 className="text-purple-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Total Conversions
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            1,247
          </p>
        </div>
      </div>

      {/* Marketing Modules */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Link
          to="/marketing/campaigns"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <Megaphone className="text-blue-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Campaign Management
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Create, launch, and track marketing campaigns
          </p>
        </Link>

        <Link
          to="/marketing/content"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <FileText className="text-green-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Content Library
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Manage blog posts, videos, and marketing assets
          </p>
        </Link>

        <Link
          to="/marketing/analytics"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <BarChart3 className="text-purple-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Analytics & Metrics
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Track campaign performance and KPIs
          </p>
        </Link>

        <Link
          to="/marketing/audience"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <TrendingUp className="text-orange-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Audience Insights
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Understand your target audience demographics
          </p>
        </Link>
      </div>

      {/* Campaign Performance */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Top Performing Campaigns
        </h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <Megaphone className="text-blue-500 mr-3" size={20} />
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  Q1 Product Launch Campaign
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  1,234 conversions | 320% ROI
                </p>
              </div>
            </div>
            <span className="px-2 py-1 text-xs font-semibold text-green-800 bg-green-100 rounded">
              Active
            </span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <FileText className="text-green-500 mr-3" size={20} />
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  Content Marketing Series
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  892 conversions | 215% ROI
                </p>
              </div>
            </div>
            <span className="px-2 py-1 text-xs font-semibold text-green-800 bg-green-100 rounded">
              Active
            </span>
          </div>
          <div className="flex items-center justify-between py-2">
            <div className="flex items-center">
              <TrendingUp className="text-purple-500 mr-3" size={20} />
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  Social Media Awareness Campaign
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  567 conversions | 180% ROI
                </p>
              </div>
            </div>
            <span className="px-2 py-1 text-xs font-semibold text-blue-800 bg-blue-100 rounded">
              Planning
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
