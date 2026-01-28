use serde::{Deserialize, Serialize};
use sqlx::Row;
use tauri::State;
use uuid::Uuid;

use crate::AppState;

#[derive(Serialize, Deserialize)]
pub struct Classification {
    pub id: String,
    pub file_path: String,
    pub sensitivity: String,
    pub tags: Option<String>,
    pub scanned_at: String,
    pub created_at: String,
}

#[derive(Serialize, Deserialize)]
pub struct GovernanceRule {
    pub id: String,
    pub rule_type: String,
    pub conditions: String,
    pub actions: String,
    pub enabled: bool,
    pub created_at: String,
}

#[derive(Serialize, Deserialize)]
pub struct ScanResult {
    pub file_path: String,
    pub sensitivity: String,
    pub findings: Vec<String>,
}

#[tauri::command]
pub async fn scan_files(
    directory: String,
    _state: State<'_, AppState>,
) -> Result<Vec<ScanResult>, String> {
    // Simplified file scanning - would use actual file system scanning in production
    let results = vec![
        ScanResult {
            file_path: format!("{}/document1.pdf", directory),
            sensitivity: "confidential".to_string(),
            findings: vec!["Contains SSN pattern".to_string()],
        },
        ScanResult {
            file_path: format!("{}/document2.txt", directory),
            sensitivity: "public".to_string(),
            findings: vec![],
        },
    ];

    Ok(results)
}

#[tauri::command]
pub async fn classify_file(
    file_path: String,
    sensitivity: String,
    tags: Option<String>,
    state: State<'_, AppState>,
) -> Result<Classification, String> {
    let db = state.db.lock().await;
    
    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO classifications (id, file_path, sensitivity, tags, scanned_at, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&file_path)
    .bind(&sensitivity)
    .bind(&tags)
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to classify file: {}", e))?;

    Ok(Classification {
        id,
        file_path,
        sensitivity,
        tags,
        scanned_at: now.clone(),
        created_at: now,
    })
}

#[tauri::command]
pub async fn get_classifications(
    state: State<'_, AppState>,
) -> Result<Vec<Classification>, String> {
    let db = state.db.lock().await;

    let rows = sqlx::query(
        r#"
        SELECT id, file_path, sensitivity, tags, scanned_at, created_at
        FROM classifications
        ORDER BY scanned_at DESC
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch classifications: {}", e))?;

    let classifications = rows
        .iter()
        .map(|row| Classification {
            id: row.get("id"),
            file_path: row.get("file_path"),
            sensitivity: row.get("sensitivity"),
            tags: row.get("tags"),
            scanned_at: row.get("scanned_at"),
            created_at: row.get("created_at"),
        })
        .collect();

    Ok(classifications)
}

#[tauri::command]
pub async fn create_rule(
    rule_type: String,
    conditions: String,
    actions: String,
    state: State<'_, AppState>,
) -> Result<GovernanceRule, String> {
    let db = state.db.lock().await;
    
    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO governance_rules (id, rule_type, conditions, actions, enabled, created_at)
        VALUES (?, ?, ?, ?, 1, ?)
        "#,
    )
    .bind(&id)
    .bind(&rule_type)
    .bind(&conditions)
    .bind(&actions)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create rule: {}", e))?;

    Ok(GovernanceRule {
        id,
        rule_type,
        conditions,
        actions,
        enabled: true,
        created_at: now,
    })
}

#[tauri::command]
pub async fn get_rules(
    state: State<'_, AppState>,
) -> Result<Vec<GovernanceRule>, String> {
    let db = state.db.lock().await;

    let rows = sqlx::query(
        r#"
        SELECT id, rule_type, conditions, actions, enabled, created_at
        FROM governance_rules
        ORDER BY created_at DESC
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch rules: {}", e))?;

    let rules = rows
        .iter()
        .map(|row| GovernanceRule {
            id: row.get("id"),
            rule_type: row.get("rule_type"),
            conditions: row.get("conditions"),
            actions: row.get("actions"),
            enabled: row.get::<i64, _>("enabled") != 0,
            created_at: row.get("created_at"),
        })
        .collect();

    Ok(rules)
}
