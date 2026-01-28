import { useEffect, useState } from "react";
import { Activity as ActivityIcon, MessageSquare, Clock } from "lucide-react";
import { useAuthStore } from "../stores/authStore";

interface Activity {
  id: string;
  user_id: string;
  user_email: string;
  entity_type: string;
  entity_id: string;
  action: string;
  description: string;
  metadata: string | null;
  created_at: string;
}

interface ActivityFeedProps {
  entityType?: string;
  entityId?: string;
  limit?: number;
}

export default function ActivityFeed({
  entityType,
  entityId,
  limit = 20,
}: ActivityFeedProps) {
  const { token } = useAuthStore();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadActivities();
  }, [entityType, entityId]);

  const loadActivities = async () => {
    try {
      const { invoke } = await import("@tauri-apps/api/tauri");
      const data = await invoke("get_activity_feed", {
        entityType,
        entityId,
        limit,
        offset: 0,
        token,
      });
      setActivities(data as Activity[]);
    } catch (error) {
      console.error("Failed to load activity feed:", error);
    } finally {
      setLoading(false);
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case "create":
        return "text-green-600 dark:text-green-400";
      case "update":
        return "text-blue-600 dark:text-blue-400";
      case "delete":
        return "text-red-600 dark:text-red-400";
      case "comment":
        return "text-purple-600 dark:text-purple-400";
      default:
        return "text-gray-600 dark:text-gray-400";
    }
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case "comment":
        return <MessageSquare size={16} />;
      default:
        return <ActivityIcon size={16} />;
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500 dark:text-gray-400">
        <ActivityIcon className="mx-auto h-12 w-12 mb-2 opacity-50" />
        <p>No activity yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {activities.map((activity) => (
        <div
          key={activity.id}
          className="flex gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700"
        >
          <div className={`mt-1 ${getActionColor(activity.action)}`}>
            {getActionIcon(activity.action)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-gray-900 dark:text-white">
              <span className="font-medium">{activity.user_email}</span>
              <span className="text-gray-600 dark:text-gray-400 ml-1">
                {activity.description}
              </span>
            </p>
            <div className="flex items-center gap-2 mt-1">
              <Clock size={12} className="text-gray-400" />
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {formatTimestamp(activity.created_at)}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
