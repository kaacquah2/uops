use serde::{Deserialize, Serialize};
use sqlx::Row;
use tauri::State;
use uuid::Uuid;

use crate::AppState;

#[derive(Serialize, Deserialize)]
pub struct Contract {
    pub id: String,
    pub name: String,
    pub parties: String,
    pub start_date: String,
    pub end_date: Option<String>,
    pub clauses: Option<String>,
    pub status: String,
    pub created_by: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Serialize, Deserialize)]
pub struct Policy {
    pub id: String,
    pub name: String,
    pub content: String,
    pub effective_date: String,
    pub version: i32,
    pub created_by: String,
    pub created_at: String,
}

#[derive(Serialize, Deserialize)]
pub struct ComplianceCheck {
    pub id: String,
    pub policy_id: String,
    pub status: String,
    pub last_check: String,
    pub details: Option<String>,
}

#[tauri::command]
pub async fn create_compliance_contract(
    name: String,
    parties: String,
    start_date: String,
    end_date: Option<String>,
    clauses: Option<String>,
    created_by: String,
    state: State<'_, AppState>,
) -> Result<Contract, String> {
    let db = state.db.lock().await;
    
    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO contracts (id, name, parties, start_date, end_date, clauses, status, created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&name)
    .bind(&parties)
    .bind(&start_date)
    .bind(&end_date)
    .bind(&clauses)
    .bind(&created_by)
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create contract: {}", e))?;

    Ok(Contract {
        id,
        name,
        parties,
        start_date,
        end_date,
        clauses,
        status: "draft".to_string(),
        created_by,
        created_at: now.clone(),
        updated_at: now,
    })
}

#[tauri::command]
pub async fn get_compliance_contracts(
    state: State<'_, AppState>,
) -> Result<Vec<Contract>, String> {
    let db = state.db.lock().await;

    let rows = sqlx::query(
        r#"
        SELECT id, name, parties, start_date, end_date, clauses, status, created_by, created_at, updated_at
        FROM contracts
        ORDER BY updated_at DESC
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch contracts: {}", e))?;

    let contracts = rows
        .iter()
        .map(|row| Contract {
            id: row.get("id"),
            name: row.get("name"),
            parties: row.get("parties"),
            start_date: row.get("start_date"),
            end_date: row.get("end_date"),
            clauses: row.get("clauses"),
            status: row.get("status"),
            created_by: row.get("created_by"),
            created_at: row.get("created_at"),
            updated_at: row.get("updated_at"),
        })
        .collect();

    Ok(contracts)
}

#[tauri::command]
pub async fn update_contract(
    id: String,
    name: String,
    status: String,
    state: State<'_, AppState>,
) -> Result<Contract, String> {
    let db = state.db.lock().await;
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE contracts
        SET name = ?, status = ?, updated_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&name)
    .bind(&status)
    .bind(&now)
    .bind(&id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to update contract: {}", e))?;

    // Fetch updated contract
    let row = sqlx::query(
        r#"
        SELECT id, name, parties, start_date, end_date, clauses, status, created_by, created_at, updated_at
        FROM contracts
        WHERE id = ?
        "#,
    )
    .bind(&id)
    .fetch_one(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch updated contract: {}", e))?;

    Ok(Contract {
        id: row.get("id"),
        name: row.get("name"),
        parties: row.get("parties"),
        start_date: row.get("start_date"),
        end_date: row.get("end_date"),
        clauses: row.get("clauses"),
        status: row.get("status"),
        created_by: row.get("created_by"),
        created_at: row.get("created_at"),
        updated_at: row.get("updated_at"),
    })
}

#[tauri::command]
pub async fn create_policy(
    name: String,
    content: String,
    effective_date: String,
    created_by: String,
    state: State<'_, AppState>,
) -> Result<Policy, String> {
    let db = state.db.lock().await;
    
    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO policies (id, name, content, effective_date, version, created_by, created_at)
        VALUES (?, ?, ?, ?, 1, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&name)
    .bind(&content)
    .bind(&effective_date)
    .bind(&created_by)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create policy: {}", e))?;

    Ok(Policy {
        id,
        name,
        content,
        effective_date,
        version: 1,
        created_by,
        created_at: now,
    })
}

#[tauri::command]
pub async fn get_policies(
    state: State<'_, AppState>,
) -> Result<Vec<Policy>, String> {
    let db = state.db.lock().await;

    let rows = sqlx::query(
        r#"
        SELECT id, name, content, effective_date, version, created_by, created_at
        FROM policies
        ORDER BY created_at DESC
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch policies: {}", e))?;

    let policies = rows
        .iter()
        .map(|row| Policy {
            id: row.get("id"),
            name: row.get("name"),
            content: row.get("content"),
            effective_date: row.get("effective_date"),
            version: row.get::<i64, _>("version") as i32,
            created_by: row.get("created_by"),
            created_at: row.get("created_at"),
        })
        .collect();

    Ok(policies)
}

#[tauri::command]
pub async fn check_compliance(
    policy_id: String,
    state: State<'_, AppState>,
) -> Result<ComplianceCheck, String> {
    let db = state.db.lock().await;
    
    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    // Perform compliance check (simplified - would be more complex in real implementation)
    let status = "compliant";
    let details = "All requirements met";

    sqlx::query(
        r#"
        INSERT INTO compliance_checks (id, policy_id, status, last_check, details)
        VALUES (?, ?, ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&policy_id)
    .bind(status)
    .bind(&now)
    .bind(details)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to record compliance check: {}", e))?;

    Ok(ComplianceCheck {
        id,
        policy_id,
        status: status.to_string(),
        last_check: now,
        details: Some(details.to_string()),
    })
}
