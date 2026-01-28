import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useAuthStore } from "./stores/authStore";
import MobileNavbar from "./components/mobile/MobileNavbar";
import BottomNavigation from "./components/mobile/BottomNavigation";
import PWAInstallPrompt from "./components/mobile/PWAInstallPrompt";
import AppShell from "./layouts/AppShell";
import LoginPage from "./modules/iam/LoginPage";
import RegisterPage from "./modules/iam/RegisterPage";
import ForgotPasswordPage from "./modules/iam/ForgotPasswordPage";
import ResetPasswordPage from "./modules/iam/ResetPasswordPage";
import RequestAccountPage from "./modules/iam/RequestAccountPage";
import DashboardRouter from "./modules/dashboard/DashboardRouter";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";
import KnowledgePage from "./modules/knowledge/KnowledgePage";
import KnowledgeBase from "./modules/knowledge/KnowledgeBase";
import AssetsPage from "./modules/assets/AssetsPage";
import AnalyticsPage from "./modules/analytics/AnalyticsPage";
import DashboardBuilder from "./modules/analytics/DashboardBuilder";
import CompliancePage from "./modules/compliance/CompliancePage";
import ComplianceTracking from "./modules/compliance/ComplianceTracking";
import RiskPage from "./modules/risk/RiskPage";
import RiskManagement from "./modules/risk/RiskManagement";
import GovernancePage from "./modules/governance/GovernancePage";
import AdminDashboard from "./modules/admin/AdminDashboard";
import RoleManagement from "./modules/admin/RoleManagement";
import OrganizationTree from "./modules/admin/OrganizationTree";
import UserManagement from "./modules/admin/UserManagement";
import ReportBuilder from "./modules/reports/ReportBuilder";
import DelegationList from "./modules/delegation/DelegationList";
import IntegrationsConfig from "./modules/admin/IntegrationsConfig";
import MyTasks from "./modules/workflows/MyTasks";
import HRDashboard from "./modules/hr/HRDashboard";
import LeaveRequests from "./modules/hr/LeaveRequests";
import LeaveTypesManager from "./modules/hr/leave/LeaveTypesManager";
import LeaveBalanceDashboard from "./modules/hr/leave/LeaveBalanceDashboard";
import LeaveRequestForm from "./modules/hr/leave/LeaveRequestForm";
import LeaveApprovalQueue from "./modules/hr/leave/LeaveApprovalQueue";
import LeaveCalendar from "./modules/hr/leave/LeaveCalendar";
import LeaveReportsPage from "./modules/hr/leave/LeaveReportsPage";
import PayrollAdjustmentsView from "./modules/finance/PayrollAdjustmentsView";
import StaffingImpactDashboard from "./modules/operations/StaffingImpactDashboard";
import JobPostings from "./modules/hr/JobPostings";
import EmployeeRecords from "./modules/hr/EmployeeRecords";
import PerformanceReviews from "./modules/hr/PerformanceReviews";
import Onboarding from "./modules/hr/Onboarding";
import FinanceDashboard from "./modules/finance/FinanceDashboard";
import ExpenseReports from "./modules/finance/ExpenseReports";
import Budgets from "./modules/finance/Budgets";
import Invoices from "./modules/finance/Invoices";
import BankAccounts from "./modules/finance/BankAccounts";
import BankReconciliation from "./modules/finance/BankReconciliation";
import ITDashboard from "./modules/it/ITDashboard";
import ITTickets from "./modules/it/ITTickets";
import ITAssets from "./modules/it/ITAssets";
import SalesDashboard from "./modules/sales/SalesDashboard";
import Leads from "./modules/sales/Leads";
import Deals from "./modules/sales/Deals";
import SalesActivityPage from "./modules/sales/SalesActivityPage";
import LegalDashboard from "./modules/legal/LegalDashboard";
import Contracts from "./modules/legal/Contracts";
import LegalCasesPage from "./modules/legal/LegalCasesPage";
import OperationsDashboard from "./modules/operations/OperationsDashboard";
import Processes from "./modules/operations/Processes";
import ProcessImprovements from "./modules/operations/ProcessImprovements";
import ProcessManagement from "./modules/operations/ProcessManagement";
import ImprovementTracking from "./modules/operations/ImprovementTracking";
import MarketingDashboard from "./modules/marketing/MarketingDashboard";
import Campaigns from "./modules/marketing/Campaigns";
import MarketingContent from "./modules/marketing/MarketingContent";
import CampaignManagement from "./modules/marketing/CampaignManagement";
import ContentLibrary from "./modules/marketing/ContentLibrary";
import AdminUserManagement from "./modules/iam/AdminUserManagement";
import AdminPasswordResets from "./modules/iam/AdminPasswordResets";
import MyRequestsPage from "./modules/iam/MyRequestsPage";
import ApprovalRulesManager from "./modules/admin/ApprovalRulesManager";
import BulkOperationsManager from "./modules/admin/BulkOperationsManager";
import ManagerApprovals from "./modules/workflows/ManagerApprovals";
import WorkflowSetup from "./pages/admin/WorkflowSetup";

