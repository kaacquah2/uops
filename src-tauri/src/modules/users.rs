use serde::{Deserialize, Serialize};
use sqlx::Row;
use tauri::State;

use crate::middleware::{require_admin, validate_session};
use crate::AppState;

#[derive(Serialize, Deserialize)]
pub struct UserInfo {
    pub id: String,
    pub email: String,
    pub roles: Vec<String>,
    pub department_id: Option<String>,
    pub team_id: Option<String>,
    pub mfa_enabled: bool,
    pub created_at: String,
}

#[tauri::command]
pub async fn get_all_users(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<UserInfo>, String> {
    let db = state.db.lock().await;

    // Require admin permission
    require_admin(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT id, email, mfa_enabled, created_at
        FROM users
        ORDER BY created_at DESC
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch users: {}", e))?;

    let mut users = Vec::new();
    for row in rows {
        let user_id: String = row.get("id");

        // Get user roles
        let role_rows = sqlx::query(
            r#"
            SELECT role_id
            FROM user_roles
            WHERE user_id = ?
            "#,
        )
        .bind(&user_id)
        .fetch_all(&db.pool)
        .await
        .map_err(|e| format!("Failed to fetch roles: {}", e))?;

        let roles: Vec<String> = role_rows
            .iter()
            .map(|r| r.get::<String, _>("role_id"))
            .collect();

        // Get user department
        let dept_row = sqlx::query(
            r#"
            SELECT department_id
            FROM user_departments
            WHERE user_id = ?
            LIMIT 1
            "#,
        )
        .bind(&user_id)
        .fetch_optional(&db.pool)
        .await
        .map_err(|e| format!("Failed to fetch department: {}", e))?;

        let department_id = dept_row.map(|r| r.get::<String, _>("department_id"));

        // Get user team
        let team_row = sqlx::query(
            r#"
            SELECT team_id
            FROM user_teams
            WHERE user_id = ?
            LIMIT 1
            "#,
        )
        .bind(&user_id)
        .fetch_optional(&db.pool)
        .await
        .map_err(|e| format!("Failed to fetch team: {}", e))?;

        let team_id = team_row.map(|r| r.get::<String, _>("team_id"));

        users.push(UserInfo {
            id: user_id,
            email: row.get("email"),
            roles,
            department_id,
            team_id,
            mfa_enabled: row.get::<i64, _>("mfa_enabled") != 0,
            created_at: row.get("created_at"),
        });
    }

    Ok(users)
}

#[tauri::command]
pub async fn get_user_profile(
    user_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<UserInfo, String> {
    let db = state.db.lock().await;

    // Validate session
    let current_user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Users can view their own profile or admins can view any profile
    if current_user.id != user_id && !current_user.roles.contains(&"admin".to_string()) {
        return Err("Permission denied".to_string());
    }

    let row = sqlx::query(
        r#"
        SELECT id, email, mfa_enabled, created_at
        FROM users
        WHERE id = ?
        "#,
    )
    .bind(&user_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch user: {}", e))?
    .ok_or_else(|| "User not found".to_string())?;

    // Get user roles
    let role_rows = sqlx::query(
        r#"
        SELECT role_id
        FROM user_roles
        WHERE user_id = ?
        "#,
    )
    .bind(&user_id)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch roles: {}", e))?;

    let roles: Vec<String> = role_rows
        .iter()
        .map(|r| r.get::<String, _>("role_id"))
        .collect();

    // Get user department
    let dept_row = sqlx::query(
        r#"
        SELECT department_id
        FROM user_departments
        WHERE user_id = ?
        LIMIT 1
        "#,
    )
    .bind(&user_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch department: {}", e))?;

    let department_id = dept_row.map(|r| r.get::<String, _>("department_id"));

    // Get user team
    let team_row = sqlx::query(
        r#"
        SELECT team_id
        FROM user_teams
        WHERE user_id = ?
        LIMIT 1
        "#,
    )
    .bind(&user_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch team: {}", e))?;

    let team_id = team_row.map(|r| r.get::<String, _>("team_id"));

    Ok(UserInfo {
        id: user_id,
        email: row.get("email"),
        roles,
        department_id,
        team_id,
        mfa_enabled: row.get::<i64, _>("mfa_enabled") != 0,
        created_at: row.get("created_at"),
    })
}
