use sqlx::{Pool, Row, Sqlite};

use crate::error::{AppError, AppResult};
use crate::permissions::{check_permission, Permission};

#[derive(Debug, Clone)]
pub struct AuthenticatedUser {
    pub id: String,
    pub email: String,
    pub roles: Vec<String>,
    pub department_id: Option<String>,
    pub team_id: Option<String>,
    pub mfa_enabled: bool,
}

/// Validate a session token and return the authenticated user
pub async fn validate_session(token: &str, pool: &Pool<Sqlite>) -> AppResult<AuthenticatedUser> {
    // Validate token is not empty
    if token.is_empty() {
        return Err(AppError::Auth("No authentication token provided".to_string()));
    }

    // Check if session exists and is not expired
    let row = sqlx::query(
        r#"
        SELECT s.user_id, u.email, u.mfa_enabled, s.expires_at
        FROM sessions s
        INNER JOIN users u ON s.user_id = u.id
        WHERE s.token = ?
        "#,
    )
    .bind(token)
    .fetch_optional(pool)
    .await?
    .ok_or_else(|| AppError::Auth("Authentication failed: Invalid or expired session".to_string()))?;

    let user_id: String = row.get("user_id");
    let email: String = row.get("email");
    let mfa_enabled: bool = row.get::<i64, _>("mfa_enabled") != 0;
    let expires_at: String = row.get("expires_at");

    // Check if session has expired
    let expires = chrono::DateTime::parse_from_rfc3339(&expires_at)
        .map_err(|_| AppError::Auth("Invalid session expiration".to_string()))?;
    
    if expires < chrono::Utc::now() {
        return Err(AppError::Auth("Session expired".to_string()));
    }

    // Get user roles
    let roles = crate::permissions::get_user_roles(&user_id, pool).await?;

    // Get user department and team
    let dept_row = sqlx::query(
        r#"
        SELECT department_id
        FROM user_departments
        WHERE user_id = ?
        LIMIT 1
        "#,
    )
    .bind(&user_id)
    .fetch_optional(pool)
    .await?;

    let department_id = dept_row.map(|r| r.get::<String, _>("department_id"));

    let team_row = sqlx::query(
        r#"
        SELECT team_id
        FROM user_teams
        WHERE user_id = ?
        LIMIT 1
        "#,
    )
    .bind(&user_id)
    .fetch_optional(pool)
    .await?;

    let team_id = team_row.map(|r| r.get::<String, _>("team_id"));

    Ok(AuthenticatedUser {
        id: user_id,
        email,
        roles,
        department_id,
        team_id,
        mfa_enabled,
    })
}

/// Require a specific permission for an operation
pub async fn require_permission(
    token: &str,
    required_permission: Permission,
    pool: &Pool<Sqlite>,
) -> AppResult<AuthenticatedUser> {
    let user = validate_session(token, pool).await?;

    let has_permission = check_permission(&user.id, &required_permission, pool).await?;

    if !has_permission {
        return Err(AppError::PermissionDenied(format!(
            "Missing permission: {}",
            required_permission.to_string()
        )));
    }

    Ok(user)
}

/// Require a specific role for an operation
pub async fn require_role(
    token: &str,
    required_role: &str,
    pool: &Pool<Sqlite>,
) -> AppResult<AuthenticatedUser> {
    let user = validate_session(token, pool).await?;

    if !user.roles.contains(&required_role.to_string()) {
        return Err(AppError::PermissionDenied(format!(
            "Missing role: {}",
            required_role
        )));
    }

    Ok(user)
}

/// Require admin role
pub async fn require_admin(token: &str, pool: &Pool<Sqlite>) -> AppResult<AuthenticatedUser> {
    require_role(token, "admin", pool).await
}
