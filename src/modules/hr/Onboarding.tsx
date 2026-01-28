import { useState } from "react";
import { Users, CheckCircle, Circle, Clock, Plus, X } from "lucide-react";

interface OnboardingTask {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  dueDate: string;
}

interface OnboardingProcess {
  id: string;
  employee_name: string;
  position: string;
  start_date: string;
  status: "not-started" | "in-progress" | "completed";
  tasks: OnboardingTask[];
  completion_percentage: number;
}

export default function Onboarding() {
  const [processes] = useState<OnboardingProcess[]>([
    {
      id: "1",
      employee_name: "Sarah Williams",
      position: "Senior Developer",
      start_date: "2026-02-01",
      status: "in-progress",
      completion_percentage: 65,
      tasks: [
        {
          id: "1",
          title: "Complete new hire paperwork",
          description: "Fill out tax forms, benefits enrollment, and emergency contacts",
          completed: true,
          dueDate: "2026-01-25",
        },
        {
          id: "2",
          title: "IT setup - laptop and accounts",
          description: "Receive company laptop, email account, and system access",
          completed: true,
          dueDate: "2026-01-26",
        },
        {
          id: "3",
          title: "Team introduction meeting",
          description: "Meet with team members and direct manager",
          completed: true,
          dueDate: "2026-02-01",
        },
        {
          id: "4",
          title: "Complete security training",
          description: "Watch security awareness training videos and pass quiz",
          completed: false,
          dueDate: "2026-02-05",
        },
        {
          id: "5",
          title: "Review company policies",
          description: "Read and acknowledge employee handbook and code of conduct",
          completed: false,
          dueDate: "2026-02-10",
        },
      ],
    },
    {
      id: "2",
      employee_name: "Michael Chen",
      position: "Marketing Manager",
      start_date: "2026-02-15",
      status: "not-started",
      completion_percentage: 0,
      tasks: [
        {
          id: "6",
          title: "Complete new hire paperwork",
          description: "Fill out tax forms, benefits enrollment, and emergency contacts",
          completed: false,
          dueDate: "2026-02-10",
        },
        {
          id: "7",
          title: "IT setup - laptop and accounts",
          description: "Receive company laptop, email account, and system access",
          completed: false,
          dueDate: "2026-02-12",
        },
      ],
    },
  ]);

  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    employee_name: "",
    position: "",
    start_date: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Implement onboarding process creation
    console.log("Creating onboarding:", formData);
    setShowModal(false);
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      "not-started": "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
      "in-progress": "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      completed: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    };
    return colors[status as keyof typeof colors] || colors["not-started"];
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Onboarding
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            New employee onboarding and training workflows
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={20} />
          New Onboarding
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <Users className="text-blue-500" size={24} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Active Onboarding</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {processes.filter((p) => p.status === "in-progress").length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <Clock className="text-yellow-500" size={24} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Upcoming</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {processes.filter((p) => p.status === "not-started").length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <CheckCircle className="text-green-500" size={24} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Completed</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {processes.filter((p) => p.status === "completed").length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-3">
            <Users className="text-purple-500" size={24} />
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {processes.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Onboarding Processes */}
      <div className="space-y-4">
        {processes.map((process) => (
          <div
            key={process.id}
            className="bg-white dark:bg-gray-800 rounded-lg shadow p-6"
          >
            <div className="flex justify-between items-start mb-4">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                    {process.employee_name}
                  </h3>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusBadge(process.status)}`}>
                    {process.status.replace("-", " ")}
                  </span>
                </div>
                <div className="flex gap-4 text-sm text-gray-600 dark:text-gray-400">
                  <span>{process.position}</span>
                  <span>•</span>
                  <span>Starts: {new Date(process.start_date).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="text-right">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Progress</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {process.completion_percentage}%
                </p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mb-4">
              <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-600 rounded-full transition-all"
                  style={{ width: `${process.completion_percentage}%` }}
                />
              </div>
            </div>

            {/* Tasks */}
            <div className="space-y-2">
              {process.tasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-start gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                >
                  <div className="pt-1">
                    {task.completed ? (
                      <CheckCircle className="text-green-500" size={20} />
                    ) : (
                      <Circle className="text-gray-400" size={20} />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className={`font-medium ${task.completed ? "text-gray-500 line-through" : "text-gray-900 dark:text-white"}`}>
                      {task.title}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {task.description}
                    </p>
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    Due: {new Date(task.dueDate).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Create Onboarding Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-lg w-full mx-4">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Create Onboarding Process
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Employee Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.employee_name}
                  onChange={(e) => setFormData({ ...formData, employee_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Position *
                </label>
                <input
                  type="text"
                  required
                  value={formData.position}
                  onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Start Date *
                </label>
                <input
                  type="date"
                  required
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  Standard onboarding tasks will be automatically added after creation.
                </p>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Create Onboarding
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
