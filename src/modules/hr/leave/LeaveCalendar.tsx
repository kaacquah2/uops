import { useEffect, useState } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Users } from "lucide-react";
import { useAuthStore } from "../../../stores/authStore";
import { invoke } from "../../../lib/tauriSafe";
import { toast } from "../../../lib/toast";
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
  startOfWeek,
  endOfWeek,
} from "date-fns";

interface LeaveCalendarEntry {
  date: string;
  employee_id: string;
  employee_name: string;
  leave_type_name: string;
  leave_type_color: string;
  leave_request_id: string;
}

interface DayData {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  leaves: LeaveCalendarEntry[];
}

export default function LeaveCalendar() {
  const { token } = useAuthStore();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [calendarData, setCalendarData] = useState<LeaveCalendarEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<"company" | "team">("company");
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);

  useEffect(() => {
    loadCalendarData();
  }, [currentMonth, viewMode]);

  const loadCalendarData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const monthStart = startOfMonth(currentMonth);
      const monthEnd = endOfMonth(currentMonth);
      
      // Get calendar entries for the month
      const calendarStart = startOfWeek(monthStart);
      const calendarEnd = endOfWeek(monthEnd);

      const command = viewMode === "team" ? "get_team_leave_calendar" : "get_leave_calendar";
      const params: any = {
        startDate: format(calendarStart, "yyyy-MM-dd"),
        endDate: format(calendarEnd, "yyyy-MM-dd"),
        token,
      };

      if (viewMode === "company") {
        params.departmentId = null;
      } else {
        // For team view, pass manager ID (current user)
        params.managerId = ""; // Backend will use current user
      }

      const data = await invoke(command, params);
      setCalendarData(data as LeaveCalendarEntry[]);
    } catch (error) {
      console.error("Failed to load calendar:", error);
      toast.error("Failed to load leave calendar");
    } finally {
      setLoading(false);
    }
  };

  const generateCalendarDays = (): DayData[] => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const calendarStart = startOfWeek(monthStart);
    const calendarEnd = endOfWeek(monthEnd);

    const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });
    const today = new Date();

    return days.map((date) => {
      const dateStr = format(date, "yyyy-MM-dd");
      const leaves = calendarData.filter((entry) => entry.date === dateStr);

      return {
        date,
        isCurrentMonth: isSameMonth(date, currentMonth),
        isToday: isSameDay(date, today),
        leaves,
      };
    });
  };

  const handlePrevMonth = () => {
    setCurrentMonth(subMonths(currentMonth, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(addMonths(currentMonth, 1));
  };

  const handleToday = () => {
    setCurrentMonth(new Date());
  };

  const handleDayClick = (day: DayData) => {
    if (day.leaves.length > 0) {
      setSelectedDay(day.date);
    }
  };

  const getDayLeaveCount = (leaves: LeaveCalendarEntry[]) => {
    // Count unique employees
    const uniqueEmployees = new Set(leaves.map((l) => l.employee_id));
    return uniqueEmployees.size;
  };

  const calendarDays = generateCalendarDays();
  const selectedDayData = selectedDay
    ? calendarDays.find((d) => isSameDay(d.date, selectedDay))
    : null;

  const totalLeavesToday = calendarData.filter(
    (entry) => entry.date === format(new Date(), "yyyy-MM-dd")
  ).length;

  const uniqueEmployeesOnLeave = new Set(calendarData.map((e) => e.employee_id)).size;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Leave Calendar
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          View team leave schedules and plan accordingly
        </p>
      </div>

      {/* Stats & Controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">On Leave Today</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {totalLeavesToday}
              </p>
            </div>
            <CalendarIcon size={32} className="text-blue-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">People on Leave</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {uniqueEmployeesOnLeave}
              </p>
            </div>
            <Users size={32} className="text-green-500" />
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">View Mode</p>
              <div className="flex space-x-2">
                <button
                  onClick={() => setViewMode("company")}
                  className={`px-3 py-1 text-sm rounded ${
                    viewMode === "company"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                  }`}
                >
                  Company
                </button>
                <button
                  onClick={() => setViewMode("team")}
                  className={`px-3 py-1 text-sm rounded ${
                    viewMode === "team"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                  }`}
                >
                  My Team
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Calendar */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        {/* Calendar Header */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {format(currentMonth, "MMMM yyyy")}
          </h2>
          <div className="flex items-center space-x-2">
            <button
              onClick={handlePrevMonth}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={handleToday}
              className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Today
            </button>
            <button
              onClick={handleNextMonth}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="p-4">
          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-2 mb-2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div
                key={day}
                className="text-center text-xs font-medium text-gray-600 dark:text-gray-400 py-2"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Days */}
          <div className="grid grid-cols-7 gap-2">
            {calendarDays.map((day, index) => {
              const leaveCount = getDayLeaveCount(day.leaves);
              const hasLeaves = leaveCount > 0;

              return (
                <div
                  key={index}
                  onClick={() => handleDayClick(day)}
                  className={`min-h-[80px] p-2 border rounded-lg transition-all ${
                    !day.isCurrentMonth
                      ? "bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-800 opacity-50"
                      : day.isToday
                      ? "bg-blue-50 dark:bg-blue-900/20 border-blue-500 border-2"
                      : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700"
                  } ${
                    hasLeaves ? "cursor-pointer hover:shadow-md" : ""
                  }`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span
                      className={`text-sm font-medium ${
                        day.isToday
                          ? "text-blue-600 dark:text-blue-400"
                          : day.isCurrentMonth
                          ? "text-gray-900 dark:text-white"
                          : "text-gray-400 dark:text-gray-600"
                      }`}
                    >
                      {format(day.date, "d")}
                    </span>
                    {hasLeaves && (
                      <span className="px-1.5 py-0.5 text-xs bg-red-500 text-white rounded-full">
                        {leaveCount}
                      </span>
                    )}
                  </div>

                  {/* Leave Indicators */}
                  {day.leaves.length > 0 && (
                    <div className="space-y-1">
                      {day.leaves.slice(0, 2).map((leave, idx) => (
                        <div
                          key={idx}
                          className="text-xs truncate px-1 py-0.5 rounded"
                          style={{
                            backgroundColor: leave.leave_type_color + "20",
                            color: leave.leave_type_color,
                          }}
                          title={`${leave.employee_name} - ${leave.leave_type_name}`}
                        >
                          {leave.employee_name.split(" ")[0]}
                        </div>
                      ))}
                      {day.leaves.length > 2 && (
                        <div className="text-xs text-gray-500 dark:text-gray-400 px-1">
                          +{day.leaves.length - 2} more
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Day Details Sidebar */}
      {selectedDay && selectedDayData && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              {format(selectedDay, "EEEE, MMMM d, yyyy")}
            </h3>
            <button
              onClick={() => setSelectedDay(null)}
              className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
            >
              ✕
            </button>
          </div>

          {selectedDayData.leaves.length === 0 ? (
            <p className="text-gray-600 dark:text-gray-400">
              No one is on leave on this day.
            </p>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                {selectedDayData.leaves.length} employee(s) on leave:
              </p>
              {selectedDayData.leaves.map((leave, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg border-l-4"
                  style={{ borderLeftColor: leave.leave_type_color }}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {leave.employee_name}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {leave.leave_type_name}
                      </p>
                    </div>
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: leave.leave_type_color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {loading && (
        <div className="fixed inset-0 bg-black bg-opacity-20 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6">
            <CalendarIcon size={48} className="mx-auto text-blue-500 mb-4 animate-spin" />
            <p className="text-gray-900 dark:text-white">Loading calendar...</p>
          </div>
        </div>
      )}
    </div>
  );
}
