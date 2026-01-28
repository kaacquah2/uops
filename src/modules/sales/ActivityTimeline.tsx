import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api";
import { useAuthStore } from "../../stores/authStore";
import { toast } from "react-toastify";
import {
  Clock,
  Phone,
  Mail,
  MessageSquare,
  Calendar,
  CheckCircle,
  XCircle,
  TrendingUp,
  User,
  FileText,
  DollarSign,
  Filter,
  Search,
} from "lucide-react";

interface Activity {
  id: string;
  lead_id?: string;
  deal_id?: string;
  activity_type: string;
  title: string;
  description?: string;
  outcome?: string;
  scheduled_at?: string;
  completed_at?: string;
  created_by: string;
  created_by_name?: string;
  created_at: string;
  metadata?: string;
}

interface ActivityTimelineProps {
  leadId?: string;
  dealId?: string;
  showCreateForm?: boolean;
}

const activityIcons: Record<string, any> = {
  call: Phone,
  email: Mail,
  meeting: Calendar,
  note: MessageSquare,
  task: CheckCircle,
  proposal: FileText,
  demo: TrendingUp,
  negotiation: DollarSign,
};

const activityColors: Record<string, string> = {
  call: "text-blue-500",
  email: "text-purple-500",
  meeting: "text-green-500",
  note: "text-gray-500",
  task: "text-orange-500",
  proposal: "text-indigo-500",
  demo: "text-cyan-500",
  negotiation: "text-emerald-500",
};

