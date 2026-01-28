import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";
import {
  BookOpen,
  Package,
  BarChart3,
  FileText,
  AlertTriangle,
  Shield,
  LogOut,
  Menu,
  X,
  RefreshCw,
  Settings,
  CheckCircle,
  Users,
  DollarSign,
  Wrench,
  TrendingUp,
  Scale,
  Workflow,
  Megaphone,
} from "lucide-react";
import { useState, useEffect } from "react";
import { syncApi } from "../lib/tauri";
import { usePermission } from "../hooks/usePermission";
import NotificationBell from "../components/NotificationBell";
import RoleBadge from "../components/RoleBadge";
import FirstTimeSetup from "../components/FirstTimeSetup";

interface SyncStatus {
  is_online: boolean;
  pending_events: number;
  last_sync: string | null;
  conflicts: number;
}

export default function AppShell() {
  const { user, logout } = useAuthStore();
  const { isAdmin, hasPermission, hasAnyRole } = usePermission();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null);
  const [syncing, setSyncing] = useState(false);

  const modules = [
    { 
      name: "Dashboard", 
      path: "/", 
      icon: BarChart3, 
      permission: null // Always visible
    },
    { 
      name: "Tasks", 
      path: "/tasks", 
      icon: CheckCircle, 
      permission: null // Always visible
    },
    { 
      name: "HR", 
      path: "/hr", 
      icon: Users, 
      permission: "hr:*:read",
      roles: ["hr_manager", "recruiter"]
    },
    { 
      name: "Finance", 
      path: "/finance", 
      icon: DollarSign, 
      permission: "finance:*:read",
      roles: ["finance_manager", "accountant"]
    },
    { 
      name: "IT", 
      path: "/it", 
      icon: Wrench, 
      permission: "it:*:read",
      roles: ["it_manager", "it_support"]
    },
    { 
      name: "Sales", 
      path: "/sales", 
      icon: TrendingUp, 
      permission: "sales:*:read",
      roles: ["sales_manager", "sales_rep"]
    },
    { 
      name: "Legal", 
      path: "/legal", 
      icon: Scale, 
      permission: "legal:*:read",
      roles: ["legal_counsel"]
    },
    { 
      name: "Operations", 
      path: "/operations", 
      icon: Workflow, 
      permission: "operations:*:read",
      roles: ["operations_manager"]
    },
    { 
      name: "Marketing", 
      path: "/marketing", 
      icon: Megaphone, 
      permission: "marketing:*:read",
      roles: ["marketing_manager", "content_creator"]
    },
    { 
      name: "Knowledge", 
      path: "/knowledge", 
      icon: BookOpen, 
      permission: "knowledge:*:read"
    },
    { 
      name: "Assets", 
      path: "/assets", 
      icon: Package, 
      permission: "assets:*:read"
    },
    { 
      name: "Analytics", 
      path: "/analytics", 
      icon: BarChart3, 
      permission: "analytics:*:read",
      roles: ["analyst"]
    },
    { 
      name: "Compliance", 
      path: "/compliance", 
      icon: FileText, 
      permission: "compliance:*:read",
      roles: ["auditor"]
    },
    { 
      name: "Risk", 
      path: "/risk", 
      icon: AlertTriangle, 
      permission: "risk:*:read"
    },
    { 
      name: "Governance", 
      path: "/governance", 
      icon: Shield, 
      permission: "governance:*:read"
    },
  ];

  // Filter modules based on permissions and roles
  const visibleModules = modules.filter(module => {
    // If no permission required, show to everyone (Dashboard, Tasks)
    if (!module.permission && !module.roles) return true;
    
    // For admin users: only show universal modules, NOT department-specific ones
    // Admin should only see Admin section, not HR/Finance/IT/Sales/etc.
    if (isAdmin()) {
      // Don't show modules with specific role requirements to admin
      return false;
    }
    
    // Check if user has required permission
    const hasRequiredPermission = module.permission 
      ? hasPermission(module.permission) 
      : true;
    
    // Check if user has one of the required roles
    const hasRequiredRole = module.roles 
      ? hasAnyRole(module.roles) 
      : true;
    
    // Show if either permission OR role matches
    return hasRequiredPermission || hasRequiredRole;
  });

  const adminModule = { name: "Admin", path: "/admin", icon: Settings };

  useEffect(() => {
    loadSyncStatus();
    const interval = setInterval(loadSyncStatus, 30000); // Update every 30s
    return () => clearInterval(interval);
  }, []);

  const loadSyncStatus = async () => {
    try {
      const status = await syncApi.getSyncStatus();
      setSyncStatus(status as SyncStatus);
    } catch (error) {
      console.error("Failed to load sync status:", error);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const status = await syncApi.syncNow();
      setSyncStatus(status as SyncStatus);
    } catch (error) {
      console.error("Sync failed:", error);
    } finally {
      setSyncing(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-gray-900">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "w-64" : "w-20"
        } bg-white dark:bg-gray-800 shadow-lg transition-all duration-300 flex flex-col`}
      >
        {/* Logo */}
        <div className="h-16 flex items-center justify-between px-4 border-b dark:border-gray-700">
          {sidebarOpen && (
            <h1 className="text-xl font-bold text-primary-600 dark:text-primary-400">
              UOP Platform
            </h1>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-4">
          <ul className="space-y-2">
            {visibleModules.map((module) => {
              const Icon = module.icon;
              const isActive =
                location.pathname === module.path ||
                (module.path !== "/" &&
                  location.pathname.startsWith(module.path));

              return (
                <li key={module.path}>
                  <Link
                    to={module.path}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                      isActive
                        ? "bg-primary-500 text-white"
                        : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                    }`}
                  >
                    <Icon size={20} />
                    {sidebarOpen && <span>{module.name}</span>}
                  </Link>
                </li>
              );
            })}
            
            {/* Admin Module (only for admins) */}
            {isAdmin() && (
              <li key={adminModule.path}>
                <Link
                  to={adminModule.path}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    location.pathname.startsWith(adminModule.path)
                      ? "bg-primary-500 text-white"
                      : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                  }`}
                >
                  <adminModule.icon size={20} />
                  {sidebarOpen && <span>{adminModule.name}</span>}
                </Link>
              </li>
            )}
          </ul>
        </nav>

        {/* User Section */}
        <div className="p-4 border-t dark:border-gray-700">
          {sidebarOpen && (
            <div className="mb-3">
              <p className="font-medium text-gray-900 dark:text-white text-sm mb-2">
                {user?.email}
              </p>
              {user?.roles && user.roles.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {user.roles.slice(0, 3).map((role) => (
                    <RoleBadge key={role} role={role} size="sm" />
                  ))}
                  {user.roles.length > 3 && (
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      +{user.roles.length - 3} more
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-red-500 text-white hover:bg-red-600 transition-colors"
          >
            <LogOut size={18} />
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="h-16 bg-white dark:bg-gray-800 shadow-sm border-b dark:border-gray-700 flex items-center justify-between px-6">
          <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
            {visibleModules.find((m) => m.path === location.pathname)?.name ||
              (location.pathname.startsWith("/admin") ? "Admin" : "Dashboard")}
          </h2>

          <div className="flex items-center gap-4">
            {/* Sync Status */}
            <div className="flex items-center gap-2 text-sm">
              <div
                className={`w-2 h-2 rounded-full ${
                  syncStatus?.is_online ? "bg-green-500" : "bg-red-500"
                }`}
              />
              <span className="text-gray-600 dark:text-gray-400">
                {syncStatus?.is_online ? "Online" : "Offline"}
              </span>
              {syncStatus && syncStatus.pending_events > 0 && (
                <span className="text-yellow-600 dark:text-yellow-400">
                  ({syncStatus.pending_events} pending)
                </span>
              )}
            </div>

            {/* Notification Bell */}
            <NotificationBell />

            {/* Sync Button */}
            <button
              onClick={handleSync}
              disabled={syncing}
              className="p-2 rounded-lg bg-primary-500 text-white hover:bg-primary-600 disabled:opacity-50 transition-colors"
              title="Sync Now"
            >
              <RefreshCw size={18} className={syncing ? "animate-spin" : ""} />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto p-6">
          <Outlet />
        </main>
      </div>

      {/* First-Time Setup Wizard */}
      <FirstTimeSetup />
    </div>
  );
}
