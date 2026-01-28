use serde::{Deserialize, Serialize};
use sqlx::{Pool, Row, Sqlite};
use tauri::State;
use uuid::Uuid;

use crate::crypto::CryptoService;
use crate::middleware::require_admin;
use crate::AppState;

#[derive(Serialize, Deserialize, Clone)]
pub struct BulkOperation {
    pub id: String,
    pub operation_type: String,
    pub initiated_by: String,
    pub total_count: i32,
    pub success_count: i32,
    pub failure_count: i32,
    pub status: String,
    pub input_file_path: Option<String>,
    pub result_file_path: Option<String>,
    pub error_log: Option<String>,
    pub started_at: Option<String>,
    pub completed_at: Option<String>,
    pub created_at: String,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct BulkUserCreationRow {
    pub email: String,
    pub full_name: String,
    pub department: Option<String>,
    pub roles: Vec<String>,
    pub must_change_password: bool,
}

#[derive(Serialize, Deserialize)]
pub struct BulkOperationResult {
    pub operation_id: String,
    pub total: i32,
    pub success: i32,
    pub failed: i32,
    pub errors: Vec<BulkItemError>,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct BulkItemError {
    pub row_index: i32,
    pub email: String,
    pub error: String,
}

/// Create bulk user accounts from CSV data
#[tauri::command]
pub async fn bulk_create_users(
    admin_token: String,
    users_data: Vec<BulkUserCreationRow>,
    state: State<'_, AppState>,
) -> Result<BulkOperationResult, String> {
    let db = state.db.lock().await;

    let admin = require_admin(&admin_token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let operation_id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();
    let total_count = users_data.len() as i32;

    // Create bulk operation record
    sqlx::query(
        r#"
        INSERT INTO bulk_operations (id, operation_type, initiated_by, total_count, status, started_at, created_at)
        VALUES (?, 'user_creation', ?, ?, 'processing', ?, ?)
        "#,
    )
    .bind(&operation_id)
    .bind(&admin.id)
    .bind(total_count)
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create bulk operation: {}", e))?;

    let mut success_count = 0;
    let mut failure_count = 0;
    let mut errors = Vec::new();

    // Process each user
    for (index, user_data) in users_data.iter().enumerate() {
        let item_id = Uuid::new_v4().to_string();
        let item_data = serde_json::to_string(&user_data).unwrap_or_default();

        // Create user
        match create_single_user(&user_data, &admin.id, &db.pool).await {
            Ok(user_id) => {
                success_count += 1;
                
                // Log success
                sqlx::query(
                    r#"
                    INSERT INTO bulk_operation_items (id, bulk_operation_id, item_index, item_data, status, result_id, processed_at)
                    VALUES (?, ?, ?, ?, 'success', ?, ?)
                    "#,
                )
                .bind(&item_id)
                .bind(&operation_id)
                .bind(index as i32)
                .bind(&item_data)
                .bind(&user_id)
                .bind(&now)
                .execute(&db.pool)
                .await
                .ok();
            }
            Err(error) => {
                failure_count += 1;
                errors.push(BulkItemError {
                    row_index: index as i32,
                    email: user_data.email.clone(),
                    error: error.clone(),
                });

                // Log failure
                sqlx::query(
                    r#"
                    INSERT INTO bulk_operation_items (id, bulk_operation_id, item_index, item_data, status, error_message, processed_at)
                    VALUES (?, ?, ?, ?, 'failed', ?, ?)
                    "#,
                )
                .bind(&item_id)
                .bind(&operation_id)
                .bind(index as i32)
                .bind(&item_data)
                .bind(&error)
                .bind(&now)
                .execute(&db.pool)
                .await
                .ok();
            }
        }
    }

    // Update bulk operation with results
    let completed_at = chrono::Utc::now().to_rfc3339();
    let error_log = serde_json::to_string(&errors).unwrap_or_default();

    sqlx::query(
        r#"
        UPDATE bulk_operations
        SET success_count = ?, failure_count = ?, status = 'completed', error_log = ?, completed_at = ?
        WHERE id = ?
        "#,
    )
    .bind(success_count)
    .bind(failure_count)
    .bind(&error_log)
    .bind(&completed_at)
    .bind(&operation_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to update bulk operation: {}", e))?;

    Ok(BulkOperationResult {
        operation_id,
        total: total_count,
        success: success_count,
        failed: failure_count,
        errors,
    })
}

async fn create_single_user(
    user_data: &BulkUserCreationRow,
    _created_by: &str,
    pool: &Pool<Sqlite>,
) -> Result<String, String> {
    // Check if email already exists
    let existing = sqlx::query("SELECT id FROM users WHERE email = ?")
        .bind(&user_data.email)
        .fetch_optional(pool)
        .await
        .map_err(|e| format!("Database error: {}", e))?;

    if existing.is_some() {
        return Err(format!("Email already exists: {}", user_data.email));
    }

    // Generate password
    let password = CryptoService::generate_token();
    let password_hash = CryptoService::hash_password(&password)
        .map_err(|e| e.to_string())?;

    let user_id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    // Insert user
    sqlx::query(
        r#"
        INSERT INTO users (id, email, password_hash, mfa_enabled, created_at, updated_at)
        VALUES (?, ?, ?, 0, ?, ?)
        "#,
    )
    .bind(&user_id)
    .bind(&user_data.email)
    .bind(&password_hash)
    .bind(&now)
    .bind(&now)
    .execute(pool)
    .await
    .map_err(|e| format!("Failed to create user: {}", e))?;

    // Assign roles
    for role in &user_data.roles {
        sqlx::query(
            r#"
            INSERT INTO user_roles (user_id, role_id, assigned_at)
            VALUES (?, ?, ?)
            "#,
        )
        .bind(&user_id)
        .bind(role)
        .bind(&now)
        .execute(pool)
        .await
        .map_err(|e| format!("Failed to assign role: {}", e))?;
    }

    // Initialize account status
    sqlx::query(
        r#"
        INSERT INTO user_account_status (user_id, is_locked, failed_login_attempts, must_change_password, created_at, updated_at)
        VALUES (?, 0, 0, ?, ?, ?)
        "#,
    )
    .bind(&user_id)
    .bind(if user_data.must_change_password { 1 } else { 0 })
    .bind(&now)
    .bind(&now)
    .execute(pool)
    .await
    .ok();

    Ok(user_id)
}

/// Bulk assign roles to users
#[tauri::command]
pub async fn bulk_assign_roles(
    admin_token: String,
    user_ids: Vec<String>,
    roles: Vec<String>,
    state: State<'_, AppState>,
) -> Result<BulkOperationResult, String> {
    let db = state.db.lock().await;

    let admin = require_admin(&admin_token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let operation_id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();
    let total_count = user_ids.len() as i32;

    // Create bulk operation record
    sqlx::query(
        r#"
        INSERT INTO bulk_operations (id, operation_type, initiated_by, total_count, status, started_at, created_at)
        VALUES (?, 'role_assignment', ?, ?, 'processing', ?, ?)
        "#,
    )
    .bind(&operation_id)
    .bind(&admin.id)
    .bind(total_count)
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create bulk operation: {}", e))?;

    let mut success_count = 0;
    let mut failure_count = 0;
    let mut errors = Vec::new();

    for (index, user_id) in user_ids.iter().enumerate() {
        let mut user_success = true;
        
        for role in &roles {
            // Check if role assignment already exists
            let existing = sqlx::query(
                "SELECT COUNT(*) as count FROM user_roles WHERE user_id = ? AND role_id = ?"
            )
            .bind(user_id)
            .bind(role)
            .fetch_one(&db.pool)
            .await
            .ok()
            .and_then(|row| row.try_get::<i64, _>("count").ok())
            .unwrap_or(0);

            if existing > 0 {
                continue; // Already has this role
            }

            // Assign role
            if sqlx::query(
                r#"
                INSERT INTO user_roles (user_id, role_id, assigned_at)
                VALUES (?, ?, ?)
                "#,
            )
            .bind(user_id)
            .bind(role)
            .bind(&now)
            .execute(&db.pool)
            .await
            .is_err()
            {
                user_success = false;
                errors.push(BulkItemError {
                    row_index: index as i32,
                    email: user_id.clone(),
                    error: format!("Failed to assign role: {}", role),
                });
                break;
            }
        }

        if user_success {
            success_count += 1;
        } else {
            failure_count += 1;
        }
    }

    // Update bulk operation
    let completed_at = chrono::Utc::now().to_rfc3339();
    let error_log = serde_json::to_string(&errors).unwrap_or_default();

    sqlx::query(
        r#"
        UPDATE bulk_operations
        SET success_count = ?, failure_count = ?, status = 'completed', error_log = ?, completed_at = ?
        WHERE id = ?
        "#,
    )
    .bind(success_count)
    .bind(failure_count)
    .bind(&error_log)
    .bind(&completed_at)
    .bind(&operation_id)
    .execute(&db.pool)
    .await
    .ok();

    Ok(BulkOperationResult {
        operation_id,
        total: total_count,
        success: success_count,
        failed: failure_count,
        errors,
    })
}

/// Bulk password reset for multiple users
#[tauri::command]
pub async fn bulk_password_reset(
    admin_token: String,
    user_emails: Vec<String>,
    notify_users: bool,
    state: State<'_, AppState>,
) -> Result<BulkOperationResult, String> {
    let db = state.db.lock().await;

    let admin = require_admin(&admin_token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let operation_id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();
    let total_count = user_emails.len() as i32;

    // Create bulk operation record
    sqlx::query(
        r#"
        INSERT INTO bulk_operations (id, operation_type, initiated_by, total_count, status, started_at, created_at)
        VALUES (?, 'password_reset', ?, ?, 'processing', ?, ?)
        "#,
    )
    .bind(&operation_id)
    .bind(&admin.id)
    .bind(total_count)
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create bulk operation: {}", e))?;

    let mut success_count = 0;
    let mut failure_count = 0;
    let mut errors = Vec::new();

    for (index, email) in user_emails.iter().enumerate() {
        // Find user
        let user_row = sqlx::query("SELECT id FROM users WHERE email = ?")
            .bind(email)
            .fetch_optional(&db.pool)
            .await
            .map_err(|e| format!("Database error: {}", e))?;

        if let Some(row) = user_row {
            let user_id: String = row.get("id");

            // Generate new password
            let new_password = CryptoService::generate_token();
            let password_hash = match CryptoService::hash_password(&new_password) {
                Ok(hash) => hash,
                Err(e) => {
                    failure_count += 1;
                    errors.push(BulkItemError {
                        row_index: index as i32,
                        email: email.clone(),
                        error: format!("Failed to hash password: {}", e),
                    });
                    continue;
                }
            };

            // Update password
            match sqlx::query(
                r#"
                UPDATE users
                SET password_hash = ?, updated_at = ?
                WHERE id = ?
                "#,
            )
            .bind(&password_hash)
            .bind(&now)
            .bind(&user_id)
            .execute(&db.pool)
            .await
            {
                Ok(_) => {
                    success_count += 1;

                    // Force password change on next login
                    sqlx::query(
                        r#"
                        UPDATE user_account_status
                        SET must_change_password = 1, failed_login_attempts = 0, updated_at = ?
                        WHERE user_id = ?
                        "#,
                    )
                    .bind(&now)
                    .bind(&user_id)
                    .execute(&db.pool)
                    .await
                    .ok();

                    // Invalidate sessions
                    sqlx::query("DELETE FROM sessions WHERE user_id = ?")
                        .bind(&user_id)
                        .execute(&db.pool)
                        .await
                        .ok();

                    // Send email with new temporary password if notify_users is true
                    if notify_users {
                        if let Ok(email_service) = crate::notifications::EmailService::from_env() {
                            let subject = "Password Reset - UOP Platform";
                            let html_body = format!(
                                r#"
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background-color: #4f46e5; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }}
        .content {{ background-color: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }}
        .credentials {{ background-color: #fef3c7; border: 2px solid #f59e0b; padding: 20px; margin: 20px 0; border-radius: 8px; }}
        .warning {{ background-color: #fee2e2; border-left: 4px solid #dc2626; padding: 12px; margin: 20px 0; }}
        .footer {{ text-align: center; color: #6b7280; font-size: 12px; margin-top: 30px; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Password Reset</h1>
        </div>
        <div class="content">
            <p>Hello,</p>
            
            <p>Your password has been reset by an administrator.</p>
            
            <div class="credentials">
                <h3>🔑 New Temporary Password</h3>
                <p><strong>Email:</strong> {}</p>
                <p><strong>Temporary Password:</strong> <code style="background:#fff; padding:8px; display:inline-block; border-radius:4px;">{}</code></p>
            </div>
            
            <div class="warning">
                <strong>⚠️ Important:</strong>
                <ul>
                    <li>You must change this password on first login</li>
                    <li>All your previous sessions have been invalidated</li>
                    <li>If you didn't request this, contact your administrator immediately</li>
                </ul>
            </div>
            
            <p>Please log in and change your password as soon as possible.</p>
        </div>
        <div class="footer">
            <p>This is an automated message from UOP Platform.</p>
        </div>
    </div>
</body>
</html>
"#,
                                email, new_password
                            );

                            email_service
                                .send_email(&email, None, subject, &html_body, None)
                                .await
                                .ok(); // Don't fail bulk operation if email fails
                        }
                    }
                }
                Err(e) => {
                    failure_count += 1;
                    errors.push(BulkItemError {
                        row_index: index as i32,
                        email: email.clone(),
                        error: format!("Failed to update password: {}", e),
                    });
                }
            }
        } else {
            failure_count += 1;
            errors.push(BulkItemError {
                row_index: index as i32,
                email: email.clone(),
                error: "User not found".to_string(),
            });
        }
    }

    // Update bulk operation
    let completed_at = chrono::Utc::now().to_rfc3339();
    let error_log = serde_json::to_string(&errors).unwrap_or_default();

    sqlx::query(
        r#"
        UPDATE bulk_operations
        SET success_count = ?, failure_count = ?, status = 'completed', error_log = ?, completed_at = ?
        WHERE id = ?
        "#,
    )
    .bind(success_count)
    .bind(failure_count)
    .bind(&error_log)
    .bind(&completed_at)
    .bind(&operation_id)
    .execute(&db.pool)
    .await
    .ok();

    Ok(BulkOperationResult {
        operation_id,
        total: total_count,
        success: success_count,
        failed: failure_count,
        errors,
    })
}

/// Get bulk operations history
#[tauri::command]
pub async fn get_bulk_operations(
    admin_token: String,
    operation_type: Option<String>,
    state: State<'_, AppState>,
) -> Result<Vec<BulkOperation>, String> {
    let db = state.db.lock().await;

    require_admin(&admin_token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = if let Some(op_type) = operation_type {
        sqlx::query(
            r#"
            SELECT id, operation_type, initiated_by, total_count, success_count, failure_count,
                   status, input_file_path, result_file_path, error_log, started_at, completed_at, created_at
            FROM bulk_operations
            WHERE operation_type = ?
            ORDER BY created_at DESC
            LIMIT 100
            "#,
        )
        .bind(op_type)
        .fetch_all(&db.pool)
        .await
    } else {
        sqlx::query(
            r#"
            SELECT id, operation_type, initiated_by, total_count, success_count, failure_count,
                   status, input_file_path, result_file_path, error_log, started_at, completed_at, created_at
            FROM bulk_operations
            ORDER BY created_at DESC
            LIMIT 100
            "#,
        )
        .fetch_all(&db.pool)
        .await
    }
    .map_err(|e| format!("Failed to fetch bulk operations: {}", e))?;

    let operations = rows
        .iter()
        .map(|row| BulkOperation {
            id: row.get("id"),
            operation_type: row.get("operation_type"),
            initiated_by: row.get("initiated_by"),
            total_count: row.get("total_count"),
            success_count: row.get("success_count"),
            failure_count: row.get("failure_count"),
            status: row.get("status"),
            input_file_path: row.get("input_file_path"),
            result_file_path: row.get("result_file_path"),
            error_log: row.get("error_log"),
            started_at: row.get("started_at"),
            completed_at: row.get("completed_at"),
            created_at: row.get("created_at"),
        })
        .collect();

    Ok(operations)
}
