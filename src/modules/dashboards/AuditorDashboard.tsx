import { FileText, Search, Download, Shield } from "lucide-react";

export default function AuditorDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Auditor Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Audit logs and compliance monitoring
        </p>
      </div>

      {/* Audit Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <FileText className="text-blue-500" size={24} />
          </div>
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Audit Logs (24h)
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            1,234
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <Shield className="text-green-500" size={24} />
          </div>
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Compliance Score
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            94%
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <Search className="text-yellow-500" size={24} />
          </div>
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Flagged Events
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            7
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <Download className="text-purple-500" size={24} />
          </div>
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Reports Generated
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            23
          </p>
        </div>
      </div>

      {/* Recent Audit Events */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Recent Audit Events
        </h2>
        <div className="space-y-2">
          <div className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-lg">
            <div>
              <p className="font-medium text-gray-900 dark:text-white">
                USER_LOGIN
              </p>
              <p className="text-sm text-gray-500">admin@example.com • 10 mins ago</p>
            </div>
            <button className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400">
              View Details
            </button>
          </div>
          
          <div className="text-center text-sm text-gray-500 dark:text-gray-400 py-4">
            View all audit logs
          </div>
        </div>
      </div>

      {/* Compliance Checks */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          Compliance Status
        </h2>
        <div className="space-y-3">
          {[
            { name: "Data Protection", status: "Compliant", color: "green" },
            { name: "Access Control", status: "Compliant", color: "green" },
            { name: "Audit Logging", status: "Review Needed", color: "yellow" },
            { name: "Encryption", status: "Compliant", color: "green" },
          ].map((item) => (
            <div key={item.name} className="flex justify-between items-center">
              <span className="text-gray-700 dark:text-gray-300">{item.name}</span>
              <span
                className={`px-3 py-1 rounded text-xs font-medium ${
                  item.color === "green"
                    ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                    : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                }`}
              >
                {item.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
