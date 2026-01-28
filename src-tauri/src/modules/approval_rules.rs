use serde::{Deserialize, Serialize};
use sqlx::{Pool, Row, Sqlite};
use tauri::State;
use uuid::Uuid;

use crate::middleware::require_admin;
use crate::AppState;

#[derive(Serialize, Deserialize, Clone)]
pub struct ApprovalRule {
    pub id: String,
    pub rule_name: String,
    pub rule_type: String,
    pub entity_type: String,
    pub conditions: String, // JSON
    pub priority: i32,
    pub active: bool,
    pub created_by: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Serialize, Deserialize)]
pub struct CreateApprovalRuleRequest {
    pub rule_name: String,
    pub rule_type: String,
    pub entity_type: String,
    pub conditions: serde_json::Value,
    pub priority: i32,
}

/// Create a new approval rule (admin only)
#[tauri::command]
pub async fn create_approval_rule(
    admin_token: String,
    rule_name: String,
    rule_type: String,
    entity_type: String,
    conditions: String, // JSON string
    priority: i32,
    state: State<'_, AppState>,
) -> Result<ApprovalRule, String> {
    let db = state.db.lock().await;

    let admin = require_admin(&admin_token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rule_id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO approval_rules (id, rule_name, rule_type, entity_type, conditions, priority, active, created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
        "#,
    )
    .bind(&rule_id)
    .bind(&rule_name)
    .bind(&rule_type)
    .bind(&entity_type)
    .bind(&conditions)
    .bind(priority)
    .bind(&admin.id)
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create approval rule: {}", e))?;

    Ok(ApprovalRule {
        id: rule_id,
        rule_name,
        rule_type,
        entity_type,
        conditions,
        priority,
        active: true,
        created_by: admin.id,
        created_at: now.clone(),
        updated_at: now,
    })
}

/// Get all approval rules
#[tauri::command]
pub async fn get_approval_rules(
    token: String,
    entity_type: Option<String>,
    state: State<'_, AppState>,
) -> Result<Vec<ApprovalRule>, String> {
    let db = state.db.lock().await;

    require_admin(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = if let Some(entity) = entity_type {
        sqlx::query(
            r#"
            SELECT id, rule_name, rule_type, entity_type, conditions, priority, active, created_by, created_at, updated_at
            FROM approval_rules
            WHERE entity_type = ?
            ORDER BY priority DESC, created_at DESC
            "#,
        )
        .bind(entity)
        .fetch_all(&db.pool)
        .await
    } else {
        sqlx::query(
            r#"
            SELECT id, rule_name, rule_type, entity_type, conditions, priority, active, created_by, created_at, updated_at
            FROM approval_rules
            ORDER BY priority DESC, created_at DESC
            "#,
        )
        .fetch_all(&db.pool)
        .await
    }
    .map_err(|e| format!("Failed to fetch approval rules: {}", e))?;

    let rules = rows
        .iter()
        .map(|row| ApprovalRule {
            id: row.get("id"),
            rule_name: row.get("rule_name"),
            rule_type: row.get("rule_type"),
            entity_type: row.get("entity_type"),
            conditions: row.get("conditions"),
            priority: row.get::<i32, _>("priority"),
            active: row.get::<i32, _>("active") != 0,
            created_by: row.get("created_by"),
            created_at: row.get("created_at"),
            updated_at: row.get("updated_at"),
        })
        .collect();

    Ok(rules)
}

/// Update approval rule
#[tauri::command]
pub async fn update_approval_rule(
    admin_token: String,
    rule_id: String,
    rule_name: Option<String>,
    conditions: Option<String>,
    priority: Option<i32>,
    active: Option<bool>,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;

    require_admin(&admin_token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    // Build dynamic update query
    let mut updates = Vec::new();
    let mut values: Vec<String> = Vec::new();

    if let Some(name) = rule_name {
        updates.push("rule_name = ?");
        values.push(name);
    }
    if let Some(cond) = conditions {
        updates.push("conditions = ?");
        values.push(cond);
    }
    if let Some(pri) = priority {
        updates.push("priority = ?");
        values.push(pri.to_string());
    }
    if let Some(act) = active {
        updates.push("active = ?");
        values.push(if act { "1" } else { "0" }.to_string());
    }

    if updates.is_empty() {
        return Err("No fields to update".to_string());
    }

    updates.push("updated_at = ?");
    values.push(now.clone());
    values.push(rule_id.clone());

    let query_str = format!(
        "UPDATE approval_rules SET {} WHERE id = ?",
        updates.join(", ")
    );

    let mut query = sqlx::query(&query_str);
    for value in values {
        query = query.bind(value);
    }

    query
        .execute(&db.pool)
        .await
        .map_err(|e| format!("Failed to update approval rule: {}", e))?;

    Ok(())
}

/// Delete approval rule
#[tauri::command]
pub async fn delete_approval_rule(
    admin_token: String,
    rule_id: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;

    require_admin(&admin_token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    sqlx::query("DELETE FROM approval_rules WHERE id = ?")
        .bind(&rule_id)
        .execute(&db.pool)
        .await
        .map_err(|e| format!("Failed to delete approval rule: {}", e))?;

    Ok(())
}

/// Evaluate approval rules for a request
pub async fn evaluate_approval_rules(
    entity_type: &str,
    request_data: &serde_json::Value,
    pool: &Pool<Sqlite>,
) -> Result<Option<String>, String> {
    // Get all active rules for this entity type, ordered by priority
    let rows = sqlx::query(
        r#"
        SELECT id, rule_type, conditions, priority
        FROM approval_rules
        WHERE entity_type = ? AND active = 1
        ORDER BY priority DESC
        "#,
    )
    .bind(entity_type)
    .fetch_all(pool)
    .await
    .map_err(|e| format!("Failed to fetch rules: {}", e))?;

    for row in rows {
        let _rule_id: String = row.get("id");
        let rule_type: String = row.get("rule_type");
        let conditions_str: String = row.get("conditions");

        // Parse conditions as JSON
        let conditions: serde_json::Value = serde_json::from_str(&conditions_str)
            .unwrap_or(serde_json::json!({}));

        // Check if conditions match
        if check_conditions(&conditions, request_data) {
            return Ok(Some(rule_type));
        }
    }

    Ok(None) // No rules matched, requires manual review
}

fn check_conditions(
    conditions: &serde_json::Value,
    request_data: &serde_json::Value,
) -> bool {
    // Empty conditions = matches everything
    if conditions.as_object().map(|o| o.is_empty()).unwrap_or(true) {
        return true;
    }

    let conditions_obj = match conditions.as_object() {
        Some(obj) => obj,
        None => return false,
    };

    let request_obj = match request_data.as_object() {
        Some(obj) => obj,
        None => return false,
    };

    // Check each condition
    for (key, condition_value) in conditions_obj {
        let request_value = match request_obj.get(key) {
            Some(val) => val,
            None => return false,
        };

        // Simple equality check
        if condition_value != request_value {
            return false;
        }
    }

    true
}
