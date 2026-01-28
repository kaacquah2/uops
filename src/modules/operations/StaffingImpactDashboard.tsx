import { useEffect, useState } from "react";
import { Users, AlertTriangle, Calendar, TrendingDown } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { invoke } from "../../lib/tauriSafe";
import { toast } from "../../lib/toast";
import { format, addDays, parseISO } from "date-fns";

interface LeaveCalendarEntry {
  date: string;
  employee_id: string;
  employee_name: string;
  leave_type_name: string;
  leave_type_color: string;
  leave_request_id: string;
}

interface DepartmentImpact {
  department: string;
  total_staff: number;
  on_leave: number;
  percentage: number;
}

export default function StaffingImpactDashboard() {
  const { token } = useAuthStore();
  const [calendarData, setCalendarData] = useState<LeaveCalendarEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    startDate: format(new Date(), "yyyy-MM-dd"),
    endDate: format(addDays(new Date(), 30), "yyyy-MM-dd"),
  });

  useEffect(() => {
    loadStaffingData();
  }, [dateRange]);

  const loadStaffingData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await invoke("get_leave_calendar", {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        departmentId: null, // All departments
        token,
      });
      setCalendarData(data as LeaveCalendarEntry[]);
    } catch (error) {
      console.error("Failed to load staffing data:", error);
      toast.error("Failed to load staffing impact data");
    } finally {
      setLoading(false);
    }
  };

  // Calculate department impacts (mock calculation - in real system would query employee counts)
  const calculateDepartmentImpacts = (): DepartmentImpact[] => {
    // Group by date first to get unique employees per day
    const dateGroups: { [key: string]: Set<string> } = {};
    
    calendarData.forEach((entry) => {
      if (!dateGroups[entry.date]) {
        dateGroups[entry.date] = new Set();
      }
      dateGroups[entry.date].add(entry.employee_id);
    });

    // Count unique employees on leave
    const uniqueEmployeesOnLeave = new Set(calendarData.map(e => e.employee_id)).size;

    // Mock department data (in real system, would query actual department sizes)
    const mockDepartments = [
      { name: "Engineering", totalStaff: 25 },
      { name: "Sales", totalStaff: 15 },
      { name: "Marketing", totalStaff: 10 },
      { name: "Finance", totalStaff: 8 },
      { name: "HR", totalStaff: 6 },
    ];

    return mockDepartments.map((dept) => {
      // Approximate distribution
      const onLeave = Math.floor((uniqueEmployeesOnLeave / mockDepartments.reduce((s, d) => s + d.totalStaff, 0)) * dept.totalStaff);
      const percentage = (onLeave / dept.totalStaff) * 100;

      return {
        department: dept.name,
        total_staff: dept.totalStaff,
        on_leave: onLeave,
        percentage,
      };
    });
  };

  const departmentImpacts = calculateDepartmentImpacts();

  // Find high-impact days (>20% staff on leave)
  const getHighImpactDays = () => {
    const dayGroups: { [key: string]: string[] } = {};
    
    calendarData.forEach((entry) => {
      if (!dayGroups[entry.date]) {
        dayGroups[entry.date] = [];
      }
      if (!dayGroups[entry.date].includes(entry.employee_id)) {
        dayGroups[entry.date].push(entry.employee_id);
      }
    });

    // Assume total staff of 64 (sum of mock departments)
    const totalStaff = 64;
    const threshold = totalStaff * 0.2;

    return Object.entries(dayGroups)
      .filter(([_, employees]) => employees.length >= threshold)
      .map(([date, employees]) => ({
        date,
        count: employees.length,
        percentage: (employees.length / totalStaff) * 100,
      }))
      .sort((a, b) => b.count - a.count);
  };

  const highImpactDays = getHighImpactDays();

  // Count unique employees on leave
  const uniqueEmployeesOnLeave = new Set(calendarData.map(e => e.employee_id)).size;
  const totalStaff = 64; // Mock total
  const overallImpact = (uniqueEmployeesOnLeave / totalStaff) * 100;

  // Get upcoming critical periods
  const criticalDepartments = departmentImpacts.filter(d => d.percentage > 20);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Staffing Impact Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Monitor leave impact on staffing levels and plan resources
        </p>
      </div>

      {/* Date Range Selector */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Start Date
            </label>
            <input
              type="date"
              value={dateRange.startDate}
              onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              End Date
            </label>
            <input
              type="date"
              value={dateRange.endDate}
              onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={loadStaffingData}
              disabled={loading}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Staff on Leave</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                {uniqueEmployeesOnLeave}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                of {totalStaff} total
              </p>
            </div>
            <Users size={40} className="text-blue-500" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Overall Impact</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                {overallImpact.toFixed(1)}%
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Staffing reduction
              </p>
            </div>
            <TrendingDown size={40} className="text-yellow-500" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">High Impact Days</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                {highImpactDays.length}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                &gt;20% staff absent
              </p>
            </div>
            <AlertTriangle size={40} className="text-red-500" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Critical Depts</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                {criticalDepartments.length}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Need attention
              </p>
            </div>
            <AlertTriangle size={40} className="text-orange-500" />
          </div>
        </div>
      </div>

      {/* Critical Alerts */}
      {criticalDepartments.length > 0 && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6">
          <div className="flex items-start">
            <AlertTriangle size={24} className="text-red-600 mr-3 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-red-900 dark:text-red-100 mb-2">
                Critical Staffing Alert
              </h3>
              <p className="text-sm text-red-800 dark:text-red-200 mb-3">
                The following departments have more than 20% of staff on leave:
              </p>
              <ul className="space-y-2">
                {criticalDepartments.map((dept) => (
                  <li key={dept.department} className="text-sm text-red-800 dark:text-red-200">
                    <strong>{dept.department}</strong>: {dept.on_leave} of {dept.total_staff} staff ({dept.percentage.toFixed(1)}%)
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Department Impact */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            Department Staffing Impact
          </h2>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            {departmentImpacts.map((dept) => (
              <div key={dept.department} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-gray-900 dark:text-white">
                      {dept.department}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {dept.on_leave} of {dept.total_staff} on leave
                    </p>
                  </div>
                  <span
                    className={`text-lg font-bold ${
                      dept.percentage > 20
                        ? "text-red-600"
                        : dept.percentage > 10
                        ? "text-yellow-600"
                        : "text-green-600"
                    }`}
                  >
                    {dept.percentage.toFixed(1)}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      dept.percentage > 20
                        ? "bg-red-500"
                        : dept.percentage > 10
                        ? "bg-yellow-500"
                        : "bg-green-500"
                    }`}
                    style={{ width: `${dept.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* High Impact Days */}
      {highImpactDays.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              High Impact Days
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Days with more than 20% of staff on leave
            </p>
          </div>
          <div className="p-6">
            <div className="space-y-3">
              {highImpactDays.map((day) => (
                <div
                  key={day.date}
                  className="flex items-center justify-between p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg"
                >
                  <div className="flex items-center">
                    <Calendar size={20} className="text-red-600 mr-3" />
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {format(parseISO(day.date), "EEEE, MMMM d, yyyy")}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {day.count} employees absent
                      </p>
                    </div>
                  </div>
                  <span className="text-lg font-bold text-red-600">
                    {day.percentage.toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Recommendations */}
      <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-6">
        <h3 className="text-lg font-medium text-blue-900 dark:text-blue-100 mb-3">
          Staffing Recommendations
        </h3>
        <ul className="space-y-2 text-sm text-blue-800 dark:text-blue-200">
          <li className="flex items-start">
            <span className="mr-2">•</span>
            <span>
              Consider cross-training staff to cover critical roles during high-impact periods
            </span>
          </li>
          <li className="flex items-start">
            <span className="mr-2">•</span>
            <span>
              Plan temporary staff or contractor coverage for departments above 20% absence
            </span>
          </li>
          <li className="flex items-start">
            <span className="mr-2">•</span>
            <span>
              Implement a leave coordination policy to avoid multiple team members off simultaneously
            </span>
          </li>
          <li className="flex items-start">
            <span className="mr-2">•</span>
            <span>
              Schedule important projects and deadlines outside high-impact periods
            </span>
          </li>
        </ul>
      </div>

      {loading && (
        <div className="fixed inset-0 bg-black bg-opacity-20 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6">
            <Users size={48} className="mx-auto text-blue-500 mb-4 animate-spin" />
            <p className="text-gray-900 dark:text-white">Loading staffing data...</p>
          </div>
        </div>
      )}
    </div>
  );
}
