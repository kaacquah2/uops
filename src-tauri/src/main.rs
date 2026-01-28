// Prevents additional console window on Windows in release
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod api;
pub mod audit; // Comprehensive Audit Logging
pub mod auth;
pub mod banking; // Banking System (Mock + Reconciliation)
pub mod budget_controls; // Budget Controls & Encumbrances
pub mod cache; // In-memory caching with TTL
mod crypto;
pub mod db;
mod error;
pub mod integrations;
pub mod middleware;
pub mod modules;
pub mod notifications;
pub mod pagination; // Pagination utilities
pub mod permissions;
pub mod reports;
pub mod security; // Security Hardening (Rate Limiting, CSRF, XSS Prevention)
pub mod sod; // Segregation of Duties
pub mod sync;
pub mod transactions; // Database Transactions & Atomicity
pub mod workflows;
pub mod jobs; // Background Jobs
use db::Database;
use std::sync::Arc;
use tokio::sync::Mutex;

pub struct AppState {
    pub db: Arc<Mutex<Database>>,
    pub cache: Arc<cache::CacheManager>,
    pub banking_service: Arc<Mutex<banking::BankingService>>,
    pub reconciliation_service: Arc<Mutex<banking::reconciliation::ReconciliationService>>,
}

// Admin command to view applied migrations
#[tauri::command]
async fn get_applied_migrations(
    state: tauri::State<'_, AppState>,
) -> Result<Vec<db::MigrationRecord>, String> {
    let db = state.db.lock().await;
    db.get_applied_migrations()
        .await
        .map_err(|e| e.to_string())
}

// Admin command to run database diagnostics
#[tauri::command]
async fn run_database_diagnostics(
    state: tauri::State<'_, AppState>,
) -> Result<db::diagnostics::DatabaseDiagnostics, String> {
    let db = state.db.lock().await;
    db::diagnostics::run_database_diagnostics(&db.pool)
        .await
        .map_err(|e| e.to_string())
}

