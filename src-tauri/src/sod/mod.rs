// Segregation of Duties (SoD) Module
// Prevents users from approving their own requests (SOX compliance)

use serde::{Deserialize, Serialize};
use sqlx::{Pool, Row, Sqlite};
use uuid::Uuid;

use crate::error::{AppError, AppResult};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SoDRule {
    pub id: String,
    pub rule_name: String,
    pub rule_description: Option<String>,
    pub conflicting_permissions: Vec<String>,
    pub conflicting_actions: Vec<String>,
    pub severity: String, // 'block', 'warn', 'audit'
    pub active: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct SoDViolation {
    pub rule_id: String,
    pub rule_name: String,
    pub description: String,
    pub severity: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct SoDViolationLog {
    pub id: String,
    pub user_id: String,
    pub rule_id: String,
    pub action: String,
    pub reference_id: Option<String>,
    pub reference_type: Option<String>,
    pub blocked: bool,
    pub details: Option<String>,
    pub timestamp: String,
}

// ============================================
// CORE SOD VALIDATION
// ============================================

/// Check if user action violates SoD rules
pub async fn check_sod_violation(
    user_id: &str,
    action: &str,
    context: &serde_json::Value,
    pool: &Pool<Sqlite>,
) -> AppResult<Option<SoDViolation>> {
    // Get all active SoD rules
    let rules = get_active_sod_rules(pool).await?;

    for rule in rules {
        // Check if this rule applies to the action
        if rule.conflicting_actions.contains(&action.to_string()) {
            // Check if user has conflicting permissions
            if has_conflicting_permission(user_id, &rule.conflicting_permissions, pool).await? {
                // Check context-specific violations (e.g., is this user's own request?)
                if check_context_violation(user_id, action, context, &rule, pool).await? {
                    // Log the violation
                    log_sod_violation(
                        user_id,
                        &rule.id,
                        action,
                        context.get("reference_id").and_then(|v| v.as_str()),
                        context.get("reference_type").and_then(|v| v.as_str()),
                        rule.severity == "block",
                        Some(&format!("SoD violation: {}", rule.rule_name)),
                        pool,
                    )
                    .await?;

                    // Return violation if severity is 'block'
                    if rule.severity == "block" {
                        return Ok(Some(SoDViolation {
                            rule_id: rule.id,
                            rule_name: rule.rule_name.clone(),
                            description: rule
                                .rule_description
                                .unwrap_or_else(|| format!("SoD violation: {}", rule.rule_name)),
                            severity: rule.severity,
                        }));
                    }
                }
            }
        }
    }

    Ok(None)
}

/// Check if this is user's own request (context-specific validation)
async fn check_context_violation(
    user_id: &str,
    action: &str,
    context: &serde_json::Value,
    _rule: &SoDRule,
    pool: &Pool<Sqlite>,
) -> AppResult<bool> {
    // For approval actions, check if user is the requester/creator
    if action.contains("approve") || action.contains("process") {
        // Get reference_id from context
        let reference_id = match context.get("reference_id").and_then(|v| v.as_str()) {
            Some(id) => id,
            None => return Ok(false), // Can't validate without reference_id
        };

        // Determine the creator based on action type
        let created_by = get_request_creator(action, reference_id, pool).await?;

        // Violation if approver == creator
        return Ok(created_by == user_id);
    }

    // For creation + modification combinations
    if action.contains("update") || action.contains("modify") {
        // Check if user created the original record
        if let Some(reference_id) = context.get("reference_id").and_then(|v| v.as_str()) {
            let created_by = get_request_creator(action, reference_id, pool).await?;
            return Ok(created_by == user_id);
        }
    }

    Ok(false)
}

/// Get the creator of a request based on action type
async fn get_request_creator(
    action: &str,
    reference_id: &str,
    pool: &Pool<Sqlite>,
) -> AppResult<String> {
    let created_by = if action.contains("expense") {
        sqlx::query_scalar::<_, String>(
            "SELECT employee_id FROM expense_reports WHERE id = ?",
        )
        .bind(reference_id)
        .fetch_one(pool)
        .await?
    } else if action.contains("leave") {
        sqlx::query_scalar::<_, String>("SELECT employee_id FROM leave_requests WHERE id = ?")
            .bind(reference_id)
            .fetch_one(pool)
            .await?
    } else if action.contains("payment") {
        sqlx::query_scalar::<_, String>("SELECT created_by FROM payments WHERE id = ?")
            .bind(reference_id)
            .fetch_optional(pool)
            .await?
            .unwrap_or_default()
    } else if action.contains("fund") {
        sqlx::query_scalar::<_, String>("SELECT requested_by FROM fund_requests WHERE id = ?")
            .bind(reference_id)
            .fetch_optional(pool)
            .await?
            .unwrap_or_default()
    } else if action.contains("contract") {
        sqlx::query_scalar::<_, String>("SELECT created_by FROM contracts WHERE id = ?")
            .bind(reference_id)
            .fetch_optional(pool)
            .await?
            .unwrap_or_default()
    } else if action.contains("budget") {
        sqlx::query_scalar::<_, String>("SELECT created_by FROM budgets WHERE id = ?")
            .bind(reference_id)
            .fetch_optional(pool)
            .await?
            .unwrap_or_default()
    } else {
        return Err(AppError::Internal(format!(
            "Unknown action type for SoD validation: {}",
            action
        )));
    };

    Ok(created_by)
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/// Get all active SoD rules
pub async fn get_active_sod_rules(pool: &Pool<Sqlite>) -> AppResult<Vec<SoDRule>> {
    let rows = sqlx::query(
        r#"
        SELECT id, rule_name, rule_description, conflicting_permissions,
               conflicting_actions, severity, active
        FROM sod_rules
        WHERE active = 1
        "#,
    )
    .fetch_all(pool)
    .await?;

    let mut rules = Vec::new();
    for row in rows {
        let conflicting_permissions_json: String = row.get("conflicting_permissions");
        let conflicting_actions_json: String = row.get("conflicting_actions");

        rules.push(SoDRule {
            id: row.get("id"),
            rule_name: row.get("rule_name"),
            rule_description: row.get("rule_description"),
            conflicting_permissions: serde_json::from_str(&conflicting_permissions_json)
                .unwrap_or_default(),
            conflicting_actions: serde_json::from_str(&conflicting_actions_json)
                .unwrap_or_default(),
            severity: row.get("severity"),
            active: row.get::<i64, _>("active") == 1,
        });
    }

    Ok(rules)
}

/// Check if user has conflicting permissions
async fn has_conflicting_permission(
    user_id: &str,
    conflicting_permissions: &[String],
    pool: &Pool<Sqlite>,
) -> AppResult<bool> {
    // Get user's permissions
    let user_permissions = crate::permissions::get_user_permission_strings(user_id, pool).await?;

    // Check if user has ALL conflicting permissions
    let has_all_conflicts = conflicting_permissions
        .iter()
        .all(|perm| user_permissions.iter().any(|up| permission_matches(up, perm)));

    Ok(has_all_conflicts)
}

/// Check if a permission matches (with wildcard support)
fn permission_matches(user_perm: &str, required_perm: &str) -> bool {
    // Direct match
    if user_perm == required_perm {
        return true;
    }

    // Wildcard matching
    let user_parts: Vec<&str> = user_perm.split(':').collect();
    let required_parts: Vec<&str> = required_perm.split(':').collect();

    if user_parts.len() != required_parts.len() {
        return false;
    }

    for (up, rp) in user_parts.iter().zip(required_parts.iter()) {
        if *up != "*" && *up != *rp {
            return false;
        }
    }

    true
}

/// Log SoD violation
pub async fn log_sod_violation(
    user_id: &str,
    rule_id: &str,
    action: &str,
    reference_id: Option<&str>,
    reference_type: Option<&str>,
    blocked: bool,
    details: Option<&str>,
    pool: &Pool<Sqlite>,
) -> AppResult<String> {
    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO sod_violations (
            id, user_id, rule_id, action, reference_id, reference_type,
            blocked, details, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(user_id)
    .bind(rule_id)
    .bind(action)
    .bind(reference_id)
    .bind(reference_type)
    .bind(blocked as i64)
    .bind(details)
    .bind(&now)
    .execute(pool)
    .await?;

    Ok(id)
}

// ============================================
// ADMIN FUNCTIONS (For SoD rule management)
// ============================================

/// Create a new SoD rule
pub async fn create_sod_rule(
    rule_name: String,
    rule_description: Option<String>,
    conflicting_permissions: Vec<String>,
    conflicting_actions: Vec<String>,
    severity: String,
    pool: &Pool<Sqlite>,
) -> AppResult<SoDRule> {
    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    let conflicting_permissions_json = serde_json::to_string(&conflicting_permissions)?;
    let conflicting_actions_json = serde_json::to_string(&conflicting_actions)?;

    sqlx::query(
        r#"
        INSERT INTO sod_rules (
            id, rule_name, rule_description, conflicting_permissions,
            conflicting_actions, severity, active, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&rule_name)
    .bind(&rule_description)
    .bind(&conflicting_permissions_json)
    .bind(&conflicting_actions_json)
    .bind(&severity)
    .bind(&now)
    .bind(&now)
    .execute(pool)
    .await?;

    Ok(SoDRule {
        id,
        rule_name,
        rule_description,
        conflicting_permissions,
        conflicting_actions,
        severity,
        active: true,
    })
}

/// Get all SoD rules (including inactive)
pub async fn get_all_sod_rules(pool: &Pool<Sqlite>) -> AppResult<Vec<SoDRule>> {
    let rows = sqlx::query(
        r#"
        SELECT id, rule_name, rule_description, conflicting_permissions,
               conflicting_actions, severity, active
        FROM sod_rules
        ORDER BY rule_name
        "#,
    )
    .fetch_all(pool)
    .await?;

    let mut rules = Vec::new();
    for row in rows {
        let conflicting_permissions_json: String = row.get("conflicting_permissions");
        let conflicting_actions_json: String = row.get("conflicting_actions");

        rules.push(SoDRule {
            id: row.get("id"),
            rule_name: row.get("rule_name"),
            rule_description: row.get("rule_description"),
            conflicting_permissions: serde_json::from_str(&conflicting_permissions_json)
                .unwrap_or_default(),
            conflicting_actions: serde_json::from_str(&conflicting_actions_json)
                .unwrap_or_default(),
            severity: row.get("severity"),
            active: row.get::<i64, _>("active") == 1,
        });
    }

    Ok(rules)
}

/// Toggle SoD rule active status
pub async fn toggle_sod_rule(rule_id: &str, active: bool, pool: &Pool<Sqlite>) -> AppResult<()> {
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE sod_rules
        SET active = ?, updated_at = ?
        WHERE id = ?
        "#,
    )
    .bind(active as i64)
    .bind(&now)
    .bind(rule_id)
    .execute(pool)
    .await?;

    Ok(())
}

/// Get SoD violations for a user (audit purposes)
pub async fn get_user_sod_violations(
    user_id: &str,
    pool: &Pool<Sqlite>,
) -> AppResult<Vec<SoDViolationLog>> {
    let rows = sqlx::query(
        r#"
        SELECT v.*, r.rule_name
        FROM sod_violations v
        LEFT JOIN sod_rules r ON v.rule_id = r.id
        WHERE v.user_id = ?
        ORDER BY v.timestamp DESC
        LIMIT 100
        "#,
    )
    .bind(user_id)
    .fetch_all(pool)
    .await?;

    let mut violations = Vec::new();
    for row in rows {
        violations.push(SoDViolationLog {
            id: row.get("id"),
            user_id: row.get("user_id"),
            rule_id: row.get("rule_id"),
            action: row.get("action"),
            reference_id: row.get("reference_id"),
            reference_type: row.get("reference_type"),
            blocked: row.get::<i64, _>("blocked") == 1,
            details: row.get("details"),
            timestamp: row.get("timestamp"),
        });
    }

    Ok(violations)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_permission_matching() {
        // Exact match
        assert!(permission_matches(
            "finance:expenses:approve",
            "finance:expenses:approve"
        ));

        // Wildcard module
        assert!(permission_matches("*:*:*", "finance:expenses:approve"));

        // Wildcard resource
        assert!(permission_matches(
            "finance:*:approve",
            "finance:expenses:approve"
        ));

        // Wildcard action
        assert!(permission_matches(
            "finance:expenses:*",
            "finance:expenses:approve"
        ));

        // No match - different module
        assert!(!permission_matches(
            "hr:expenses:approve",
            "finance:expenses:approve"
        ));

        // No match - different action
        assert!(!permission_matches(
            "finance:expenses:read",
            "finance:expenses:approve"
        ));
    }
}
