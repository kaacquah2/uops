use sqlx::{sqlite::SqlitePoolOptions, Pool, Sqlite, FromRow};
use std::path::PathBuf;
use serde::{Deserialize, Serialize};

use crate::error::{AppError, AppResult};

pub mod diagnostics;

pub struct Database {
    pub pool: Pool<Sqlite>,
}

#[derive(Debug, Serialize, Deserialize, FromRow)]
pub struct MigrationRecord {
    pub version: String,
    pub applied_at: String,
}

impl Database {
    pub async fn new() -> AppResult<Self> {
        let data_dir = Self::get_data_dir()?;
        std::fs::create_dir_all(&data_dir)
            .map_err(|e| AppError::Internal(format!("Failed to create data directory: {}", e)))?;

        let db_path = data_dir.join("uop.db");
        let db_url = format!("sqlite:{}?mode=rwc", db_path.display());

        let pool = SqlitePoolOptions::new()
            .max_connections(5)
            .after_connect(|conn, _meta| {
                Box::pin(async move {
                    // Enable foreign keys for this connection
                    use sqlx::Executor;
                    conn.execute("PRAGMA foreign_keys = ON").await?;
                    Ok(())
                })
            })
            .connect(&db_url)
            .await?;

        // Run migrations
        Self::run_migrations(&pool).await?;

        Ok(Self { pool })
    }

    fn get_data_dir() -> AppResult<PathBuf> {
        let data_dir = dirs::data_dir()
            .ok_or_else(|| AppError::Internal("Could not determine data directory".to_string()))?
            .join("com.uop.platform");
        Ok(data_dir)
    }

