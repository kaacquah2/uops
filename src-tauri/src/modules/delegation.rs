use serde::{Deserialize, Serialize};
use sqlx::Row;
use tauri::State;
use uuid::Uuid;

use crate::middleware::validate_session;
use crate::AppState;

#[derive(Serialize, Deserialize)]
pub struct Delegation {
    pub id: String,
    pub from_user_id: String,
    pub from_user_email: String,
    pub to_user_id: String,
    pub to_user_email: String,
    pub permissions: Vec<String>,
    pub start_date: String,
    pub end_date: String,
    pub active: bool,
    pub created_at: String,
}

#[tauri::command]
pub async fn create_delegation(
    to_user_id: String,
    permissions: Vec<String>,
    start_date: String,
    end_date: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<Delegation, String> {
    let db = state.db.lock().await;

    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Validate dates
    let start = chrono::DateTime::parse_from_rfc3339(&start_date)
        .map_err(|_| "Invalid start date".to_string())?;
    let end = chrono::DateTime::parse_from_rfc3339(&end_date)
        .map_err(|_| "Invalid end date".to_string())?;

    if end <= start {
        return Err("End date must be after start date".to_string());
    }

    // Get to_user email
    let to_user_row = sqlx::query(
        r#"
        SELECT email
        FROM users
        WHERE id = ?
        "#,
    )
    .bind(&to_user_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch user: {}", e))?
    .ok_or_else(|| "Delegatee user not found".to_string())?;

    let to_user_email: String = to_user_row.get("email");

    let delegation_id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();
    let permissions_json = serde_json::to_string(&permissions).unwrap();

    // Check if delegation is currently active
    let current_time = chrono::Utc::now();
    let active = start <= current_time && current_time <= end;

    sqlx::query(
        r#"
        INSERT INTO delegations (id, from_user_id, to_user_id, permissions, start_date, end_date, active, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&delegation_id)
    .bind(&user.id)
    .bind(&to_user_id)
    .bind(&permissions_json)
    .bind(&start_date)
    .bind(&end_date)
    .bind(active as i32)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create delegation: {}", e))?;

    Ok(Delegation {
        id: delegation_id,
        from_user_id: user.id.clone(),
        from_user_email: user.email,
        to_user_id,
        to_user_email,
        permissions,
        start_date,
        end_date,
        active,
        created_at: now,
    })
}

#[tauri::command]
pub async fn get_my_delegations(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<Delegation>, String> {
    let db = state.db.lock().await;

    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT d.id, d.from_user_id, u1.email as from_user_email, 
               d.to_user_id, u2.email as to_user_email,
               d.permissions, d.start_date, d.end_date, d.active, d.created_at
        FROM delegations d
        INNER JOIN users u1 ON d.from_user_id = u1.id
        INNER JOIN users u2 ON d.to_user_id = u2.id
        WHERE d.to_user_id = ? OR d.from_user_id = ?
        ORDER BY d.created_at DESC
        "#,
    )
    .bind(&user.id)
    .bind(&user.id)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch delegations: {}", e))?;

    let delegations = rows
        .iter()
        .map(|row| {
            let permissions_str: String = row.get("permissions");
            let permissions: Vec<String> = serde_json::from_str(&permissions_str).unwrap_or_default();

            Delegation {
                id: row.get("id"),
                from_user_id: row.get("from_user_id"),
                from_user_email: row.get("from_user_email"),
                to_user_id: row.get("to_user_id"),
                to_user_email: row.get("to_user_email"),
                permissions,
                start_date: row.get("start_date"),
                end_date: row.get("end_date"),
                active: row.get::<i32, _>("active") != 0,
                created_at: row.get("created_at"),
            }
        })
        .collect();

    Ok(delegations)
}

#[tauri::command]
pub async fn get_active_delegations_to_me(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<Delegation>, String> {
    let db = state.db.lock().await;

    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Update active status based on current time
    let now = chrono::Utc::now().to_rfc3339();
    sqlx::query(
        r#"
        UPDATE delegations
        SET active = CASE
            WHEN start_date <= ? AND end_date >= ? THEN 1
            ELSE 0
        END
        "#,
    )
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .ok();

    let rows = sqlx::query(
        r#"
        SELECT d.id, d.from_user_id, u1.email as from_user_email, 
               d.to_user_id, u2.email as to_user_email,
               d.permissions, d.start_date, d.end_date, d.active, d.created_at
        FROM delegations d
        INNER JOIN users u1 ON d.from_user_id = u1.id
        INNER JOIN users u2 ON d.to_user_id = u2.id
        WHERE d.to_user_id = ? AND d.active = 1
        ORDER BY d.created_at DESC
        "#,
    )
    .bind(&user.id)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch delegations: {}", e))?;

    let delegations = rows
        .iter()
        .map(|row| {
            let permissions_str: String = row.get("permissions");
            let permissions: Vec<String> = serde_json::from_str(&permissions_str).unwrap_or_default();

            Delegation {
                id: row.get("id"),
                from_user_id: row.get("from_user_id"),
                from_user_email: row.get("from_user_email"),
                to_user_id: row.get("to_user_id"),
                to_user_email: row.get("to_user_email"),
                permissions,
                start_date: row.get("start_date"),
                end_date: row.get("end_date"),
                active: row.get::<i32, _>("active") != 0,
                created_at: row.get("created_at"),
            }
        })
        .collect();

    Ok(delegations)
}

#[tauri::command]
pub async fn revoke_delegation(
    delegation_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;

    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Verify user owns the delegation
    let row = sqlx::query(
        r#"
        SELECT from_user_id
        FROM delegations
        WHERE id = ?
        "#,
    )
    .bind(&delegation_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch delegation: {}", e))?
    .ok_or_else(|| "Delegation not found".to_string())?;

    let from_user_id: String = row.get("from_user_id");
    if from_user_id != user.id && !user.roles.contains(&"admin".to_string()) {
        return Err("Permission denied".to_string());
    }

    sqlx::query(
        r#"
        UPDATE delegations
        SET active = 0
        WHERE id = ?
        "#,
    )
    .bind(&delegation_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to revoke delegation: {}", e))?;

    Ok(())
}