#[tokio::main]
async fn main() {
    // Initialize database
    let db = Database::new().await.expect("Failed to initialize database");
    
    // Initialize cache manager
    let cache = Arc::new(cache::CacheManager::new());
    
    // Spawn cache cleanup task (runs every 10 minutes)
    let cache_clone = cache.clone();
    tokio::spawn(async move {
        loop {
            tokio::time::sleep(tokio::time::Duration::from_secs(600)).await;
            cache_clone.cleanup_all().await;
        }
    });
    
    // Initialize banking services
    let banking_service = banking::BankingService::new_with_mock(db.pool.clone()).await;
    let reconciliation_service = banking::reconciliation::ReconciliationService::new(db.pool.clone());
    
    let app_state = AppState {
        db: Arc::new(Mutex::new(db)),
        cache,
        banking_service: Arc::new(Mutex::new(banking_service)),
        reconciliation_service: Arc::new(Mutex::new(reconciliation_service)),
    };

    // Start background jobs for leave management
    let job_scheduler = jobs::JobScheduler::new(app_state.db.lock().await.pool.clone());
    tokio::spawn(async move {
        job_scheduler.start().await;
    });

    tauri::Builder::default()
        .manage(app_state)
        .invoke_handler(tauri::generate_handler![
            // Database admin commands
            get_applied_migrations,
            run_database_diagnostics,
            // Auth commands
            auth::login_user,
            auth::verify_mfa,
            auth::setup_mfa,
            auth::check_device_trust,
            auth::logout_user,
            // Admin-only user management
            auth::admin_create_user,
            // Password reset system (admin-controlled)
            auth::request_password_reset,
            auth::admin_list_password_reset_requests,
            auth::admin_approve_password_reset,
            auth::admin_reject_password_reset,
            auth::complete_password_reset,
            // Account creation requests
            auth::submit_account_creation_request,
            auth::admin_list_account_creation_requests,
            // Request tracking (self-service portal)
            modules::request_tracking::get_my_requests,
            modules::request_tracking::cancel_request,
            modules::request_tracking::get_request_history,
            // Approval rules engine
            modules::approval_rules::create_approval_rule,
            modules::approval_rules::get_approval_rules,
            modules::approval_rules::update_approval_rule,
            modules::approval_rules::delete_approval_rule,
            // Bulk operations
            modules::bulk_operations::bulk_create_users,
            modules::bulk_operations::bulk_assign_roles,
            modules::bulk_operations::bulk_password_reset,
            modules::bulk_operations::get_bulk_operations,
            // Manager approvals
            modules::manager_approvals::get_my_manager_approvals,
            modules::manager_approvals::manager_approve_request,
            modules::manager_approvals::manager_reject_request,
            modules::manager_approvals::assign_manager_to_user,
            // Setup commands
            auth::setup::check_setup_status,
            auth::setup::complete_initial_setup,
            auth::setup::create_initial_admin_user,
            auth::setup::seed_demo_users,
            // Knowledge commands
            modules::knowledge::create_knowledge_item,
            modules::knowledge::get_knowledge_items,
            modules::knowledge::update_knowledge_item,
            modules::knowledge::delete_knowledge_item,
            modules::knowledge::search_knowledge,
            modules::knowledge::create_decision,
            modules::knowledge::get_decisions,
            // Asset commands
            modules::assets::create_asset,
            modules::assets::get_assets,
            modules::assets::update_asset,
            modules::assets::delete_asset,
            modules::assets::add_maintenance_log,
            modules::assets::get_maintenance_logs,
            // Advanced Analytics (Interactive Dashboards & Predictive)
            modules::analytics::execute_analytics_query,
            modules::analytics::get_revenue_analytics,
            modules::analytics::get_expense_analytics,
            modules::analytics::get_headcount_analytics,
            modules::analytics::drill_down_analytics,
            modules::analytics::predict_trend,
            // Compliance commands
            modules::compliance::create_compliance_contract,
            modules::compliance::get_compliance_contracts,
            modules::compliance::update_contract,
            modules::compliance::create_policy,
            modules::compliance::get_policies,
            modules::compliance::check_compliance,
            // Risk commands
            modules::risk::create_incident,
            modules::risk::get_incidents,
            modules::risk::update_incident,
            modules::risk::create_risk,
            modules::risk::get_risks,
            modules::risk::calculate_risk_score,
            // Governance commands
            modules::governance::scan_files,
            modules::governance::classify_file,
            modules::governance::get_classifications,
            modules::governance::create_rule,
            modules::governance::get_rules,
            // Sync commands
            sync::sync_now,
            sync::get_sync_status,
            sync::resolve_conflict,
            sync::get_conflicts,
            // Enterprise commands
            modules::enterprise::check_license,
            modules::enterprise::export_audit_logs,
            modules::enterprise::get_tenant_stats,
            modules::enterprise::configure_sso,
            modules::enterprise::get_sla_metrics,
            // Role management commands
            modules::roles::create_role,
            modules::roles::get_roles,
            modules::roles::update_role,
            modules::roles::delete_role,
            modules::roles::assign_role_to_user,
            modules::roles::remove_role_from_user,
            modules::roles::get_available_permissions,
            // Organization commands
            modules::organization::create_department,
            modules::organization::get_departments,
            modules::organization::update_department,
            modules::organization::delete_department,
            modules::organization::assign_user_to_department,
            modules::organization::create_team,
            modules::organization::get_teams,
            modules::organization::update_team,
            modules::organization::delete_team,
            modules::organization::assign_user_to_team,
            modules::organization::get_department_users,
            modules::organization::get_team_users,
            // User management commands
            modules::users::get_all_users,
            modules::users::get_user_profile,
            // Statistics commands
            modules::stats::get_system_stats,
            modules::stats::get_user_stats,
            modules::stats::get_department_stats,
            modules::stats::get_team_stats,
            modules::stats::get_all_department_stats,
            modules::stats::get_department_team_stats,
            modules::stats::get_kpis,
            // HR commands
            modules::hr::create_job_posting,
            modules::hr::get_job_postings,
            modules::hr::create_leave_request,
            modules::hr::get_leave_requests,
            modules::hr::approve_leave_request,
            modules::hr::approve_leave_by_manager,
            modules::hr::approve_leave_by_hr,
            modules::hr::approve_leave_by_finance,
            modules::hr::reject_leave_request,
            // Enterprise Leave Management Commands
            modules::hr_leave::create_leave_type,
            modules::hr_leave::get_leave_types,
            modules::hr_leave::update_leave_type,
            modules::hr_leave::deactivate_leave_type,
            modules::hr_leave::get_my_leave_balances,
            modules::hr_leave::get_employee_leave_balances,
            modules::hr_leave::calculate_leave_entitlement,
            modules::hr_leave::adjust_leave_balance,
            modules::hr_leave::create_leave_request_v2,
            modules::hr_leave::get_leave_requests_v2,
            modules::hr_leave::get_leave_request_details,
            modules::hr_leave::withdraw_leave_request,
            modules::hr_leave::approve_by_operations,
            modules::hr_leave::get_pending_approvals_by_stage,
            modules::hr_leave::check_leave_overlap,
            modules::hr_leave::get_leave_calendar,
            modules::hr_leave::get_team_leave_calendar,
            modules::hr_leave::calculate_payroll_impact,
            modules::hr_leave::get_pending_payroll_adjustments,
            modules::hr_leave::mark_payroll_processed,
            modules::hr_leave::get_leave_summary_report,
            modules::hr_leave::upload_leave_document,
            modules::hr_leave::get_leave_documents,
            modules::hr_leave::delete_leave_document,
            modules::hr_leave::download_leave_document,
            // Finance commands
            modules::finance::create_expense_report,
            modules::finance::get_expense_reports,
            modules::finance::submit_expense_report,
            modules::finance::approve_expense,
            modules::finance::reject_expense,
            modules::finance::create_budget,
            modules::finance::get_budgets,
            modules::finance::create_invoice,
            modules::finance::get_invoices,
            modules::finance::mark_invoice_paid,
            modules::finance::create_fund_request,
            modules::finance::get_fund_requests,
            modules::finance::approve_fund_request_manager,
            modules::finance::approve_fund_request_finance,
            modules::finance::reject_fund_request,
            modules::finance::create_payment,
            modules::finance::get_payments,
            modules::finance::approve_payment,
            modules::finance::process_payment,
            modules::finance::create_bank_reconciliation,
            modules::finance::get_bank_reconciliations,
            modules::finance::add_bank_transaction,
            modules::finance::match_bank_transaction,
            modules::finance::complete_bank_reconciliation,
            // IT commands
            modules::it::create_it_ticket,
            modules::it::get_it_tickets,
            modules::it::assign_it_ticket,
            modules::it::resolve_it_ticket,
            modules::it::create_it_asset,
            modules::it::get_it_assets,
            modules::it::assign_asset,
            modules::it::unassign_asset,
            modules::it::mark_asset_maintenance,
            modules::it::mark_asset_faulty,
            modules::it::return_asset_to_service,
            modules::it::retire_asset,
            modules::it::update_asset_location,
            modules::it::get_asset_history,
            // Sales commands
            modules::sales::create_lead,
            modules::sales::get_leads,
            modules::sales::create_deal,
            modules::sales::get_deals,
            modules::sales::update_deal_stage,
            // Legal commands
            modules::legal::create_contract,
            modules::legal::get_contracts,
            modules::legal::update_contract_status,
            modules::legal::delete_contract,
            modules::legal::create_legal_case,
            modules::legal::get_legal_cases,
            modules::legal::update_legal_case,
            modules::legal::close_legal_case,
            // Operations commands
            modules::operations::create_process,
            modules::operations::get_processes,
            modules::operations::update_process,
            modules::operations::activate_process,
            modules::operations::deprecate_process,
            modules::operations::create_process_improvement,
            modules::operations::get_process_improvements,
            modules::operations::approve_process_improvement,
            modules::operations::reject_process_improvement,
            modules::operations::implement_process_improvement,
            // Marketing commands
            modules::marketing::create_campaign,
            modules::marketing::get_campaigns,
            modules::marketing::update_campaign_status,
            modules::marketing::delete_campaign,
            modules::marketing::add_campaign_metrics,
            modules::marketing::get_campaign_metrics,
            modules::marketing::create_marketing_content,
            modules::marketing::get_marketing_content,
            modules::marketing::publish_marketing_content,
            modules::marketing::update_marketing_content,
            modules::marketing::delete_marketing_content,
            // Activity feed commands
            modules::activity::create_activity,
            modules::activity::get_activity_feed,
            modules::activity::create_comment,
            modules::activity::get_comments,
            modules::activity::update_comment,
            modules::activity::delete_comment,
            // Custom fields commands
            modules::custom_fields::create_custom_field,
            modules::custom_fields::get_custom_fields,
            modules::custom_fields::delete_custom_field,
            modules::custom_fields::set_custom_field_value,
            modules::custom_fields::get_custom_field_values,
            // Bulk operations commands
            modules::bulk::bulk_update_knowledge,
            modules::bulk::bulk_delete,
            modules::bulk::export_to_csv,
            modules::bulk::import_from_csv,
            // Delegation commands
            modules::delegation::create_delegation,
            modules::delegation::get_my_delegations,
            modules::delegation::get_active_delegations_to_me,
            modules::delegation::revoke_delegation,
            // Document management commands
            modules::documents::create_document_version,
            modules::documents::get_document_versions,
            modules::documents::restore_document_version,
            modules::documents::create_template,
            modules::documents::get_templates,
            modules::documents::create_from_template,
            modules::documents::delete_template,
            // Notification commands
            notifications::get_notifications,
            notifications::mark_notification_read,
            notifications::mark_all_notifications_read,
            notifications::get_unread_notification_count,
            // Integration commands
            integrations::create_integration,
            integrations::get_integrations,
            integrations::update_integration,
            integrations::delete_integration,
            integrations::test_integration,
            // Report commands
            reports::execute_report_query,
            reports::export_report_to_csv,
            reports::create_scheduled_report,
            reports::get_scheduled_reports,
            // Workflow commands
            workflows::create_workflow,
            workflows::get_workflows,
            workflows::start_workflow_instance,
            workflows::get_my_workflow_tasks,
            workflows::complete_workflow_task,
            workflows::get_workflow_instances,
            // Approval commands
            modules::approvals::create_approval_request,
            modules::approvals::get_pending_approvals,
            modules::approvals::approve_request,
            modules::approvals::reject_request,
            modules::approvals::get_approval_history,
            modules::approvals::get_my_approval_requests,
            // Workflow setup commands
            modules::workflow_setup::get_manager_relationships,
            modules::workflow_setup::assign_manager,
            modules::workflow_setup::bulk_assign_manager,
            modules::workflow_setup::get_organization_role_holders,
            modules::workflow_setup::assign_organization_role_holder,
            modules::workflow_setup::remove_organization_role_holder,
            modules::workflow_setup::toggle_organization_role_holder,
            modules::workflow_setup::check_workflow_setup_status,
            modules::workflow_setup::get_potential_managers,
            modules::workflow_setup::get_potential_role_holders,
            // Banking commands
            banking::commands::banking_create_account,
            banking::commands::banking_get_account,
            banking::commands::banking_get_all_accounts,
            banking::commands::banking_get_balance,
            banking::commands::banking_transfer,
            banking::commands::banking_get_transactions,
            banking::commands::banking_get_statement,
            banking::commands::banking_reverse_transaction,
            // Reconciliation commands
            banking::commands::reconciliation_run,
            banking::commands::reconciliation_get_report,
            banking::commands::reconciliation_get_reports_for_account,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
