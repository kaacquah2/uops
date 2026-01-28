import { Users, CheckCircle, Clock, AlertCircle } from "lucide-react";

export default function ManagerDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Manager Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Department performance and team management
        </p>
      </div>

      {/* Department KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <Users className="text-blue-500" size={24} />
            <span className="text-xs text-green-600 font-medium">+5%</span>
          </div>
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Team Members
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            24
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <CheckCircle className="text-green-500" size={24} />
            <span className="text-xs text-green-600 font-medium">+12%</span>
          </div>
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Tasks Completed
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            156
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <Clock className="text-yellow-500" size={24} />
            <span className="text-xs text-yellow-600 font-medium">8 pending</span>
          </div>
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Pending Approvals
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            8
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <AlertCircle className="text-red-500" size={24} />
            <span className="text-xs text-red-600 font-medium">3 urgent</span>
          </div>
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Open Issues
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            12
          </p>
        </div>
      </div>

      {/* Team Performance */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Team Performance
        </h2>
        <div className="space-y-4">
          {["Frontend Team", "Backend Team", "DevOps Team"].map((team, idx) => (
            <div key={team} className="flex items-center justify-between">
              <div>
                <p className="font-medium text-gray-900 dark:text-white">{team}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {[8, 6, 5][idx]} members
                </p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {[92, 87, 94][idx]}%
                  </p>
                  <p className="text-xs text-gray-500">Productivity</p>
                </div>
                <div className="w-24 h-2 bg-gray-200 dark:bg-gray-700 rounded-full">
                  <div
                    className="h-2 bg-green-500 rounded-full"
                    style={{ width: `${[92, 87, 94][idx]}%` }}
                  ></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Pending Approvals */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Pending Approvals
        </h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
            <div>
              <p className="font-medium text-gray-900 dark:text-white">
                Budget Request - Q1 2026
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Submitted by John Doe • 2 hours ago
              </p>
            </div>
            <div className="flex gap-2">
              <button className="px-3 py-1 bg-green-500 text-white rounded text-sm hover:bg-green-600">
                Approve
              </button>
              <button className="px-3 py-1 bg-red-500 text-white rounded text-sm hover:bg-red-600">
                Reject
              </button>
            </div>
          </div>
          
          <div className="text-center text-sm text-gray-500 dark:text-gray-400 py-4">
            All other approvals are up to date
          </div>
        </div>
      </div>
    </div>
  );
}
