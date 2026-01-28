import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Download, TrendingUp, Users, Calendar, AlertCircle } from "lucide-react";
import { useAuthStore } from "../../../stores/authStore";
import { invoke } from "../../../lib/tauriSafe";
import { toast } from "../../../lib/toast";
import { format, subMonths } from "date-fns";

interface LeaveSummary {
  department: string;
  leave_type: string;
  total_requests: number;
  total_days: number;
  approved_requests: number;
  pending_requests: number;
  rejected_requests: number;
}

const COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#14B8A6"];

export default function LeaveReportsPage() {
  const { token } = useAuthStore();
  const [summaryData, setSummaryData] = useState<LeaveSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [dateRange, setDateRange] = useState({
    startDate: format(subMonths(new Date(), 3), "yyyy-MM-dd"),
    endDate: format(new Date(), "yyyy-MM-dd"),
  });
  const [activeReport, setActiveReport] = useState<"summary" | "department" | "type" | "trend">("summary");

  useEffect(() => {
    loadReportData();
  }, [dateRange]);

  const loadReportData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await invoke("get_leave_summary_report", {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        token,
      });
      setSummaryData(data as LeaveSummary[]);
    } catch (error) {
      console.error("Failed to load report data:", error);
      toast.error("Failed to load leave reports");
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    const headers = ["Department", "Leave Type", "Total Requests", "Total Days", "Approved", "Pending", "Rejected"];
    const rows = summaryData.map((item) => [
      item.department,
      item.leave_type,
      item.total_requests,
      item.total_days.toFixed(1),
      item.approved_requests,
      item.pending_requests,
      item.rejected_requests,
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `leave_report_${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    toast.success("Report exported successfully!");
  };

  // Aggregate data by department
  const departmentData = summaryData.reduce((acc, item) => {
    const existing = acc.find((d) => d.department === item.department);
    if (existing) {
      existing.total_requests += item.total_requests;
      existing.total_days += item.total_days;
    } else {
      acc.push({
        department: item.department,
        total_requests: item.total_requests,
        total_days: item.total_days,
      });
    }
    return acc;
  }, [] as { department: string; total_requests: number; total_days: number }[]);

  // Aggregate data by leave type
  const leaveTypeData = summaryData.reduce((acc, item) => {
    const existing = acc.find((d) => d.leave_type === item.leave_type);
    if (existing) {
      existing.total_requests += item.total_requests;
      existing.total_days += item.total_days;
    } else {
      acc.push({
        leave_type: item.leave_type,
        total_requests: item.total_requests,
        total_days: item.total_days,
      });
    }
    return acc;
  }, [] as { leave_type: string; total_requests: number; total_days: number }[]);

  // Calculate totals
  const totalRequests = summaryData.reduce((sum, item) => sum + item.total_requests, 0);
  const totalDays = summaryData.reduce((sum, item) => sum + item.total_days, 0);
  const totalApproved = summaryData.reduce((sum, item) => sum + item.approved_requests, 0);
  const totalPending = summaryData.reduce((sum, item) => sum + item.pending_requests, 0);
  const totalRejected = summaryData.reduce((sum, item) => sum + item.rejected_requests, 0);

  const approvalRate = totalRequests > 0 ? ((totalApproved / totalRequests) * 100).toFixed(1) : "0";

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Leave Reports & Analytics
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Analyze leave trends and patterns across your organization
          </p>
        </div>
        <button
          onClick={exportToCSV}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
        >
          <Download size={16} className="mr-2" />
          Export CSV
        </button>
      </div>

      {/* Date Range Selector */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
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
          <div>
            <button
              onClick={loadReportData}
              disabled={loading}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Loading..." : "Generate Report"}
            </button>
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Requests</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                {totalRequests}
              </p>
            </div>
            <Calendar size={40} className="text-blue-500" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Days</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                {totalDays.toFixed(0)}
              </p>
            </div>
            <TrendingUp size={40} className="text-green-500" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Approval Rate</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                {approvalRate}%
              </p>
            </div>
            <Users size={40} className="text-purple-500" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Pending</p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                {totalPending}
              </p>
            </div>
            <AlertCircle size={40} className="text-yellow-500" />
          </div>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="border-b border-gray-200 dark:border-gray-700">
          <div className="flex space-x-1 p-2">
            {[
              { id: "summary", label: "Summary" },
              { id: "department", label: "By Department" },
              { id: "type", label: "By Leave Type" },
              { id: "trend", label: "Approval Trends" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveReport(tab.id as any)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  activeReport === tab.id
                    ? "bg-blue-600 text-white"
                    : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6">
          {/* Summary Report */}
          {activeReport === "summary" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
                  <p className="text-sm text-green-800 dark:text-green-200 mb-1">Approved</p>
                  <p className="text-3xl font-bold text-green-600">{totalApproved}</p>
                  <p className="text-xs text-green-700 dark:text-green-300 mt-1">
                    {((totalApproved / totalRequests) * 100).toFixed(0)}% of total
                  </p>
                </div>
                <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-4">
                  <p className="text-sm text-yellow-800 dark:text-yellow-200 mb-1">Pending</p>
                  <p className="text-3xl font-bold text-yellow-600">{totalPending}</p>
                  <p className="text-xs text-yellow-700 dark:text-yellow-300 mt-1">
                    {((totalPending / totalRequests) * 100).toFixed(0)}% of total
                  </p>
                </div>
                <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4">
                  <p className="text-sm text-red-800 dark:text-red-200 mb-1">Rejected</p>
                  <p className="text-3xl font-bold text-red-600">{totalRejected}</p>
                  <p className="text-xs text-red-700 dark:text-red-300 mt-1">
                    {((totalRejected / totalRequests) * 100).toFixed(0)}% of total
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
                      <th className="px-4 py-3 text-left">Department</th>
                      <th className="px-4 py-3 text-left">Leave Type</th>
                      <th className="px-4 py-3 text-right">Requests</th>
                      <th className="px-4 py-3 text-right">Days</th>
                      <th className="px-4 py-3 text-right">Approved</th>
                      <th className="px-4 py-3 text-right">Pending</th>
                      <th className="px-4 py-3 text-right">Rejected</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {summaryData.map((item, idx) => (
                      <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                        <td className="px-4 py-3">{item.department}</td>
                        <td className="px-4 py-3">{item.leave_type}</td>
                        <td className="px-4 py-3 text-right">{item.total_requests}</td>
                        <td className="px-4 py-3 text-right">{item.total_days.toFixed(1)}</td>
                        <td className="px-4 py-3 text-right text-green-600">{item.approved_requests}</td>
                        <td className="px-4 py-3 text-right text-yellow-600">{item.pending_requests}</td>
                        <td className="px-4 py-3 text-right text-red-600">{item.rejected_requests}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* By Department */}
          {activeReport === "department" && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Leave Requests by Department
              </h3>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={departmentData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="department" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="total_requests" fill="#3B82F6" name="Total Requests" />
                  <Bar dataKey="total_days" fill="#10B981" name="Total Days" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* By Leave Type */}
          {activeReport === "type" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Requests by Type
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={leaveTypeData}
                      dataKey="total_requests"
                      nameKey="leave_type"
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      label
                    >
                      {leaveTypeData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Days by Type
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={leaveTypeData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="leave_type" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="total_days" fill="#8B5CF6" name="Total Days" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Approval Trends */}
          {activeReport === "trend" && (
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Approval Status Distribution
              </h3>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart
                  data={[
                    { status: "Approved", count: totalApproved },
                    { status: "Pending", count: totalPending },
                    { status: "Rejected", count: totalRejected },
                  ]}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="status" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#3B82F6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
