// Comprehensive Audit Logging Module
// Logs all critical corporate actions for compliance and security

use serde::{Deserialize, Serialize};
use sqlx::{Pool, Row, Sqlite};
use uuid::Uuid;

use crate::error::AppResult;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AuditLog {
    pub id: String,
    pub user_id: Option<String>,
    pub action: String,
    pub resource: String,
    pub before_value: Option<String>,
    pub after_value: Option<String>,
    pub details: Option<String>,
    pub severity: String,
    pub timestamp: String,
    pub session_id: Option<String>,
    pub ip_address: Option<String>,
    pub module: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ComplianceEvent {
    pub id: String,
    pub event_type: String,
    pub severity: String,
    pub user_id: Option<String>,
    pub resource_type: Option<String>,
    pub resource_id: Option<String>,
    pub description: String,
    pub violated_policy: Option<String>,
    pub auto_blocked: bool,
    pub timestamp: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct SensitiveAction {
    pub id: String,
    pub user_id: String,
    pub action_type: String,
    pub target_user_id: Option<String>,
    pub target_resource: Option<String>,
    pub justification: Option<String>,
    pub approved_by: Option<String>,
    pub timestamp: String,
}

// ============================================
// CORE AUDIT LOGGING
// ============================================

/// Log a comprehensive audit event
pub async fn log_audit_event(
    user_id: Option<&str>,
    action: &str,
    resource: &str,
    resource_id: &str,
    before_value: Option<&serde_json::Value>,
    after_value: Option<&serde_json::Value>,
    details: Option<&str>,
    severity: &str,
    module: Option<&str>,
    session_id: Option<&str>,
    ip_address: Option<&str>,
    pool: &Pool<Sqlite>,
) -> AppResult<String> {
    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    let before_json = before_value.map(|v| serde_json::to_string(v).unwrap_or_default());
    let after_json = after_value.map(|v| serde_json::to_string(v).unwrap_or_default());

    let resource_full = if resource_id.is_empty() {
        resource.to_string()
    } else {
        format!("{}:{}", resource, resource_id)
    };

    sqlx::query(
        r#"
        INSERT INTO audit_logs (
            id, user_id, action, resource, before_value, after_value,
            details, severity, timestamp, session_id, ip_address, module
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(user_id)
    .bind(action)
    .bind(&resource_full)
    .bind(&before_json)
    .bind(&after_json)
    .bind(details)
    .bind(severity)
    .bind(&now)
    .bind(session_id)
    .bind(ip_address)
    .bind(module)
    .execute(pool)
    .await?;

    Ok(id)
}

/// Log audit event with simple parameters (most common use case)
pub async fn log_audit(
    user_id: &str,
    action: &str,
    resource_type: &str,
    resource_id: &str,
    details: &str,
    pool: &Pool<Sqlite>,
) -> AppResult<String> {
    log_audit_event(
        Some(user_id),
        action,
        resource_type,
        resource_id,
        None,
        None,
        Some(details),
        "info",
        None,
        None,
        None,
        pool,
    )
    .await
}

/// Log critical audit event (requires review)
pub async fn log_critical_audit(
    user_id: &str,
    action: &str,
    resource_type: &str,
    resource_id: &str,
    before: Option<&serde_json::Value>,
    after: Option<&serde_json::Value>,
    details: &str,
    module: &str,
    pool: &Pool<Sqlite>,
) -> AppResult<String> {
    log_audit_event(
        Some(user_id),
        action,
        resource_type,
        resource_id,
        before,
        after,
        Some(details),
        "critical",
        Some(module),
        None,
        None,
        pool,
    )
    .await
}

// ============================================
// COMPLIANCE EVENTS
// ============================================

/// Log a compliance event (policy violation, breach, etc.)
pub async fn log_compliance_event(
    event_type: &str,
    severity: &str,
    user_id: Option<&str>,
    resource_type: Option<&str>,
    resource_id: Option<&str>,
    description: &str,
    violated_policy: Option<&str>,
    auto_blocked: bool,
    pool: &Pool<Sqlite>,
) -> AppResult<String> {
    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO compliance_events (
            id, event_type, severity, user_id, resource_type, resource_id,
            description, violated_policy, auto_blocked, acknowledged, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
        "#,
    )
    .bind(&id)
    .bind(event_type)
    .bind(severity)
    .bind(user_id)
    .bind(resource_type)
    .bind(resource_id)
    .bind(description)
    .bind(violated_policy)
    .bind(auto_blocked)
    .bind(&now)
    .execute(pool)
    .await?;

    Ok(id)
}

/// Acknowledge a compliance event
pub async fn acknowledge_compliance_event(
    event_id: &str,
    acknowledged_by: &str,
    remediation_action: Option<&str>,
    pool: &Pool<Sqlite>,
) -> AppResult<()> {
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE compliance_events
        SET acknowledged = 1,
            acknowledged_by = ?,
            acknowledged_at = ?,
            remediation_action = ?
        WHERE id = ?
        "#,
    )
    .bind(acknowledged_by)
    .bind(&now)
    .bind(remediation_action)
    .bind(event_id)
    .execute(pool)
    .await?;

    Ok(())
}

// ============================================
// SENSITIVE ACTIONS
// ============================================

/// Log a sensitive action (password reset, role change, etc.)
pub async fn log_sensitive_action(
    user_id: &str,
    action_type: &str,
    target_user_id: Option<&str>,
    target_resource: Option<&str>,
    justification: Option<&str>,
    approved_by: Option<&str>,
    session_id: Option<&str>,
    ip_address: Option<&str>,
    pool: &Pool<Sqlite>,
) -> AppResult<String> {
    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO sensitive_actions_log (
            id, user_id, action_type, target_user_id, target_resource,
            justification, approved_by, timestamp, ip_address, session_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(user_id)
    .bind(action_type)
    .bind(target_user_id)
    .bind(target_resource)
    .bind(justification)
    .bind(approved_by)
    .bind(&now)
    .bind(ip_address)
    .bind(session_id)
    .execute(pool)
    .await?;

    Ok(id)
}

// ============================================
// DATA ACCESS LOGGING
// ============================================

/// Log data access (read, export, bulk operations)
pub async fn log_data_access(
    user_id: &str,
    access_type: &str,
    resource_type: &str,
    resource_id: Option<&str>,
    record_count: Option<i32>,
    query_params: Option<&serde_json::Value>,
    session_id: Option<&str>,
    ip_address: Option<&str>,
    pool: &Pool<Sqlite>,
) -> AppResult<String> {
    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    let query_json = query_params.map(|v| serde_json::to_string(v).unwrap_or_default());

    sqlx::query(
        r#"
        INSERT INTO data_access_log (
            id, user_id, access_type, resource_type, resource_id,
            record_count, query_params, timestamp, ip_address, session_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(user_id)
    .bind(access_type)
    .bind(resource_type)
    .bind(resource_id)
    .bind(record_count.unwrap_or(1))
    .bind(&query_json)
    .bind(&now)
    .bind(ip_address)
    .bind(session_id)
    .execute(pool)
    .await?;

    Ok(id)
}

// ============================================
// AUDIT QUERIES
// ============================================

/// Get audit logs for a specific user
pub async fn get_user_audit_logs(
    user_id: &str,
    limit: Option<i64>,
    pool: &Pool<Sqlite>,
) -> AppResult<Vec<AuditLog>> {
    let limit = limit.unwrap_or(100);

    let rows = sqlx::query(
        r#"
        SELECT id, user_id, action, resource, before_value, after_value,
               details, severity, timestamp, session_id, ip_address, module
        FROM audit_logs
        WHERE user_id = ?
        ORDER BY timestamp DESC
        LIMIT ?
        "#,
    )
    .bind(user_id)
    .bind(limit)
    .fetch_all(pool)
    .await?;

    let logs = rows
        .into_iter()
        .map(|row| AuditLog {
            id: row.get("id"),
            user_id: row.get("user_id"),
            action: row.get("action"),
            resource: row.get("resource"),
            before_value: row.get("before_value"),
            after_value: row.get("after_value"),
            details: row.get("details"),
            severity: row.get("severity"),
            timestamp: row.get("timestamp"),
            session_id: row.get("session_id"),
            ip_address: row.get("ip_address"),
            module: row.get("module"),
        })
        .collect();

    Ok(logs)
}

/// Get audit logs for a specific resource
pub async fn get_resource_audit_logs(
    resource_type: &str,
    resource_id: &str,
    pool: &Pool<Sqlite>,
) -> AppResult<Vec<AuditLog>> {
    let resource_pattern = format!("{}:{}", resource_type, resource_id);

    let rows = sqlx::query(
        r#"
        SELECT id, user_id, action, resource, before_value, after_value,
               details, severity, timestamp, session_id, ip_address, module
        FROM audit_logs
        WHERE resource = ?
        ORDER BY timestamp ASC
        "#,
    )
    .bind(&resource_pattern)
    .fetch_all(pool)
    .await?;

    let logs = rows
        .into_iter()
        .map(|row| AuditLog {
            id: row.get("id"),
            user_id: row.get("user_id"),
            action: row.get("action"),
            resource: row.get("resource"),
            before_value: row.get("before_value"),
            after_value: row.get("after_value"),
            details: row.get("details"),
            severity: row.get("severity"),
            timestamp: row.get("timestamp"),
            session_id: row.get("session_id"),
            ip_address: row.get("ip_address"),
            module: row.get("module"),
        })
        .collect();

    Ok(logs)
}

/// Get critical audit events requiring review
pub async fn get_critical_audit_events(
    limit: Option<i64>,
    pool: &Pool<Sqlite>,
) -> AppResult<Vec<AuditLog>> {
    let limit = limit.unwrap_or(50);

    let rows = sqlx::query(
        r#"
        SELECT id, user_id, action, resource, before_value, after_value,
               details, severity, timestamp, session_id, ip_address, module
        FROM audit_logs
        WHERE severity = 'critical'
        ORDER BY timestamp DESC
        LIMIT ?
        "#,
    )
    .bind(limit)
    .fetch_all(pool)
    .await?;

    let logs = rows
        .into_iter()
        .map(|row| AuditLog {
            id: row.get("id"),
            user_id: row.get("user_id"),
            action: row.get("action"),
            resource: row.get("resource"),
            before_value: row.get("before_value"),
            after_value: row.get("after_value"),
            details: row.get("details"),
            severity: row.get("severity"),
            timestamp: row.get("timestamp"),
            session_id: row.get("session_id"),
            ip_address: row.get("ip_address"),
            module: row.get("module"),
        })
        .collect();

    Ok(logs)
}

/// Get unacknowledged compliance events
pub async fn get_unacknowledged_compliance_events(
    severity: Option<&str>,
    pool: &Pool<Sqlite>,
) -> AppResult<Vec<ComplianceEvent>> {
    let query = if let Some(sev) = severity {
        sqlx::query(
            r#"
            SELECT id, event_type, severity, user_id, resource_type, resource_id,
                   description, violated_policy, auto_blocked, timestamp
            FROM compliance_events
            WHERE acknowledged = 0 AND severity = ?
            ORDER BY timestamp DESC
            "#,
        )
        .bind(sev)
    } else {
        sqlx::query(
            r#"
            SELECT id, event_type, severity, user_id, resource_type, resource_id,
                   description, violated_policy, auto_blocked, timestamp
            FROM compliance_events
            WHERE acknowledged = 0
            ORDER BY timestamp DESC
            "#,
        )
    };

    let rows = query.fetch_all(pool).await?;

    let events = rows
        .into_iter()
        .map(|row| ComplianceEvent {
            id: row.get("id"),
            event_type: row.get("event_type"),
            severity: row.get("severity"),
            user_id: row.get("user_id"),
            resource_type: row.get("resource_type"),
            resource_id: row.get("resource_id"),
            description: row.get("description"),
            violated_policy: row.get("violated_policy"),
            auto_blocked: row.get("auto_blocked"),
            timestamp: row.get("timestamp"),
        })
        .collect();

    Ok(events)
}

/// Get recent sensitive actions
pub async fn get_recent_sensitive_actions(
    days: Option<i64>,
    pool: &Pool<Sqlite>,
) -> AppResult<Vec<SensitiveAction>> {
    let days = days.unwrap_or(7);

    let rows = sqlx::query(
        r#"
        SELECT id, user_id, action_type, target_user_id, target_resource,
               justification, approved_by, timestamp
        FROM sensitive_actions_log
        WHERE julianday('now') - julianday(timestamp) <= ?
        ORDER BY timestamp DESC
        "#,
    )
    .bind(days)
    .fetch_all(pool)
    .await?;

    let actions = rows
        .into_iter()
        .map(|row| SensitiveAction {
            id: row.get("id"),
            user_id: row.get("user_id"),
            action_type: row.get("action_type"),
            target_user_id: row.get("target_user_id"),
            target_resource: row.get("target_resource"),
            justification: row.get("justification"),
            approved_by: row.get("approved_by"),
            timestamp: row.get("timestamp"),
        })
        .collect();

    Ok(actions)
}

// ============================================
// AUDIT STATISTICS
// ============================================

/// Get audit statistics for a time period
pub async fn get_audit_statistics(
    days: i64,
    pool: &Pool<Sqlite>,
) -> AppResult<serde_json::Value> {
    // Total actions
    let total_actions: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM audit_logs WHERE julianday('now') - julianday(timestamp) <= ?"
    )
    .bind(days)
    .fetch_one(pool)
    .await?;

    // Critical actions
    let critical_actions: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM audit_logs WHERE severity = 'critical' AND julianday('now') - julianday(timestamp) <= ?"
    )
    .bind(days)
    .fetch_one(pool)
    .await?;

    // Unique users
    let unique_users: i64 = sqlx::query_scalar(
        "SELECT COUNT(DISTINCT user_id) FROM audit_logs WHERE julianday('now') - julianday(timestamp) <= ?"
    )
    .bind(days)
    .fetch_one(pool)
    .await?;

    // Compliance events
    let compliance_events: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM compliance_events WHERE julianday('now') - julianday(timestamp) <= ?"
    )
    .bind(days)
    .fetch_one(pool)
    .await?;

    // Unacknowledged compliance events
    let unacknowledged_events: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM compliance_events WHERE acknowledged = 0 AND julianday('now') - julianday(timestamp) <= ?"
    )
    .bind(days)
    .fetch_one(pool)
    .await?;

    Ok(serde_json::json!({
        "period_days": days,
        "total_actions": total_actions,
        "critical_actions": critical_actions,
        "unique_users": unique_users,
        "compliance_events": compliance_events,
        "unacknowledged_events": unacknowledged_events
    }))
}