    async fn run_migrations(pool: &Pool<Sqlite>) -> AppResult<()> {
        // Enable foreign keys for all connections in the pool
        sqlx::query("PRAGMA foreign_keys = ON").execute(pool).await?;
        
        // Users and IAM
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                email TEXT UNIQUE NOT NULL,
                full_name TEXT,
                password_hash TEXT NOT NULL,
                mfa_secret TEXT,
                mfa_enabled INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            "#,
        )
        .execute(pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS roles (
                id TEXT PRIMARY KEY,
                name TEXT UNIQUE NOT NULL,
                description TEXT,
                permissions TEXT NOT NULL,
                is_default INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            )
            "#,
        )
        .execute(pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS user_roles (
                user_id TEXT NOT NULL,
                role_id TEXT NOT NULL,
                assigned_at TEXT NOT NULL,
                PRIMARY KEY (user_id, role_id),
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
            )
            "#,
        )
        .execute(pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS devices (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                fingerprint TEXT NOT NULL,
                trust_level INTEGER NOT NULL DEFAULT 0,
                last_seen TEXT NOT NULL,
                created_at TEXT NOT NULL,
                UNIQUE(user_id, fingerprint),
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            "#,
        )
        .execute(pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS audit_logs (
                id TEXT PRIMARY KEY,
                user_id TEXT,
                action TEXT NOT NULL,
                resource TEXT NOT NULL,
                details TEXT,
                timestamp TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Knowledge Module
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS knowledge_items (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                content TEXT NOT NULL,
                type TEXT NOT NULL,
                created_by TEXT NOT NULL,
                tags TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
            )
            "#,
        )
        .execute(pool)
        .await?;

        sqlx::query(
            r#"
            CREATE VIRTUAL TABLE IF NOT EXISTS knowledge_fts USING fts5(
                id UNINDEXED,
                title,
                content,
                tags,
                content=knowledge_items
            )
            "#,
        )
        .execute(pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS knowledge_links (
                from_id TEXT NOT NULL,
                to_id TEXT NOT NULL,
                link_type TEXT NOT NULL,
                created_at TEXT NOT NULL,
                PRIMARY KEY (from_id, to_id),
                FOREIGN KEY (from_id) REFERENCES knowledge_items(id) ON DELETE CASCADE,
                FOREIGN KEY (to_id) REFERENCES knowledge_items(id) ON DELETE CASCADE
            )
            "#,
        )
        .execute(pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS decisions (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                decision TEXT NOT NULL,
                rationale TEXT NOT NULL,
                approver TEXT NOT NULL,
                status TEXT NOT NULL,
                date TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (approver) REFERENCES users(id)
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Asset Module
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS assets (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                type TEXT NOT NULL,
                serial TEXT,
                location TEXT,
                owner TEXT,
                status TEXT NOT NULL,
                purchase_date TEXT,
                purchase_cost REAL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (owner) REFERENCES users(id)
            )
            "#,
        )
        .execute(pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS maintenance_logs (
                id TEXT PRIMARY KEY,
                asset_id TEXT NOT NULL,
                action TEXT NOT NULL,
                performed_by TEXT,
                date TEXT NOT NULL,
                notes TEXT,
                cost REAL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
                FOREIGN KEY (performed_by) REFERENCES users(id)
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Analytics Module
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS dashboards (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                widgets TEXT NOT NULL,
                owner TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (owner) REFERENCES users(id)
            )
            "#,
        )
        .execute(pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS reports (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                query TEXT NOT NULL,
                schedule TEXT,
                owner TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (owner) REFERENCES users(id)
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Compliance Module
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS contracts (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                parties TEXT NOT NULL,
                start_date TEXT NOT NULL,
                end_date TEXT,
                clauses TEXT,
                status TEXT NOT NULL,
                created_by TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (created_by) REFERENCES users(id)
            )
            "#,
        )
        .execute(pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS policies (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                content TEXT NOT NULL,
                effective_date TEXT NOT NULL,
                version INTEGER NOT NULL,
                created_by TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (created_by) REFERENCES users(id)
            )
            "#,
        )
        .execute(pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS compliance_checks (
                id TEXT PRIMARY KEY,
                policy_id TEXT NOT NULL,
                status TEXT NOT NULL,
                last_check TEXT NOT NULL,
                details TEXT,
                FOREIGN KEY (policy_id) REFERENCES policies(id) ON DELETE CASCADE
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Risk Module
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS incidents (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                severity TEXT NOT NULL,
                status TEXT NOT NULL,
                reported_by TEXT NOT NULL,
                assigned_to TEXT,
                timeline TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (reported_by) REFERENCES users(id),
                FOREIGN KEY (assigned_to) REFERENCES users(id)
            )
            "#,
        )
        .execute(pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS risks (
                id TEXT PRIMARY KEY,
                description TEXT NOT NULL,
                category TEXT NOT NULL,
                probability INTEGER NOT NULL,
                impact INTEGER NOT NULL,
                risk_score REAL NOT NULL,
                mitigation TEXT,
                owner TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (owner) REFERENCES users(id)
            )
            "#,
        )
        .execute(pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS response_workflows (
                id TEXT PRIMARY KEY,
                incident_id TEXT NOT NULL,
                steps TEXT NOT NULL,
                current_step INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE CASCADE
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Governance Module
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS classifications (
                id TEXT PRIMARY KEY,
                file_path TEXT NOT NULL,
                sensitivity TEXT NOT NULL,
                tags TEXT,
                scanned_at TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            "#,
        )
        .execute(pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS governance_rules (
                id TEXT PRIMARY KEY,
                rule_type TEXT NOT NULL,
                conditions TEXT NOT NULL,
                actions TEXT NOT NULL,
                enabled INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Sync Engine
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS event_queue (
                id TEXT PRIMARY KEY,
                entity TEXT NOT NULL,
                action TEXT NOT NULL,
                payload TEXT NOT NULL,
                timestamp TEXT NOT NULL,
                synced INTEGER NOT NULL DEFAULT 0
            )
            "#,
        )
        .execute(pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS sync_conflicts (
                id TEXT PRIMARY KEY,
                entity_id TEXT NOT NULL,
                entity_type TEXT NOT NULL,
                local_version TEXT NOT NULL,
                remote_version TEXT NOT NULL,
                resolved INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Sessions
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS sessions (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                device_id TEXT NOT NULL,
                token TEXT UNIQUE NOT NULL,
                expires_at TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Enterprise RBAC Tables
        
        // Departments
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS departments (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                parent_id TEXT,
                manager_id TEXT,
                description TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (parent_id) REFERENCES departments(id) ON DELETE SET NULL,
                FOREIGN KEY (manager_id) REFERENCES users(id) ON DELETE SET NULL
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Teams
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS teams (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                department_id TEXT NOT NULL,
                lead_id TEXT,
                description TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE,
                FOREIGN KEY (lead_id) REFERENCES users(id) ON DELETE SET NULL
            )
            "#,
        )
        .execute(pool)
        .await?;

        // User-Department mapping
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS user_departments (
                user_id TEXT NOT NULL,
                department_id TEXT NOT NULL,
                assigned_at TEXT NOT NULL,
                PRIMARY KEY (user_id, department_id),
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE
            )
            "#,
        )
        .execute(pool)
        .await?;

        // User-Team mapping
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS user_teams (
                user_id TEXT NOT NULL,
                team_id TEXT NOT NULL,
                assigned_at TEXT NOT NULL,
                PRIMARY KEY (user_id, team_id),
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Permissions catalog
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS permissions (
                id TEXT PRIMARY KEY,
                module TEXT NOT NULL,
                resource TEXT NOT NULL,
                action TEXT NOT NULL,
                description TEXT,
                created_at TEXT NOT NULL,
                UNIQUE(module, resource, action)
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Role-Permission mapping (replaces simple JSON in roles table)
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS role_permissions (
                role_id TEXT NOT NULL,
                permission_id TEXT NOT NULL,
                granted INTEGER NOT NULL DEFAULT 1,
                PRIMARY KEY (role_id, permission_id),
                FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
                FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Notifications
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS notifications (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                type TEXT NOT NULL,
                title TEXT NOT NULL,
                message TEXT NOT NULL,
                action_url TEXT,
                read INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Notification preferences
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS notification_preferences (
                user_id TEXT NOT NULL,
                notification_type TEXT NOT NULL,
                enabled INTEGER NOT NULL DEFAULT 1,
                email INTEGER NOT NULL DEFAULT 0,
                in_app INTEGER NOT NULL DEFAULT 1,
                PRIMARY KEY (user_id, notification_type),
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Workflows
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS workflows (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                description TEXT,
                workflow_type TEXT NOT NULL,
                trigger_type TEXT NOT NULL,
                steps TEXT NOT NULL,
                active INTEGER NOT NULL DEFAULT 1,
                created_by TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (created_by) REFERENCES users(id)
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Workflow instances
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS workflow_instances (
                id TEXT PRIMARY KEY,
                workflow_id TEXT NOT NULL,
                status TEXT NOT NULL,
                current_step INTEGER NOT NULL DEFAULT 0,
                context TEXT NOT NULL,
                initiated_by TEXT NOT NULL,
                started_at TEXT NOT NULL,
                completed_at TEXT,
                FOREIGN KEY (workflow_id) REFERENCES workflows(id),
                FOREIGN KEY (initiated_by) REFERENCES users(id)
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Workflow tasks
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS workflow_tasks (
                id TEXT PRIMARY KEY,
                instance_id TEXT NOT NULL,
                step_id TEXT NOT NULL,
                assigned_to TEXT NOT NULL,
                status TEXT NOT NULL,
                action_taken TEXT,
                due_date TEXT,
                completed_at TEXT,
                created_at TEXT NOT NULL,
                FOREIGN KEY (instance_id) REFERENCES workflow_instances(id) ON DELETE CASCADE,
                FOREIGN KEY (assigned_to) REFERENCES users(id)
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Delegations
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS delegations (
                id TEXT PRIMARY KEY,
                from_user_id TEXT NOT NULL,
                to_user_id TEXT NOT NULL,
                permissions TEXT NOT NULL,
                start_date TEXT NOT NULL,
                end_date TEXT NOT NULL,
                active INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL,
                FOREIGN KEY (from_user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (to_user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Custom fields
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS custom_fields (
                id TEXT PRIMARY KEY,
                entity_type TEXT NOT NULL,
                field_name TEXT NOT NULL,
                field_type TEXT NOT NULL,
                options TEXT,
                required INTEGER NOT NULL DEFAULT 0,
                validation_rules TEXT,
                created_at TEXT NOT NULL,
                UNIQUE(entity_type, field_name)
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Custom field values
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS custom_field_values (
                id TEXT PRIMARY KEY,
                field_id TEXT NOT NULL,
                entity_id TEXT NOT NULL,
                value TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (field_id) REFERENCES custom_fields(id) ON DELETE CASCADE
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Activity feed
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS activity_feed (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                entity_type TEXT NOT NULL,
                entity_id TEXT NOT NULL,
                action TEXT NOT NULL,
                description TEXT NOT NULL,
                metadata TEXT,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Comments
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS comments (
                id TEXT PRIMARY KEY,
                entity_type TEXT NOT NULL,
                entity_id TEXT NOT NULL,
                user_id TEXT NOT NULL,
                content TEXT NOT NULL,
                parent_id TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (parent_id) REFERENCES comments(id) ON DELETE CASCADE
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Integrations
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS integrations (
                id TEXT PRIMARY KEY,
                integration_type TEXT NOT NULL,
                name TEXT NOT NULL,
                config TEXT NOT NULL,
                active INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Scheduled reports
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS scheduled_reports (
                id TEXT PRIMARY KEY,
                report_id TEXT NOT NULL,
                schedule TEXT NOT NULL,
                recipients TEXT NOT NULL,
                format TEXT NOT NULL,
                last_run TEXT,
                next_run TEXT NOT NULL,
                active INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL,
                FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Document versions
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS document_versions (
                id TEXT PRIMARY KEY,
                document_id TEXT NOT NULL,
                version_number INTEGER NOT NULL,
                content TEXT NOT NULL,
                created_by TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (document_id) REFERENCES knowledge_items(id) ON DELETE CASCADE,
                FOREIGN KEY (created_by) REFERENCES users(id)
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Templates
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS templates (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                content TEXT NOT NULL,
                category TEXT NOT NULL,
                variables TEXT,
                created_by TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (created_by) REFERENCES users(id)
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Insert default roles if they don't exist
        sqlx::query(
            r#"
            INSERT OR IGNORE INTO roles (id, name, permissions, created_at)
            VALUES 
                ('admin', 'Administrator', '["*"]', datetime('now')),
                ('executive', 'Executive', '["read:*", "approve:major"]', datetime('now')),
                ('manager', 'Manager', '["read:*", "write:department", "approve:*"]', datetime('now')),
                ('supervisor', 'Supervisor', '["read:*", "write:team", "assign:tasks"]', datetime('now')),
                ('analyst', 'Analyst', '["read:*", "write:reports", "export:*"]', datetime('now')),
                ('contributor', 'Contributor', '["read:own", "write:own"]', datetime('now')),
                ('auditor', 'Auditor', '["read:*", "export:audit"]', datetime('now'))
            "#,
        )
        .execute(pool)
        .await?;

        // Insert default permissions
        sqlx::query(
            r#"
            INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at)
            VALUES 
                ('all', '*', '*', '*', 'All permissions', datetime('now')),
                ('knowledge_read', 'knowledge', 'items', 'read', 'Read knowledge items', datetime('now')),
                ('knowledge_write', 'knowledge', 'items', 'write', 'Create/edit knowledge items', datetime('now')),
                ('knowledge_delete', 'knowledge', 'items', 'delete', 'Delete knowledge items', datetime('now')),
                ('assets_read', 'assets', 'items', 'read', 'Read assets', datetime('now')),
                ('assets_write', 'assets', 'items', 'write', 'Create/edit assets', datetime('now')),
                ('assets_delete', 'assets', 'items', 'delete', 'Delete assets', datetime('now')),
                ('analytics_read', 'analytics', 'dashboards', 'read', 'View analytics', datetime('now')),
                ('analytics_write', 'analytics', 'dashboards', 'write', 'Create dashboards', datetime('now')),
                ('compliance_read', 'compliance', 'contracts', 'read', 'Read compliance data', datetime('now')),
                ('compliance_write', 'compliance', 'contracts', 'write', 'Manage compliance', datetime('now')),
                ('risk_read', 'risk', 'incidents', 'read', 'Read risk data', datetime('now')),
                ('risk_write', 'risk', 'incidents', 'write', 'Manage risks', datetime('now')),
                ('governance_read', 'governance', 'rules', 'read', 'Read governance rules', datetime('now')),
                ('governance_write', 'governance', 'rules', 'write', 'Manage governance', datetime('now')),
                ('users_read', 'admin', 'users', 'read', 'View users', datetime('now')),
                ('users_write', 'admin', 'users', 'write', 'Manage users', datetime('now')),
                ('roles_write', 'admin', 'roles', 'write', 'Manage roles', datetime('now')),
                ('audit_export', 'admin', 'audit', 'export', 'Export audit logs', datetime('now')),
                ('workflows_write', 'workflows', 'definitions', 'write', 'Create workflows', datetime('now')),
                ('workflows_execute', 'workflows', 'instances', 'execute', 'Execute workflows', datetime('now')),
                ('approve_minor', 'workflows', 'approvals', 'minor', 'Approve minor items', datetime('now')),
                ('approve_major', 'workflows', 'approvals', 'major', 'Approve major items', datetime('now'))
            "#,
        )
        .execute(pool)
        .await?;

        // Approval system tables (must be created before migration 011)
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS approval_requests (
                id TEXT PRIMARY KEY,
                request_type TEXT NOT NULL,
                reference_id TEXT NOT NULL,
                requester_id TEXT NOT NULL,
                department TEXT NOT NULL,
                amount REAL,
                description TEXT NOT NULL,
                current_approver TEXT,
                status TEXT DEFAULT 'pending',
                workflow_stage TEXT NOT NULL,
                approval_chain TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (requester_id) REFERENCES users(id),
                FOREIGN KEY (current_approver) REFERENCES users(id)
            )
            "#,
        )
        .execute(pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS approval_history (
                id TEXT PRIMARY KEY,
                approval_request_id TEXT NOT NULL,
                approver_id TEXT NOT NULL,
                action TEXT NOT NULL,
                comments TEXT,
                timestamp TEXT NOT NULL,
                FOREIGN KEY (approval_request_id) REFERENCES approval_requests(id) ON DELETE CASCADE,
                FOREIGN KEY (approver_id) REFERENCES users(id)
            )
            "#,
        )
        .execute(pool)
        .await?;

        sqlx::query(
            r#"
            CREATE INDEX IF NOT EXISTS idx_approval_requests_status ON approval_requests(status)
            "#,
        )
        .execute(pool)
        .await?;

        sqlx::query(
            r#"
            CREATE INDEX IF NOT EXISTS idx_approval_requests_approver ON approval_requests(current_approver)
            "#,
        )
        .execute(pool)
        .await?;

        sqlx::query(
            r#"
            CREATE INDEX IF NOT EXISTS idx_approval_history_request ON approval_history(approval_request_id)
            "#,
        )
        .execute(pool)
        .await?;

        // Run corporate department migrations
        Self::run_corporate_migrations(pool).await?;

        Ok(())
    }

    async fn run_corporate_migrations(pool: &Pool<Sqlite>) -> AppResult<()> {
        // Create migration tracking table
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS schema_migrations (
                version TEXT PRIMARY KEY,
                applied_at TEXT NOT NULL
            )
            "#,
        )
        .execute(pool)
        .await?;

        // Check if merged migration has been applied
        let migration_exists: Option<(String,)> = sqlx::query_as(
            "SELECT version FROM schema_migrations WHERE version = 'merged_database_v1'"
        )
        .fetch_optional(pool)
        .await?;

        if migration_exists.is_some() {
            // Migration already applied, skip it
            return Ok(());
        }

        // Helper function to execute multi-statement SQL
        async fn execute_migration(pool: &Pool<Sqlite>, sql: &str, migration_name: &str) -> AppResult<()> {
            // Temporarily disable foreign key constraints during migration
            sqlx::query("PRAGMA foreign_keys = OFF").execute(pool).await?;
            
            // Remove standalone comment lines but keep inline comments
            let cleaned_sql: String = sql
                .lines()
                .filter(|line| {
                    let trimmed = line.trim();
                    !trimmed.is_empty() && !trimmed.starts_with("--")
                })
                .collect::<Vec<&str>>()
                .join("\n");

            // Split by semicolon and filter out empty statements
            let statements: Vec<&str> = cleaned_sql
                .split(';')
                .map(|s| s.trim())
                .filter(|s| !s.is_empty())
                .collect();

            for (idx, statement) in statements.iter().enumerate() {
                // Skip ALTER TABLE ADD COLUMN statements if column already exists
                if statement.contains("ALTER TABLE") && statement.contains("ADD COLUMN") {
                    // Extract table and column names for checking
                    if let Err(e) = sqlx::query(statement).execute(pool).await {
                        // Check if error is due to duplicate column
                        let err_msg = e.to_string().to_lowercase();
                        if err_msg.contains("duplicate column") || err_msg.contains("already exists") {
                            // Column already exists, skip this statement
                            continue;
                        } else {
                            // Other error, propagate it
                            return Err(AppError::Internal(format!(
                                "Migration {} failed at statement {}: {} - Error: {}",
                                migration_name, idx + 1, statement, e
                            )));
                        }
                    }
                } else {
                    // For non-ALTER statements, execute normally
                    sqlx::query(statement).execute(pool).await.map_err(|e| {
                        AppError::Internal(format!(
                            "Migration {} failed at statement {}: {} - Error: {}",
                            migration_name, idx + 1, statement, e
                        ))
                    })?;
                }
            }
            
            // Re-enable foreign key constraints
            sqlx::query("PRAGMA foreign_keys = ON").execute(pool).await?;
            Ok(())
        }

        // Read and execute merged database migration (consolidates migrations 006-016)
        let merged_migration = include_str!("../../migrations/merged_database.sql");
        execute_migration(pool, merged_migration, "merged_database").await?;

        // Mark migration as applied
        sqlx::query(
            "INSERT INTO schema_migrations (version, applied_at) VALUES ('merged_database_v1', datetime('now'))"
        )
        .execute(pool)
        .await?;

        // Check if enterprise leave system migration has been applied
        let enterprise_leave_migration_exists: Option<(String,)> = sqlx::query_as(
            "SELECT version FROM schema_migrations WHERE version = '018_enterprise_leave_system'"
        )
        .fetch_optional(pool)
        .await?;

        if enterprise_leave_migration_exists.is_none() {
            // Apply enterprise leave system migration
            let enterprise_leave_migration = include_str!("../../migrations/018_enterprise_leave_system.sql");
            execute_migration(pool, enterprise_leave_migration, "018_enterprise_leave_system").await?;

            // Mark migration as applied
            sqlx::query(
                "INSERT INTO schema_migrations (version, applied_at) VALUES ('018_enterprise_leave_system', datetime('now'))"
            )
            .execute(pool)
            .await?;

            println!("✅ Applied enterprise leave system migration (018)");
        }

        // Check if devices table fix migration has been applied
        let devices_fix_migration_exists: Option<(String,)> = sqlx::query_as(
            "SELECT version FROM schema_migrations WHERE version = '019_fix_devices_unique_constraint'"
        )
        .fetch_optional(pool)
        .await?;

        if devices_fix_migration_exists.is_none() {
            // Apply devices table fix migration
            let devices_fix_migration = include_str!("../../migrations/019_fix_devices_unique_constraint.sql");
            execute_migration(pool, devices_fix_migration, "019_fix_devices_unique_constraint").await?;

            // Mark migration as applied
            sqlx::query(
                "INSERT INTO schema_migrations (version, applied_at) VALUES ('019_fix_devices_unique_constraint', datetime('now'))"
            )
            .execute(pool)
            .await?;

            println!("✅ Applied devices table fix migration (019)");
        }

        Ok(())
    }

    /// Get list of applied migrations (useful for debugging)
    pub async fn get_applied_migrations(&self) -> AppResult<Vec<MigrationRecord>> {
        let migrations = sqlx::query_as::<_, MigrationRecord>(
            "SELECT version, applied_at FROM schema_migrations ORDER BY applied_at DESC"
        )
        .fetch_all(&self.pool)
        .await?;

        Ok(migrations)
    }
}
