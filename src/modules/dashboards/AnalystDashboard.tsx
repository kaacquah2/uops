import { BarChart3, Download, FileSpreadsheet, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";

export default function AnalystDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Analyst Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Data analysis and reporting tools
        </p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link
          to="/admin/reports"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <BarChart3 className="text-blue-600 dark:text-blue-400" size={24} />
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-white">
              Query Builder
            </h3>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Build and execute custom reports
          </p>
        </Link>

        <button className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow text-left">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-3 bg-green-100 dark:bg-green-900 rounded-lg">
              <Download className="text-green-600 dark:text-green-400" size={24} />
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-white">
              Export Data
            </h3>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Export data to CSV or Excel
          </p>
        </button>

        <button className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow text-left">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-lg">
              <FileSpreadsheet className="text-purple-600 dark:text-purple-400" size={24} />
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-white">
              Saved Reports
            </h3>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Access your saved report templates
          </p>
        </button>
      </div>

      {/* Data Insights */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Key Data Insights
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="font-medium text-gray-700 dark:text-gray-300 mb-3">
              Top Assets by Value
            </h3>
            <div className="space-y-2">
              {["Server Infrastructure", "Office Equipment", "Software Licenses"].map((item, idx) => (
                <div key={item} className="flex justify-between items-center">
                  <span className="text-sm text-gray-600 dark:text-gray-400">{item}</span>
                  <span className="font-medium text-gray-900 dark:text-white">
                    ${[125000, 78000, 45000][idx].toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-medium text-gray-700 dark:text-gray-300 mb-3">
              Incident Trends
            </h3>
            <div className="space-y-2">
              {["Critical", "High", "Medium", "Low"].map((severity, idx) => (
                <div key={severity} className="flex justify-between items-center">
                  <span className="text-sm text-gray-600 dark:text-gray-400">{severity}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-32 h-2 bg-gray-200 dark:bg-gray-700 rounded-full">
                      <div
                        className={`h-2 rounded-full ${
                          ["bg-red-500", "bg-orange-500", "bg-yellow-500", "bg-green-500"][idx]
                        }`}
                        style={{ width: `${[15, 30, 45, 75][idx]}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium">{[3, 8, 15, 24][idx]}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Reports */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Recent Reports
        </h2>
        <div className="text-center text-sm text-gray-500 dark:text-gray-400 py-4">
          No recent reports. Create your first report using the Query Builder.
        </div>
      </div>
    </div>
  );
}