function App() {
  const { isAuthenticated } = useAuthStore();

  return (
    <BrowserRouter
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true,
      }}
    >
      <Routes>
        {!isAuthenticated ? (
          <>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/setup" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/request-account" element={<RequestAccountPage />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </>
        ) : (
          <>
            <Route path="/" element={<AppShell />}>
            <Route index element={<DashboardRouter />} />
            
            {/* Knowledge Module - Protected */}
            <Route path="knowledge" element={
              <ProtectedRoute permission="knowledge:*:read">
                <KnowledgePage />
              </ProtectedRoute>
            } />
            <Route path="knowledge/base" element={
              <ProtectedRoute permission="knowledge:*:read">
                <KnowledgeBase />
              </ProtectedRoute>
            } />
            
            {/* Assets Module - Protected */}
            <Route path="assets" element={
              <ProtectedRoute permission="assets:*:read">
                <AssetsPage />
              </ProtectedRoute>
            } />
            
            {/* Analytics Module - Protected */}
            <Route path="analytics" element={
              <ProtectedRoute permission="analytics:*:read">
                <AnalyticsPage />
              </ProtectedRoute>
            } />
            <Route path="analytics/builder" element={
              <ProtectedRoute permission="analytics:dashboards:write">
                <DashboardBuilder />
              </ProtectedRoute>
            } />
            
            {/* Compliance Module - Protected */}
            <Route path="compliance" element={
              <ProtectedRoute permission="compliance:*:read">
                <CompliancePage />
              </ProtectedRoute>
            } />
            <Route path="compliance/tracking" element={
              <ProtectedRoute permission="compliance:*:read">
                <ComplianceTracking />
              </ProtectedRoute>
            } />
            
            {/* Risk Module - Protected */}
            <Route path="risk" element={
              <ProtectedRoute permission="risk:*:read">
                <RiskPage />
              </ProtectedRoute>
            } />
            <Route path="risk/management" element={
              <ProtectedRoute permission="risk:*:read">
                <RiskManagement />
              </ProtectedRoute>
            } />
            
            {/* Governance Module - Protected */}
            <Route path="governance" element={
              <ProtectedRoute permission="governance:*:read">
                <GovernancePage />
              </ProtectedRoute>
            } />
            
            {/* Admin Module - Role Protected */}
            <Route path="admin" element={
              <ProtectedRoute role="admin">
                <AdminDashboard />
              </ProtectedRoute>
            } />
            <Route path="admin/roles" element={
              <ProtectedRoute role="admin">
                <RoleManagement />
              </ProtectedRoute>
            } />
            <Route path="admin/organization" element={
              <ProtectedRoute role="admin">
                <OrganizationTree />
              </ProtectedRoute>
            } />
            <Route path="admin/users" element={
              <ProtectedRoute role="admin">
                <UserManagement />
              </ProtectedRoute>
            } />
            <Route path="admin/user-management" element={
              <ProtectedRoute role="admin">
                <AdminUserManagement />
              </ProtectedRoute>
            } />
            <Route path="admin/password-resets" element={
              <ProtectedRoute role="admin">
                <AdminPasswordResets />
              </ProtectedRoute>
            } />
            <Route path="admin/approval-rules" element={
              <ProtectedRoute role="admin">
                <ApprovalRulesManager />
              </ProtectedRoute>
            } />
            <Route path="admin/bulk-operations" element={
              <ProtectedRoute role="admin">
                <BulkOperationsManager />
              </ProtectedRoute>
            } />
            <Route path="admin/workflow-setup" element={
              <ProtectedRoute role="admin">
                <WorkflowSetup />
              </ProtectedRoute>
            } />
            <Route path="admin/integrations" element={
              <ProtectedRoute role="admin">
                <IntegrationsConfig />
              </ProtectedRoute>
            } />
            <Route path="admin/reports" element={
              <ProtectedRoute role="admin">
                <ReportBuilder />
              </ProtectedRoute>
            } />
            <Route path="my-requests" element={<MyRequestsPage />} />
            <Route path="manager-approvals" element={<ManagerApprovals />} />
            <Route path="delegations" element={<DelegationList />} />
            <Route path="tasks" element={<MyTasks />} />
            
            {/* HR Module - Protected */}
            <Route path="hr" element={
              <ProtectedRoute permission="hr:*:read">
                <HRDashboard />
              </ProtectedRoute>
            } />
            <Route path="hr/leave" element={
              <ProtectedRoute permission="hr:leave:read">
                <LeaveRequests />
              </ProtectedRoute>
            } />
            <Route path="hr/leave/types" element={
              <ProtectedRoute permission="hr:leave:admin">
                <LeaveTypesManager />
              </ProtectedRoute>
            } />
            <Route path="hr/leave/balances" element={
              <ProtectedRoute permission="hr:leave:read">
                <LeaveBalanceDashboard />
              </ProtectedRoute>
            } />
            <Route path="hr/leave/request" element={
              <ProtectedRoute permission="hr:leave:write">
                <LeaveRequestForm />
              </ProtectedRoute>
            } />
            <Route path="hr/leave/approvals" element={
              <ProtectedRoute permission="hr:leave:approve">
                <LeaveApprovalQueue />
              </ProtectedRoute>
            } />
            <Route path="hr/leave/calendar" element={
              <ProtectedRoute permission="hr:leave:read">
                <LeaveCalendar />
              </ProtectedRoute>
            } />
            <Route path="hr/leave/reports" element={
              <ProtectedRoute permission="hr:reports:read">
                <LeaveReportsPage />
              </ProtectedRoute>
            } />
            <Route path="hr/jobs" element={
              <ProtectedRoute permission="hr:jobs:read">
                <JobPostings />
              </ProtectedRoute>
            } />
            <Route path="hr/employees" element={
              <ProtectedRoute permission="hr:employees:read">
                <EmployeeRecords />
              </ProtectedRoute>
            } />
            <Route path="hr/reviews" element={
              <ProtectedRoute permission="hr:reviews:read">
                <PerformanceReviews />
              </ProtectedRoute>
            } />
            <Route path="hr/onboarding" element={
              <ProtectedRoute permission="hr:onboarding:read">
                <Onboarding />
              </ProtectedRoute>
            } />
            
            {/* Finance Module - Protected */}
            <Route path="finance" element={
              <ProtectedRoute permission="finance:*:read">
                <FinanceDashboard />
              </ProtectedRoute>
            } />
            <Route path="finance/expenses" element={
              <ProtectedRoute permission="finance:expenses:read">
                <ExpenseReports />
              </ProtectedRoute>
            } />
            <Route path="finance/budgets" element={
              <ProtectedRoute permission="finance:budgets:read">
                <Budgets />
              </ProtectedRoute>
            } />
            <Route path="finance/invoices" element={
              <ProtectedRoute permission="finance:invoices:read">
                <Invoices />
              </ProtectedRoute>
            } />
            <Route path="finance/bank-accounts" element={
              <ProtectedRoute permission="finance:banking:read">
                <BankAccounts />
              </ProtectedRoute>
            } />
            <Route path="finance/reconciliation" element={
              <ProtectedRoute permission="finance:banking:read">
                <BankReconciliation />
              </ProtectedRoute>
            } />
            <Route path="finance/payroll-adjustments" element={
              <ProtectedRoute permission="finance:payroll:read">
                <PayrollAdjustmentsView />
              </ProtectedRoute>
            } />
            
            {/* IT Module - Protected */}
            <Route path="it" element={
              <ProtectedRoute permission="it:*:read">
                <ITDashboard />
              </ProtectedRoute>
            } />
            <Route path="it/tickets" element={
              <ProtectedRoute permission="it:tickets:read">
                <ITTickets />
              </ProtectedRoute>
            } />
            <Route path="it/assets" element={
              <ProtectedRoute permission="it:assets:read">
                <ITAssets />
              </ProtectedRoute>
            } />
            
            {/* Sales Module - Protected */}
            <Route path="sales" element={
              <ProtectedRoute permission="sales:*:read">
                <SalesDashboard />
              </ProtectedRoute>
            } />
            <Route path="sales/leads" element={
              <ProtectedRoute permission="sales:leads:read">
                <Leads />
              </ProtectedRoute>
            } />
            <Route path="sales/deals" element={
              <ProtectedRoute permission="sales:deals:read">
                <Deals />
              </ProtectedRoute>
            } />
            <Route path="sales/activity/:type/:id" element={
              <ProtectedRoute permission="sales:*:read">
                <SalesActivityPage />
              </ProtectedRoute>
            } />
            
            {/* Legal Module - Protected */}
            <Route path="legal" element={
              <ProtectedRoute permission="legal:*:read">
                <LegalDashboard />
              </ProtectedRoute>
            } />
            <Route path="legal/contracts" element={
              <ProtectedRoute permission="legal:contracts:read">
                <Contracts />
              </ProtectedRoute>
            } />
            <Route path="legal/cases" element={
              <ProtectedRoute permission="legal:cases:read">
                <LegalCasesPage />
              </ProtectedRoute>
            } />
            
            {/* Operations Module - Protected */}
            <Route path="operations" element={
              <ProtectedRoute permission="operations:*:read">
                <OperationsDashboard />
              </ProtectedRoute>
            } />
            <Route path="operations/processes" element={
              <ProtectedRoute permission="operations:processes:read">
                <Processes />
              </ProtectedRoute>
            } />
            <Route path="operations/improvements" element={
              <ProtectedRoute permission="operations:improvements:read">
                <ProcessImprovements />
              </ProtectedRoute>
            } />
            <Route path="operations/management" element={
              <ProtectedRoute permission="operations:processes:read">
                <ProcessManagement />
              </ProtectedRoute>
            } />
            <Route path="operations/tracking" element={
              <ProtectedRoute permission="operations:improvements:read">
                <ImprovementTracking />
              </ProtectedRoute>
            } />
            <Route path="operations/staffing-impact" element={
              <ProtectedRoute permission="operations:staffing:read">
                <StaffingImpactDashboard />
              </ProtectedRoute>
            } />
            
            {/* Marketing Module - Protected */}
            <Route path="marketing" element={
              <ProtectedRoute permission="marketing:*:read">
                <MarketingDashboard />
              </ProtectedRoute>
            } />
            <Route path="marketing/campaigns" element={
              <ProtectedRoute permission="marketing:campaigns:read">
                <Campaigns />
              </ProtectedRoute>
            } />
            <Route path="marketing/content" element={
              <ProtectedRoute permission="marketing:content:read">
                <MarketingContent />
              </ProtectedRoute>
            } />
            <Route path="marketing/campaign-management" element={
              <ProtectedRoute permission="marketing:campaigns:read">
                <CampaignManagement />
              </ProtectedRoute>
            } />
            <Route path="marketing/library" element={
              <ProtectedRoute permission="marketing:content:read">
                <ContentLibrary />
              </ProtectedRoute>
            } />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
          </>
        )}
      </Routes>
      {isAuthenticated && (
        <>
          <MobileNavbar />
          <BottomNavigation />
          <PWAInstallPrompt />
        </>
      )}
      <ToastContainer theme="dark" />
    </BrowserRouter>
  );
}

export default App;
