import { useAuthStore } from "../../stores/authStore";
import ExecutiveDashboard from "../dashboards/ExecutiveDashboard";
import ManagerDashboard from "../dashboards/ManagerDashboard";
import SupervisorDashboard from "../dashboards/SupervisorDashboard";
import AnalystDashboard from "../dashboards/AnalystDashboard";
import ContributorDashboard from "../dashboards/ContributorDashboard";
import AuditorDashboard from "../dashboards/AuditorDashboard";
import HRDashboard from "../hr/HRDashboard";
import FinanceDashboard from "../finance/FinanceDashboard";
import ITDashboard from "../it/ITDashboard";
import SalesDashboard from "../sales/SalesDashboard";
import LegalDashboard from "../legal/LegalDashboard";
import OperationsDashboard from "../operations/OperationsDashboard";
import MarketingDashboard from "../marketing/MarketingDashboard";
import AdminDashboard from "../admin/AdminDashboard";
import Dashboard from "./Dashboard"; // Default dashboard

export default function DashboardRouter() {
  const { user } = useAuthStore();

  if (!user || !user.roles || user.roles.length === 0) {
    return <Dashboard />;
  }

  // Priority order for dashboard selection
  const rolePriority = [
    "executive",
    "admin",
    "manager",
    // Department managers
    "hr_manager",
    "finance_manager",
    "it_manager",
    "sales_manager",
    "marketing_manager",
    "operations_manager",
    "legal_counsel",
    // Department specialists
    "recruiter",
    "accountant",
    "it_support",
    "sales_rep",
    "content_creator",
    // General roles
    "supervisor",
    "analyst",
    "auditor",
    "contributor",
  ];

  // Find the highest priority role the user has
  for (const role of rolePriority) {
    if (user.roles.includes(role)) {
      switch (role) {
        case "executive":
          return <ExecutiveDashboard />;
        case "admin":
          return <AdminDashboard />; // Admin-specific dashboard
        case "manager":
          return <ManagerDashboard />;
        case "hr_manager":
        case "recruiter":
          return <HRDashboard />;
        case "finance_manager":
        case "accountant":
          return <FinanceDashboard />;
        case "it_manager":
        case "it_support":
          return <ITDashboard />;
        case "sales_manager":
        case "sales_rep":
          return <SalesDashboard />;
        case "legal_counsel":
        case "paralegal":
          return <LegalDashboard />;
        case "operations_manager":
        case "process_analyst":
          return <OperationsDashboard />;
        case "marketing_manager":
        case "content_creator":
          return <MarketingDashboard />;
        case "supervisor":
          return <SupervisorDashboard />;
        case "analyst":
          return <AnalystDashboard />;
        case "auditor":
          return <AuditorDashboard />;
        case "contributor":
          return <ContributorDashboard />;
      }
    }
  }

  // Fallback to default dashboard
  return <Dashboard />;
}
