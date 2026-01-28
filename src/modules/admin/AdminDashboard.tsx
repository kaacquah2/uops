import { Link } from "react-router-dom";
import { Shield, Users, Building2, Settings, FileText, Activity, BarChart3, Link as LinkIcon, Key, GitBranch, Zap } from "lucide-react";
import { usePermission } from "../../hooks/usePermission";
import { useEffect, useState } from "react";
import { statsApi } from "../../lib/tauri";
import { useAuthStore } from "../../stores/authStore";

interface SystemStats {
  total_users: number;
  total_departments: number;
  total_teams: number;
  active_roles: number;
  total_knowledge_items: number;
  total_assets: number;
  pending_workflows: number;
  active_delegations: number;
}

export default function AdminDashboard() {
  const { isAdmin } = usePermission();
  const { token } = useAuthStore();
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    if (!token) return;
    try {
      const data = await statsApi.getSystemStats(token);
      setStats(data as SystemStats);
    } catch (error) {
      console.error("Failed to load system stats:", error);
    } finally {
      setLoading(false);
    }
  };

  if (!isAdmin()) {
    return (
      <div className="text-center py-12">
        <Shield className="mx-auto h-12 w-12 text-gray-400" />
        <h2 className="mt-4 text-lg font-medium text-gray-900 dark:text-white">
          Access Denied
        </h2>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          You don't have administrator permissions.
        </p>
      </div>
    );
  }

  const adminSections = [
    {
      title: "User Management",
      description: "Manage users and their assignments",
      icon: Users,
      path: "/admin/users",
      color: "bg-purple-500",
    },
    {
      title: "Role Management",
      description: "Manage user roles and permissions",
      icon: Shield,
      path: "/admin/roles",
      color: "bg-blue-500",
    },
    {
      title: "Password Resets",
      description: "Approve and manage password resets",
      icon: Key,
      path: "/admin/password-resets",
      color: "bg-pink-500",
    },
    {
      title: "Organization Structure",
      description: "Manage departments and teams",
      icon: Building2,
      path: "/admin/organization",
      color: "bg-green-500",
    },
    {
      title: "Workflow Setup",
      description: "Configure approval workflows",
      icon: GitBranch,
      path: "/admin/workflow-setup",
      color: "bg-violet-500",
    },
    {
      title: "Bulk Operations",
      description: "Perform bulk user and data operations",
      icon: Zap,
      path: "/admin/bulk-operations",
      color: "bg-yellow-500",
    },
    {
      title: "Integrations",
      description: "Configure external integrations",
      icon: LinkIcon,
      path: "/admin/integrations",
      color: "bg-indigo-500",
    },
    {
      title: "Report Builder",
      description: "Build and export custom reports",
      icon: BarChart3,
      path: "/admin/reports",
      color: "bg-cyan-500",
    },
    {
      title: "Audit Logs",
      description: "View system audit logs",
      icon: FileText,
      path: "/admin/audit",
      color: "bg-red-500",
    },
    {
      title: "System Settings",
      description: "Configure system-wide settings",
      icon: Settings,
      path: "/admin/settings",
      color: "bg-orange-500",
    },
    {
      title: "Activity Monitor",
      description: "Monitor system activity",
      icon: Activity,
      path: "/admin/activity",
      color: "bg-teal-500",
    },
    {
      title: "Approval Rules",
      description: "Configure approval rules and policies",
      icon: Shield,
      path: "/admin/approval-rules",
      color: "bg-slate-500",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Administration
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            System management and configuration center
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
          <Shield className="text-blue-600 dark:text-blue-400" size={20} />
          <span className="text-sm font-medium text-blue-900 dark:text-blue-100">
            Administrator Access
          </span>
        </div>
      </div>

      {/* Admin Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {adminSections.map((section) => {
          const Icon = section.icon;
          return (
            <Link
              key={section.path}
              to={section.path}
              className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-start gap-4">
                <div className={`${section.color} p-3 rounded-lg`}>
                  <Icon className="text-white" size={24} />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                    {section.title}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {section.description}
                  </p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Quick Stats */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
          System Overview
        </h2>
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
              <div className="text-sm text-gray-600 dark:text-gray-400">Total Users</div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {stats?.total_users || 0}
              </div>
            </div>
            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
              <div className="text-sm text-gray-600 dark:text-gray-400">Departments</div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {stats?.total_departments || 0}
              </div>
            </div>
            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
              <div className="text-sm text-gray-600 dark:text-gray-400">Teams</div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {stats?.total_teams || 0}
              </div>
            </div>
            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
              <div className="text-sm text-gray-600 dark:text-gray-400">Active Roles</div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {stats?.active_roles || 0}
              </div>
            </div>
          </div>
        )}

        {/* Additional Stats */}
        {!loading && stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
              <div className="text-sm text-gray-600 dark:text-gray-400">Knowledge Items</div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {stats.total_knowledge_items}
              </div>
            </div>
            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
              <div className="text-sm text-gray-600 dark:text-gray-400">Assets</div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {stats.total_assets}
              </div>
            </div>
            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
              <div className="text-sm text-gray-600 dark:text-gray-400">Active Workflows</div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {stats.pending_workflows}
              </div>
            </div>
            <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
              <div className="text-sm text-gray-600 dark:text-gray-400">Active Delegations</div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                {stats.active_delegations}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