export default function ActivityTimeline({
  leadId,
  dealId,
  showCreateForm = true,
}: ActivityTimelineProps) {
  const { token } = useAuthStore();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showForm, setShowForm] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    activity_type: "call",
    title: "",
    description: "",
    outcome: "",
    scheduled_at: "",
  });

  useEffect(() => {
    loadActivities();
  }, [leadId, dealId, filterType]);

  const loadActivities = async () => {
    setLoading(true);
    try {
      const result = await invoke<Activity[]>("get_activities", {
        leadId,
        dealId,
        activityType: filterType === "all" ? null : filterType,
        token,
      });
      setActivities(result);
    } catch (error) {
      console.error("Failed to load activities:", error);
      // For demo, use mock data if backend not implemented
      setActivities(generateMockActivities());
    } finally {
      setLoading(false);
    }
  };

  const generateMockActivities = (): Activity[] => {
    const types = ["call", "email", "meeting", "note", "task", "proposal", "demo"];
    const now = new Date();
    
    return Array.from({ length: 15 }, (_, i) => {
      const daysAgo = i * 2;
      const date = new Date(now);
      date.setDate(date.getDate() - daysAgo);
      
      return {
        id: `activity-${i}`,
        lead_id: leadId,
        deal_id: dealId,
        activity_type: types[i % types.length],
        title: `${types[i % types.length]} - Follow up on proposal`,
        description: "Discussed pricing options and timeline",
        outcome: i % 3 === 0 ? "positive" : i % 3 === 1 ? "neutral" : "follow_up",
        created_by: "user-1",
        created_by_name: "John Doe",
        created_at: date.toISOString(),
        completed_at: i % 4 === 0 ? date.toISOString() : undefined,
      };
    });
  };

  const handleCreateActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      await invoke("create_activity", {
        leadId,
        dealId,
        activityType: formData.activity_type,
        title: formData.title,
        description: formData.description,
        outcome: formData.outcome,
        scheduledAt: formData.scheduled_at || null,
        token,
      });
      
      toast.success("Activity created successfully");
      setShowForm(false);
      setFormData({
        activity_type: "call",
        title: "",
        description: "",
        outcome: "",
        scheduled_at: "",
      });
      loadActivities();
    } catch (error: any) {
      toast.error(error || "Failed to create activity");
    }
  };

  const filteredActivities = activities.filter((activity) => {
    const matchesSearch = 
      activity.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (activity.description || "").toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesSearch;
  });

  const groupedActivities = filteredActivities.reduce((acc, activity) => {
    const date = new Date(activity.created_at).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    
    if (!acc[date]) {
      acc[date] = [];
    }
    acc[date].push(activity);
    return acc;
  }, {} as Record<string, Activity[]>);

  const getOutcomeColor = (outcome?: string) => {
    switch (outcome) {
      case "positive":
        return "bg-green-100 text-green-800 border-green-200";
      case "neutral":
        return "bg-gray-100 text-gray-800 border-gray-200";
      case "negative":
        return "bg-red-100 text-red-800 border-red-200";
      case "follow_up":
        return "bg-blue-100 text-blue-800 border-blue-200";
      default:
        return "bg-gray-100 text-gray-600 border-gray-200";
    }
  };

  const getOutcomeLabel = (outcome?: string) => {
    switch (outcome) {
      case "positive":
        return "Positive";
      case "neutral":
        return "Neutral";
      case "negative":
        return "Negative";
      case "follow_up":
        return "Follow-up Required";
      default:
        return "N/A";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Activity Timeline
        </h2>
        {showCreateForm && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
          >
            {showForm ? "Cancel" : "Log Activity"}
          </button>
        )}
      </div>

      {/* Create Form */}
      {showForm && (
        <form
          onSubmit={handleCreateActivity}
          className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Activity Type
              </label>
              <select
                value={formData.activity_type}
                onChange={(e) => setFormData({ ...formData, activity_type: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              >
                <option value="call">Call</option>
                <option value="email">Email</option>
                <option value="meeting">Meeting</option>
                <option value="note">Note</option>
                <option value="task">Task</option>
                <option value="proposal">Proposal</option>
                <option value="demo">Demo</option>
                <option value="negotiation">Negotiation</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Outcome
              </label>
              <select
                value={formData.outcome}
                onChange={(e) => setFormData({ ...formData, outcome: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="">Select outcome...</option>
                <option value="positive">Positive</option>
                <option value="neutral">Neutral</option>
                <option value="negative">Negative</option>
                <option value="follow_up">Follow-up Required</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Title
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              placeholder="Brief description of the activity"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              rows={3}
              placeholder="Detailed notes about the activity"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Scheduled Date (Optional)
            </label>
            <input
              type="datetime-local"
              value={formData.scheduled_at}
              onChange={(e) => setFormData({ ...formData, scheduled_at: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-6 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
            >
              Create Activity
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search activities..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Filter size={20} className="text-gray-500" />
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="all">All Activities</option>
            <option value="call">Calls</option>
            <option value="email">Emails</option>
            <option value="meeting">Meetings</option>
            <option value="note">Notes</option>
            <option value="task">Tasks</option>
            <option value="proposal">Proposals</option>
            <option value="demo">Demos</option>
          </select>
        </div>
      </div>

      {/* Timeline */}
      <div className="space-y-8">
        {Object.entries(groupedActivities).map(([date, dateActivities]) => (
          <div key={date}>
            <div className="flex items-center mb-4">
              <div className="flex-1 border-t border-gray-300 dark:border-gray-600"></div>
              <div className="px-4 py-1 bg-gray-100 dark:bg-gray-800 rounded-full text-sm font-medium text-gray-700 dark:text-gray-300">
                {date}
              </div>
              <div className="flex-1 border-t border-gray-300 dark:border-gray-600"></div>
            </div>

            <div className="relative pl-8 space-y-6">
              {/* Timeline line */}
              <div className="absolute left-3 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary-500 to-transparent"></div>

              {dateActivities.map((activity, index) => {
                const Icon = activityIcons[activity.activity_type] || MessageSquare;
                const iconColor = activityColors[activity.activity_type] || "text-gray-500";

                return (
                  <div key={activity.id} className="relative">
                    {/* Timeline dot */}
                    <div className={`absolute -left-[29px] mt-1.5 w-6 h-6 rounded-full bg-white dark:bg-gray-800 border-2 border-primary-500 flex items-center justify-center ${iconColor}`}>
                      <Icon size={14} />
                    </div>

                    {/* Activity card */}
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4 hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg bg-gray-100 dark:bg-gray-700 ${iconColor}`}>
                            <Icon size={20} />
                          </div>
                          <div>
                            <h4 className="font-semibold text-gray-900 dark:text-white">
                              {activity.title}
                            </h4>
                            <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                              <User size={14} />
                              <span>{activity.created_by_name || "Unknown User"}</span>
                              <span>•</span>
                              <Clock size={14} />
                              <span>
                                {new Date(activity.created_at).toLocaleTimeString("en-US", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            </div>
                          </div>
                        </div>

                        {activity.outcome && (
                          <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getOutcomeColor(activity.outcome)}`}>
                            {getOutcomeLabel(activity.outcome)}
                          </span>
                        )}
                      </div>

                      {activity.description && (
                        <p className="text-sm text-gray-600 dark:text-gray-300 mt-3 ml-14">
                          {activity.description}
                        </p>
                      )}

                      {activity.completed_at && (
                        <div className="flex items-center gap-2 mt-3 ml-14 text-xs text-green-600 dark:text-green-400">
                          <CheckCircle size={14} />
                          <span>
                            Completed on {new Date(activity.completed_at).toLocaleDateString()}
                          </span>
                        </div>
                      )}

                      {activity.scheduled_at && !activity.completed_at && (
                        <div className="flex items-center gap-2 mt-3 ml-14 text-xs text-blue-600 dark:text-blue-400">
                          <Calendar size={14} />
                          <span>
                            Scheduled for {new Date(activity.scheduled_at).toLocaleString()}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        {filteredActivities.length === 0 && (
          <div className="text-center py-12">
            <MessageSquare className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <p className="text-gray-500 dark:text-gray-400">
              No activities found. Log your first activity to get started!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
