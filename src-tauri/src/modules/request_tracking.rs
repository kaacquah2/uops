use serde::{Deserialize, Serialize};
use sqlx::Row;
use tauri::State;

use crate::middleware::validate_session;
use crate::AppState;

#[derive(Serialize, Deserialize, Clone)]
pub struct MyRequest {
    pub id: String,
    pub request_type: String, // 'password_reset' or 'account_creation'
    pub email: String,
    pub status: String,
    pub reason: Option<String>,
    pub created_at: String,
    pub approved_at: Option<String>,
    pub completed_at: Option<String>,
    pub cancelled_at: Option<String>,
    pub can_cancel: bool,
}

/// Get all requests for the current user
#[tauri::command]
pub async fn get_my_requests(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<MyRequest>, String> {
    let db = state.db.lock().await;

    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let mut requests = Vec::new();

    // Get password reset requests
    let password_resets = sqlx::query(
        r#"
        SELECT id, email, reason, status, created_at, approved_at, completed_at, cancelled_at
        FROM password_reset_requests
        WHERE email = ?
        ORDER BY created_at DESC
        "#,
    )
    .bind(&user.email)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch password resets: {}", e))?;

    for row in password_resets {
        let status: String = row.get("status");
        let cancelled_at: Option<String> = row.get("cancelled_at");
        let can_cancel = status == "pending" && cancelled_at.is_none();
        
        requests.push(MyRequest {
            id: row.get("id"),
            request_type: "password_reset".to_string(),
            email: row.get("email"),
            status: status.clone(),
            reason: row.get("reason"),
            created_at: row.get("created_at"),
            approved_at: row.get("approved_at"),
            completed_at: row.get("completed_at"),
            cancelled_at,
            can_cancel,
        });
    }

    // Get account creation requests
    let account_requests = sqlx::query(
        r#"
        SELECT id, email, business_justification as reason, status, created_at, approved_at, completed_at, cancelled_at
        FROM account_creation_requests
        WHERE email = ?
        ORDER BY created_at DESC
        "#,
    )
    .bind(&user.email)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch account requests: {}", e))?;

    for row in account_requests {
        let status: String = row.get("status");
        let cancelled_at: Option<String> = row.get("cancelled_at");
        let can_cancel = status == "pending" && cancelled_at.is_none();
        
        requests.push(MyRequest {
            id: row.get("id"),
            request_type: "account_creation".to_string(),
            email: row.get("email"),
            status: status.clone(),
            reason: row.get("reason"),
            created_at: row.get("created_at"),
            approved_at: row.get("approved_at"),
            completed_at: row.get("completed_at"),
            cancelled_at,
            can_cancel,
        });
    }

    // Sort by created_at descending
    requests.sort_by(|a, b| b.created_at.cmp(&a.created_at));

    Ok(requests)
}

/// Cancel a pending request
#[tauri::command]
pub async fn cancel_request(
    token: String,
    request_id: String,
    request_type: String,
    cancellation_reason: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;

    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    match request_type.as_str() {
        "password_reset" => {
            // Verify ownership and status
            let request = sqlx::query(
                "SELECT email, status, cancelled_at FROM password_reset_requests WHERE id = ?"
            )
            .bind(&request_id)
            .fetch_optional(&db.pool)
            .await
            .map_err(|e| format!("Database error: {}", e))?
            .ok_or_else(|| "Request not found".to_string())?;

            let email: String = request.get("email");
            let status: String = request.get("status");
            let cancelled_at: Option<String> = request.get("cancelled_at");

            if email != user.email {
                return Err("You can only cancel your own requests".to_string());
            }

            if status != "pending" {
                return Err("Can only cancel pending requests".to_string());
            }

            if cancelled_at.is_some() {
                return Err("Request already cancelled".to_string());
            }

            // Cancel the request
            sqlx::query(
                r#"
                UPDATE password_reset_requests
                SET status = 'cancelled', cancelled_at = ?, cancelled_by = ?, cancellation_reason = ?
                WHERE id = ?
                "#,
            )
            .bind(&now)
            .bind(&user.id)
            .bind(&cancellation_reason)
            .bind(&request_id)
            .execute(&db.pool)
            .await
            .map_err(|e| format!("Failed to cancel request: {}", e))?;
        }
        "account_creation" => {
            // Verify ownership and status
            let request = sqlx::query(
                "SELECT email, status, cancelled_at FROM account_creation_requests WHERE id = ?"
            )
            .bind(&request_id)
            .fetch_optional(&db.pool)
            .await
            .map_err(|e| format!("Database error: {}", e))?
            .ok_or_else(|| "Request not found".to_string())?;

            let email: String = request.get("email");
            let status: String = request.get("status");
            let cancelled_at: Option<String> = request.get("cancelled_at");

            if email != user.email {
                return Err("You can only cancel your own requests".to_string());
            }

            if status != "pending" {
                return Err("Can only cancel pending requests".to_string());
            }

            if cancelled_at.is_some() {
                return Err("Request already cancelled".to_string());
            }

            // Cancel the request
            sqlx::query(
                r#"
                UPDATE account_creation_requests
                SET status = 'cancelled', cancelled_at = ?, cancelled_by = ?, cancellation_reason = ?
                WHERE id = ?
                "#,
            )
            .bind(&now)
            .bind(&user.id)
            .bind(&cancellation_reason)
            .bind(&request_id)
            .execute(&db.pool)
            .await
            .map_err(|e| format!("Failed to cancel request: {}", e))?;
        }
        _ => return Err("Invalid request type".to_string()),
    }

    Ok(())
}

/// Get request status updates (history)
#[tauri::command]
pub async fn get_request_history(
    token: String,
    request_id: String,
    request_type: String,
    state: State<'_, AppState>,
) -> Result<Vec<RequestStatusUpdate>, String> {
    let db = state.db.lock().await;

    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT id, old_status, new_status, updated_by, update_reason, automated, created_at
        FROM request_status_updates
        WHERE request_id = ? AND request_type = ?
        ORDER BY created_at ASC
        "#,
    )
    .bind(&request_id)
    .bind(&request_type)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch history: {}", e))?;

    let updates = rows
        .iter()
        .map(|row| RequestStatusUpdate {
            id: row.get("id"),
            old_status: row.get("old_status"),
            new_status: row.get("new_status"),
            updated_by: row.get("updated_by"),
            update_reason: row.get("update_reason"),
            automated: row.get::<i32, _>("automated") != 0,
            created_at: row.get("created_at"),
        })
        .collect();

    Ok(updates)
}

#[derive(Serialize, Deserialize)]
pub struct RequestStatusUpdate {
    pub id: String,
    pub old_status: Option<String>,
    pub new_status: String,
    pub updated_by: Option<String>,
    pub update_reason: Option<String>,
    pub automated: bool,
    pub created_at: String,
}
