import { Briefcase, Calendar, Users, ClipboardList } from "lucide-react";
import { Link } from "react-router-dom";

export default function HRDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          HR Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Human Resources management and oversight
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <Briefcase className="text-blue-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Open Positions
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            8
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <Users className="text-green-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Total Employees
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            127
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <Calendar className="text-yellow-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Pending Leave Requests
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            5
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <ClipboardList className="text-purple-500 mb-2" size={24} />
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400">
            Upcoming Reviews
          </h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            12
          </p>
        </div>
      </div>

      {/* HR Modules */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Link
          to="/hr/jobs"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <Briefcase className="text-blue-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Job Postings
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Create and manage job openings, review applications
          </p>
        </Link>

        <Link
          to="/hr/leave"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <Calendar className="text-green-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Leave Management
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Manage vacation, sick leave, and time-off requests
          </p>
        </Link>

        <Link
          to="/hr/employees"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <Users className="text-purple-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Employee Records
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            View and manage employee information and records
          </p>
        </Link>

        <Link
          to="/hr/reviews"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <ClipboardList className="text-orange-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Performance Reviews
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Conduct and track employee performance evaluations
          </p>
        </Link>

        <Link
          to="/hr/onboarding"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <Users className="text-teal-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Onboarding
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            New employee onboarding and training workflows
          </p>
        </Link>

        <Link
          to="/hr/reports"
          className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <ClipboardList className="text-red-500 mb-3" size={32} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            HR Reports
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Generate HR analytics and compliance reports
          </p>
        </Link>
      </div>
    </div>
  );
}
