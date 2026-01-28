pub mod setup;

use serde::{Deserialize, Serialize};
use sqlx::{Pool, Row, Sqlite};
use tauri::State;
use totp_lite::{totp_custom, Sha512};
use uuid::Uuid;

use crate::crypto::CryptoService;
use crate::permissions;
use crate::AppState;

#[derive(Serialize, Deserialize, Clone)]
pub struct User {
    pub id: String,
    pub email: String,
    pub roles: Vec<String>,
    pub department_id: Option<String>,
    pub team_id: Option<String>,
    pub permissions: Vec<String>,
    pub mfa_enabled: bool,
    pub created_at: String,
}

#[derive(Serialize, Deserialize)]
pub struct RegisterRequest {
    pub email: String,
    pub password: String,
}

#[derive(Serialize, Deserialize)]
pub struct LoginRequest {
    pub email: String,
    pub password: String,
    pub device_fingerprint: String,
}

#[derive(Serialize, Deserialize)]
pub struct LoginResponse {
    pub user: User,
    pub token: String,
    pub requires_mfa: bool,
    pub device_trusted: bool,
}

#[derive(Serialize, Deserialize)]
pub struct MfaSetupResponse {
    pub secret: String,
    pub qr_code_url: String,
}

#[derive(Serialize, Deserialize)]
pub struct DeviceTrust {
    pub trusted: bool,
    pub trust_level: i32,
    pub requires_mfa: bool,
}

// Helper function to build a complete User object
async fn build_user_object(
    user_id: &str,
    email: &str,
    mfa_enabled: bool,
    created_at: &str,
    pool: &Pool<Sqlite>,
) -> Result<User, String> {
    // Get user roles
    let roles = permissions::get_user_roles(user_id, pool)
        .await
        .map_err(|e| e.to_string())?;

    // Get user permissions
    let permissions = permissions::get_user_permission_strings(user_id, pool)
        .await
        .map_err(|e| e.to_string())?;

    // Get user department
    let department_row = sqlx::query(
        r#"
        SELECT department_id
        FROM user_departments
        WHERE user_id = ?
        LIMIT 1
        "#,
    )
    .bind(user_id)
    .fetch_optional(pool)
    .await
    .map_err(|e| format!("Database error: {}", e))?;

    let department_id = department_row.map(|r| r.get::<String, _>("department_id"));

    // Get user team
    let team_row = sqlx::query(
        r#"
        SELECT team_id
        FROM user_teams
        WHERE user_id = ?
        LIMIT 1
        "#,
    )
    .bind(user_id)
    .fetch_optional(pool)
    .await
    .map_err(|e| format!("Database error: {}", e))?;

    let team_id = team_row.map(|r| r.get::<String, _>("team_id"));

    Ok(User {
        id: user_id.to_string(),
        email: email.to_string(),
        roles,
        department_id,
        team_id,
        permissions,
        mfa_enabled,
        created_at: created_at.to_string(),
    })
}

// ============================================================================
// ADMIN-ONLY USER CREATION
// Note: Self-registration is disabled. Only admins can create user accounts.
// ============================================================================

#[derive(Serialize, Deserialize)]
pub struct CreateUserRequest {
    pub email: String,
    pub full_name: String,
    pub password: String,
    pub roles: Vec<String>,
    pub department_id: Option<String>,
    pub must_change_password: bool,
}

#[tauri::command]
pub async fn admin_create_user(
    admin_token: String,
    email: String,
    _full_name: String,
    password: String,
    roles: Vec<String>,
    department_id: Option<String>,
    must_change_password: bool,
    state: State<'_, AppState>,
) -> Result<User, String> {
    let db = state.db.lock().await;
    
    // Require admin permission
    let admin = crate::middleware::require_admin(&admin_token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;
    
    // Validate email
    if !email.contains('@') {
        return Err("Invalid email address".to_string());
    }

    // Check if email already exists
    let existing = sqlx::query("SELECT id FROM users WHERE email = ?")
        .bind(&email)
        .fetch_optional(&db.pool)
        .await
        .map_err(|e| format!("Database error: {}", e))?;
    
    if existing.is_some() {
        return Err("Email already exists".to_string());
    }

    // Validate password strength
    if password.len() < 8 {
        return Err("Password must be at least 8 characters".to_string());
    }

    // Hash password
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
    .bind(&email)
    .bind(&password_hash)
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create user: {}", e))?;

    // Assign roles
    for role_id in &roles {
        sqlx::query(
            r#"
            INSERT INTO user_roles (user_id, role_id, assigned_at)
            VALUES (?, ?, ?)
            "#,
        )
        .bind(&user_id)
        .bind(role_id)
        .bind(&now)
        .execute(&db.pool)
        .await
        .map_err(|e| format!("Failed to assign role: {}", e))?;
    }

    // Assign department if provided
    if let Some(dept_id) = &department_id {
        sqlx::query(
            r#"
            INSERT INTO user_departments (user_id, department_id, assigned_at)
            VALUES (?, ?, ?)
            "#,
        )
        .bind(&user_id)
        .bind(dept_id)
        .bind(&now)
        .execute(&db.pool)
        .await
        .map_err(|e| format!("Failed to assign department: {}", e))?;
    }

    // Initialize account status
    sqlx::query(
        r#"
        INSERT INTO user_account_status (user_id, is_locked, failed_login_attempts, must_change_password, created_at, updated_at)
        VALUES (?, 0, 0, ?, ?, ?)
        "#,
    )
    .bind(&user_id)
    .bind(if must_change_password { 1 } else { 0 })
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to initialize account status: {}", e))?;

    // Log audit
    log_audit(&db.pool, Some(&admin.id), "USER_CREATED_BY_ADMIN", &format!("Created user: {}", email), None).await?;

    // Build complete user object with roles and permissions
    build_user_object(&user_id, &email, false, &now, &db.pool).await
}

#[tauri::command]
pub async fn login_user(
    email: String,
    password: String,
    device_fingerprint: String,
    state: State<'_, AppState>,
) -> Result<LoginResponse, String> {
    let db = state.db.lock().await;

    // Find user
    let row = sqlx::query(
        r#"
        SELECT id, email, password_hash, mfa_enabled, created_at
        FROM users
        WHERE email = ?
        "#,
    )
    .bind(&email)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| format!("Database error: {}", e))?
    .ok_or_else(|| "Invalid credentials".to_string())?;

    let user_id: String = row.get("id");
    let password_hash: String = row.get("password_hash");
    let mfa_enabled: bool = row.get::<i64, _>("mfa_enabled") != 0;
    let created_at: String = row.get("created_at");

    // Verify password
    let valid = CryptoService::verify_password(&password, &password_hash)
        .map_err(|e| e.to_string())?;

    if !valid {
        return Err("Invalid credentials".to_string());
    }

    // Check device trust
    let device_trust = check_or_create_device(&db.pool, &user_id, &device_fingerprint).await?;

    // Generate session token
    let token = CryptoService::generate_token();
    let expires_at = chrono::Utc::now() + chrono::Duration::hours(24);

    // Get or create device
    let device_id = get_device_id(&db.pool, &user_id, &device_fingerprint).await?;

    // Create session
    let session_id = Uuid::new_v4().to_string();
    sqlx::query(
        r#"
        INSERT INTO sessions (id, user_id, device_id, token, expires_at, created_at)
        VALUES (?, ?, ?, ?, ?, datetime('now'))
        "#,
    )
    .bind(&session_id)
    .bind(&user_id)
    .bind(&device_id)
    .bind(&token)
    .bind(expires_at.to_rfc3339())
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create session: {}", e))?;

    // Log audit
    log_audit(&db.pool, Some(&user_id), "USER_LOGIN", &email, Some(&device_fingerprint)).await?;

    // Build complete user object with roles and permissions
    let user = build_user_object(&user_id, &email, mfa_enabled, &created_at, &db.pool).await?;

    Ok(LoginResponse {
        user,
        token,
        requires_mfa: mfa_enabled && !device_trust.trusted,
        device_trusted: device_trust.trusted,
    })
}

#[tauri::command]
pub async fn setup_mfa(
    user_id: String,
    state: State<'_, AppState>,
) -> Result<MfaSetupResponse, String> {
    let db = state.db.lock().await;

    // Generate MFA secret
    let secret = CryptoService::generate_token();
    
    // Update user with MFA secret
    sqlx::query(
        r#"
        UPDATE users
        SET mfa_secret = ?, mfa_enabled = 1
        WHERE id = ?
        "#,
    )
    .bind(&secret)
    .bind(&user_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to setup MFA: {}", e))?;

    // Generate QR code URL (using standard TOTP format)
    let qr_url = format!("otpauth://totp/UOP:{}?secret={}&issuer=UOP", user_id, secret);

    // Log audit
    log_audit(&db.pool, Some(&user_id), "MFA_SETUP", "MFA enabled", None).await?;

    Ok(MfaSetupResponse {
        secret,
        qr_code_url: qr_url,
    })
}

#[tauri::command]
pub async fn verify_mfa(
    user_id: String,
    code: String,
    state: State<'_, AppState>,
) -> Result<bool, String> {
    let db = state.db.lock().await;

    // Get user's MFA secret
    let row = sqlx::query(
        r#"
        SELECT mfa_secret
        FROM users
        WHERE id = ?
        "#,
    )
    .bind(&user_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| format!("Database error: {}", e))?
    .ok_or_else(|| "User not found".to_string())?;

    let mfa_secret: Option<String> = row.get("mfa_secret");
    let mfa_secret = mfa_secret.ok_or_else(|| "MFA not setup".to_string())?;

    // Verify TOTP code
    let timestamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_secs();

    let valid = verify_totp(&mfa_secret, &code, timestamp);

    if valid {
        log_audit(&db.pool, Some(&user_id), "MFA_VERIFIED", "MFA verification successful", None).await?;
    }

    Ok(valid)
}

#[tauri::command]
pub async fn check_device_trust(
    device_fingerprint: String,
    user_id: String,
    state: State<'_, AppState>,
) -> Result<DeviceTrust, String> {
    let db = state.db.lock().await;
    let trust = check_or_create_device(&db.pool, &user_id, &device_fingerprint).await?;
    Ok(trust)
}

#[tauri::command]
pub async fn logout_user(
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;

    // Delete session
    sqlx::query(
        r#"
        DELETE FROM sessions
        WHERE token = ?
        "#,
    )
    .bind(&token)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to logout: {}", e))?;

    Ok(())
}

// ============================================================================
// PASSWORD RESET SYSTEM (Admin-Controlled)
// ============================================================================

#[derive(Serialize, Deserialize)]
pub struct PasswordResetRequest {
    pub id: String,
    pub user_id: Option<String>,
    pub email: String,
    pub reason: Option<String>,
    pub status: String,
    pub approved_by: Option<String>,
    pub approved_at: Option<String>,
    pub created_at: String,
}

#[derive(Serialize, Deserialize)]
pub struct AccountCreationRequest {
    pub id: String,
    pub email: String,
    pub full_name: String,
    pub department: Option<String>,
    pub position: Option<String>,
    pub manager_email: Option<String>,
    pub business_justification: String,
    pub requested_roles: Option<String>,
    pub status: String,
    pub created_at: String,
}

/// User submits a password reset request (no authentication required)
#[tauri::command]
pub async fn request_password_reset(
    email: String,
    reason: String,
    state: State<'_, AppState>,
) -> Result<String, String> {
    let db = state.db.lock().await;
    
    // Check if user exists
    let user_row = sqlx::query("SELECT id FROM users WHERE email = ?")
        .bind(&email)
        .fetch_optional(&db.pool)
        .await
        .map_err(|e| format!("Database error: {}", e))?;
    
    let user_id = user_row.map(|r| r.get::<String, _>("id"));
    
    if user_id.is_none() {
        // Don't reveal if email exists or not for security
        return Ok("Password reset request submitted. An administrator will review your request.".to_string());
    }
    
    let request_id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();
    
    // Create password reset request
    sqlx::query(
        r#"
        INSERT INTO password_reset_requests (id, user_id, email, reason, status, request_type, created_at)
        VALUES (?, ?, ?, ?, 'pending', 'reset', ?)
        "#,
    )
    .bind(&request_id)
    .bind(&user_id)
    .bind(&email)
    .bind(&reason)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create reset request: {}", e))?;
    
    // Log audit
    log_audit(&db.pool, user_id.as_deref(), "PASSWORD_RESET_REQUESTED", &email, None).await?;
    
    // Send email notification to admins
    send_password_reset_notification_to_admins(&db.pool, &email, &reason).await.ok();
    
    // Check if auto-approval rules apply
    let request_data = serde_json::json!({
        "email": email,
        "reason": reason,
        "user_id": user_id,
    });
    
    if let Ok(Some(action)) = crate::modules::approval_rules::evaluate_approval_rules(
        "password_reset",
        &request_data,
        &db.pool,
    ).await {
        if action == "auto_approve" {
            // Auto-approve the request
            auto_approve_password_reset(&db.pool, &request_id, &email).await.ok();
            return Ok("Password reset request auto-approved. Check your email for the reset link.".to_string());
        }
    }
    
    Ok("Password reset request submitted. An administrator will review your request.".to_string())
}

/// Admin lists all pending password reset requests
#[tauri::command]
pub async fn admin_list_password_reset_requests(
    admin_token: String,
    status: Option<String>,
    state: State<'_, AppState>,
) -> Result<Vec<PasswordResetRequest>, String> {
    let db = state.db.lock().await;
    
    // Require admin permission
    crate::middleware::require_admin(&admin_token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;
    
    let query = if let Some(status_filter) = status {
        sqlx::query(
            r#"
            SELECT id, user_id, email, reason, status, approved_by, approved_at, created_at
            FROM password_reset_requests
            WHERE status = ?
            ORDER BY created_at DESC
            "#,
        )
        .bind(status_filter)
    } else {
        sqlx::query(
            r#"
            SELECT id, user_id, email, reason, status, approved_by, approved_at, created_at
            FROM password_reset_requests
            ORDER BY created_at DESC
            "#,
        )
    };
    
    let rows = query
        .fetch_all(&db.pool)
        .await
        .map_err(|e| format!("Failed to fetch requests: {}", e))?;
    
    let requests = rows.iter().map(|row| {
        PasswordResetRequest {
            id: row.get("id"),
            user_id: row.get("user_id"),
            email: row.get("email"),
            reason: row.get("reason"),
            status: row.get("status"),
            approved_by: row.get("approved_by"),
            approved_at: row.get("approved_at"),
            created_at: row.get("created_at"),
        }
    }).collect();
    
    Ok(requests)
}

/// Admin approves a password reset request and generates a temporary token
#[tauri::command]
pub async fn admin_approve_password_reset(
    admin_token: String,
    request_id: String,
    state: State<'_, AppState>,
) -> Result<String, String> {
    let db = state.db.lock().await;
    
    // Require admin permission
    let admin = crate::middleware::require_admin(&admin_token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;
    
    // Get the request
    let request_row = sqlx::query(
        "SELECT user_id, email, status FROM password_reset_requests WHERE id = ?"
    )
    .bind(&request_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| format!("Database error: {}", e))?
    .ok_or_else(|| "Reset request not found".to_string())?;
    
    let status: String = request_row.get("status");
    if status != "pending" {
        return Err("Request has already been processed".to_string());
    }
    
    let _user_id: Option<String> = request_row.get("user_id");
    let email: String = request_row.get("email");
    
    // Generate reset token (valid for 24 hours)
    let reset_token = CryptoService::generate_token();
    let token_expires = chrono::Utc::now() + chrono::Duration::hours(24);
    let now = chrono::Utc::now().to_rfc3339();
    
    // Update request
    sqlx::query(
        r#"
        UPDATE password_reset_requests
        SET status = 'approved', approved_by = ?, approved_at = ?, reset_token = ?, token_expires_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&admin.id)
    .bind(&now)
    .bind(&reset_token)
    .bind(token_expires.to_rfc3339())
    .bind(&request_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to approve request: {}", e))?;
    
    // Log audit
    log_audit(&db.pool, Some(&admin.id), "PASSWORD_RESET_APPROVED", &format!("Approved reset for: {}", email), None).await?;
    
    // Get user name for email
    let user_name = get_user_name(&db.pool, &email).await.unwrap_or_else(|_| email.clone());
    
    // Send email to user with reset link
    send_password_reset_email(&email, &user_name, &reset_token).await.ok();
    
    Ok(reset_token)
}

/// Admin rejects a password reset request
#[tauri::command]
pub async fn admin_reject_password_reset(
    admin_token: String,
    request_id: String,
    reason: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    
    // Require admin permission
    let admin = crate::middleware::require_admin(&admin_token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;
    
    let now = chrono::Utc::now().to_rfc3339();
    
    // Update request
    sqlx::query(
        r#"
        UPDATE password_reset_requests
        SET status = 'rejected', approved_by = ?, approved_at = ?, rejected_reason = ?
        WHERE id = ?
        "#,
    )
    .bind(&admin.id)
    .bind(&now)
    .bind(&reason)
    .bind(&request_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to reject request: {}", e))?;
    
    // Log audit
    log_audit(&db.pool, Some(&admin.id), "PASSWORD_RESET_REJECTED", &format!("Rejected request: {}", request_id), Some(&reason)).await?;
    
    Ok(())
}

/// User completes password reset with the token provided by admin
#[tauri::command]
pub async fn complete_password_reset(
    reset_token: String,
    new_password: String,
    state: State<'_, AppState>,
) -> Result<String, String> {
    let db = state.db.lock().await;
    
    // Validate password strength
    if new_password.len() < 8 {
        return Err("Password must be at least 8 characters".to_string());
    }
    
    // Find the reset request
    let request_row = sqlx::query(
        r#"
        SELECT id, user_id, email, status, token_expires_at
        FROM password_reset_requests
        WHERE reset_token = ? AND status = 'approved'
        "#,
    )
    .bind(&reset_token)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| format!("Database error: {}", e))?
    .ok_or_else(|| "Invalid or expired reset token".to_string())?;
    
    let request_id: String = request_row.get("id");
    let user_id: Option<String> = request_row.get("user_id");
    let email: String = request_row.get("email");
    let token_expires_at: String = request_row.get("token_expires_at");
    
    // Check if token has expired
    let expires = chrono::DateTime::parse_from_rfc3339(&token_expires_at)
        .map_err(|_| "Invalid token expiration".to_string())?;
    
    if expires < chrono::Utc::now() {
        return Err("Reset token has expired".to_string());
    }
    
    let user_id = user_id.ok_or_else(|| "User not found".to_string())?;
    
    // Hash new password
    let password_hash = CryptoService::hash_password(&new_password)
        .map_err(|e| e.to_string())?;
    
    let now = chrono::Utc::now().to_rfc3339();
    
    // Update user password
    sqlx::query("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?")
        .bind(&password_hash)
        .bind(&now)
        .bind(&user_id)
        .execute(&db.pool)
        .await
        .map_err(|e| format!("Failed to update password: {}", e))?;
    
    // Mark request as completed
    sqlx::query(
        "UPDATE password_reset_requests SET status = 'completed', completed_at = ? WHERE id = ?"
    )
    .bind(&now)
    .bind(&request_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to update request: {}", e))?;
    
    // Reset account status
    sqlx::query(
        r#"
        UPDATE user_account_status
        SET failed_login_attempts = 0, must_change_password = 0, updated_at = ?
        WHERE user_id = ?
        "#,
    )
    .bind(&now)
    .bind(&user_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to update account status: {}", e))?;
    
    // Invalidate all existing sessions for this user
    sqlx::query("DELETE FROM sessions WHERE user_id = ?")
        .bind(&user_id)
        .execute(&db.pool)
        .await
        .map_err(|e| format!("Failed to invalidate sessions: {}", e))?;
    
    // Log audit
    log_audit(&db.pool, Some(&user_id), "PASSWORD_RESET_COMPLETED", &email, None).await?;
    
    Ok("Password successfully reset. Please login with your new password.".to_string())
}

// ============================================================================
// ACCOUNT CREATION REQUEST SYSTEM
// ============================================================================

/// Submit a request for a new account (for users to request through proper channels)
#[tauri::command]
pub async fn submit_account_creation_request(
    email: String,
    full_name: String,
    department: Option<String>,
    position: Option<String>,
    manager_email: Option<String>,
    business_justification: String,
    state: State<'_, AppState>,
) -> Result<String, String> {
    let db = state.db.lock().await;
    
    // Check if email already exists
    let existing = sqlx::query("SELECT id FROM users WHERE email = ?")
        .bind(&email)
        .fetch_optional(&db.pool)
        .await
        .map_err(|e| format!("Database error: {}", e))?;
    
    if existing.is_some() {
        return Err("An account with this email already exists".to_string());
    }
    
    // Check if there's already a pending request
    let pending = sqlx::query(
        "SELECT id FROM account_creation_requests WHERE email = ? AND status = 'pending'"
    )
    .bind(&email)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| format!("Database error: {}", e))?;
    
    if pending.is_some() {
        return Err("There is already a pending request for this email".to_string());
    }
    
    let request_id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();
    
    // Create account request
    sqlx::query(
        r#"
        INSERT INTO account_creation_requests 
        (id, email, full_name, department, position, manager_email, business_justification, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)
        "#,
    )
    .bind(&request_id)
    .bind(&email)
    .bind(&full_name)
    .bind(&department)
    .bind(&position)
    .bind(&manager_email)
    .bind(&business_justification)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create request: {}", e))?;
    
    // Log audit
    log_audit(&db.pool, None, "ACCOUNT_CREATION_REQUESTED", &email, Some(&business_justification)).await?;
    
    // Send email notification to admins
    send_account_creation_notification_to_admins(
        &db.pool,
        &full_name,
        &email,
        department.as_deref(),
        position.as_deref(),
        &business_justification,
    ).await.ok();
    
    Ok("Account creation request submitted successfully. An administrator will review your request.".to_string())
}

/// Admin lists all account creation requests
#[tauri::command]
pub async fn admin_list_account_creation_requests(
    admin_token: String,
    status: Option<String>,
    state: State<'_, AppState>,
) -> Result<Vec<AccountCreationRequest>, String> {
    let db = state.db.lock().await;
    
    // Require admin permission
    crate::middleware::require_admin(&admin_token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;
    
    let query = if let Some(status_filter) = status {
        sqlx::query(
            r#"
            SELECT id, email, full_name, department, position, manager_email, business_justification, requested_roles, status, created_at
            FROM account_creation_requests
            WHERE status = ?
            ORDER BY created_at DESC
            "#,
        )
        .bind(status_filter)
    } else {
        sqlx::query(
            r#"
            SELECT id, email, full_name, department, position, manager_email, business_justification, requested_roles, status, created_at
            FROM account_creation_requests
            ORDER BY created_at DESC
            "#,
        )
    };
    
    let rows = query
        .fetch_all(&db.pool)
        .await
        .map_err(|e| format!("Failed to fetch requests: {}", e))?;
    
    let requests = rows.iter().map(|row| {
        AccountCreationRequest {
            id: row.get("id"),
            email: row.get("email"),
            full_name: row.get("full_name"),
            department: row.get("department"),
            position: row.get("position"),
            manager_email: row.get("manager_email"),
            business_justification: row.get("business_justification"),
            requested_roles: row.get("requested_roles"),
            status: row.get("status"),
            created_at: row.get("created_at"),
        }
    }).collect();
    
    Ok(requests)
}

// Helper functions
async fn check_or_create_device(
    pool: &sqlx::Pool<sqlx::Sqlite>,
    user_id: &str,
    fingerprint: &str,
) -> Result<DeviceTrust, String> {
    // Check if device exists
    let row = sqlx::query(
        r#"
        SELECT trust_level, last_seen
        FROM devices
        WHERE user_id = ? AND fingerprint = ?
        "#,
    )
    .bind(user_id)
    .bind(fingerprint)
    .fetch_optional(pool)
    .await
    .map_err(|e| format!("Database error: {}", e))?;

    if let Some(row) = row {
        let trust_level: i64 = row.get("trust_level");
        
        // Update last seen
        sqlx::query(
            r#"
            UPDATE devices
            SET last_seen = datetime('now')
            WHERE user_id = ? AND fingerprint = ?
            "#,
        )
        .bind(user_id)
        .bind(fingerprint)
        .execute(pool)
        .await
        .map_err(|e| format!("Failed to update device: {}", e))?;

        Ok(DeviceTrust {
            trusted: trust_level >= 70,
            trust_level: trust_level as i32,
            requires_mfa: trust_level < 70,
        })
    } else {
        // Create new device with base trust level
        let device_id = Uuid::new_v4().to_string();
        let base_trust_level = 50;

        sqlx::query(
            r#"
            INSERT INTO devices (id, user_id, fingerprint, trust_level, last_seen, created_at)
            VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))
            "#,
        )
        .bind(&device_id)
        .bind(user_id)
        .bind(fingerprint)
        .bind(base_trust_level)
        .execute(pool)
        .await
        .map_err(|e| format!("Failed to create device: {}", e))?;

        Ok(DeviceTrust {
            trusted: false,
            trust_level: base_trust_level,
            requires_mfa: true,
        })
    }
}

async fn get_device_id(
    pool: &sqlx::Pool<sqlx::Sqlite>,
    user_id: &str,
    fingerprint: &str,
) -> Result<String, String> {
    let row = sqlx::query(
        r#"
        SELECT id FROM devices WHERE user_id = ? AND fingerprint = ?
        "#,
    )
    .bind(user_id)
    .bind(fingerprint)
    .fetch_one(pool)
    .await
    .map_err(|e| format!("Device not found: {}", e))?;

    Ok(row.get("id"))
}

async fn log_audit(
    pool: &sqlx::Pool<sqlx::Sqlite>,
    user_id: Option<&str>,
    action: &str,
    resource: &str,
    details: Option<&str>,
) -> Result<(), String> {
    let audit_id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO audit_logs (id, user_id, action, resource, details, timestamp)
        VALUES (?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&audit_id)
    .bind(user_id)
    .bind(action)
    .bind(resource)
    .bind(details)
    .bind(&now)
    .execute(pool)
    .await
    .map_err(|e| format!("Failed to log audit: {}", e))?;

    Ok(())
}

fn verify_totp(secret: &str, code: &str, timestamp: u64) -> bool {
    let time_step: u64 = 30;
    let digits = 6;
    
    // Check current time and ±1 time step for clock drift
    for offset in [-1, 0, 1] {
        let t = ((timestamp as i64 + offset * (time_step as i64)) / (time_step as i64)) as u64;
        let expected = totp_custom::<Sha512>(time_step, digits, secret.as_bytes(), t);
        if expected == code {
            return true;
        }
    }
    
    false
}

// ============================================================================
// EMAIL NOTIFICATION HELPERS
// ============================================================================

async fn get_user_name(_pool: &Pool<Sqlite>, email: &str) -> Result<String, String> {
    // Try to get full name from users or just use email
    Ok(email.split('@').next().unwrap_or(email).to_string())
}

async fn get_admin_emails(pool: &Pool<Sqlite>) -> Result<Vec<(String, String)>, String> {
    let rows = sqlx::query(
        r#"
        SELECT DISTINCT u.email
        FROM users u
        INNER JOIN user_roles ur ON u.id = ur.user_id
        WHERE ur.role_id = 'admin'
        "#,
    )
    .fetch_all(pool)
    .await
    .map_err(|e| format!("Failed to fetch admin emails: {}", e))?;

    let admins = rows
        .iter()
        .map(|row| {
            let email: String = row.get("email");
            let name = email.split('@').next().unwrap_or("Admin").to_string();
            (email, name)
        })
        .collect();

    Ok(admins)
}

async fn send_password_reset_notification_to_admins(
    pool: &Pool<Sqlite>,
    user_email: &str,
    reason: &str,
) -> Result<(), String> {
    let email_service = crate::notifications::EmailService::from_env().ok();
    if email_service.is_none() {
        // Email not configured, skip silently
        return Ok(());
    }
    let email_service = email_service.unwrap();

    let admins = get_admin_emails(pool).await?;

    for (admin_email, admin_name) in admins {
        email_service
            .send_password_reset_request_to_admin(&admin_email, &admin_name, user_email, reason)
            .await
            .ok();
    }

    Ok(())
}

async fn send_password_reset_email(
    user_email: &str,
    user_name: &str,
    reset_token: &str,
) -> Result<(), String> {
    let email_service = crate::notifications::EmailService::from_env().ok();
    if email_service.is_none() {
        // Email not configured, skip silently
        return Ok(());
    }
    let email_service = email_service.unwrap();

    // For desktop app: send reset token directly (no web links)
    email_service
        .send_password_reset_approved(user_email, user_name, &reset_token)
        .await
}

async fn send_account_creation_notification_to_admins(
    pool: &Pool<Sqlite>,
    employee_name: &str,
    employee_email: &str,
    department: Option<&str>,
    position: Option<&str>,
    justification: &str,
) -> Result<(), String> {
    let email_service = crate::notifications::EmailService::from_env().ok();
    if email_service.is_none() {
        // Email not configured, skip silently
        return Ok(());
    }
    let email_service = email_service.unwrap();

    let admins = get_admin_emails(pool).await?;

    for (admin_email, admin_name) in admins {
        email_service
            .send_account_creation_request_to_admin(
                &admin_email,
                &admin_name,
                employee_name,
                employee_email,
                department,
                position,
                justification,
            )
            .await
            .ok();
    }

    Ok(())
}

async fn auto_approve_password_reset(
    pool: &Pool<Sqlite>,
    request_id: &str,
    email: &str,
) -> Result<String, String> {
    // Generate reset token
    let reset_token = CryptoService::generate_token();
    let token_expires = chrono::Utc::now() + chrono::Duration::hours(24);
    let now = chrono::Utc::now().to_rfc3339();

    // Update request
    sqlx::query(
        r#"
        UPDATE password_reset_requests
        SET status = 'approved', approved_by = 'system', approved_at = ?, reset_token = ?, token_expires_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&now)
    .bind(&reset_token)
    .bind(token_expires.to_rfc3339())
    .bind(request_id)
    .execute(pool)
    .await
    .map_err(|e| format!("Failed to auto-approve: {}", e))?;

    // Log audit
    log_audit(pool, None, "PASSWORD_RESET_AUTO_APPROVED", &format!("Auto-approved for: {}", email), None).await?;

    // Send email with reset link
    let user_name = get_user_name(pool, email).await.unwrap_or_else(|_| email.to_string());
    send_password_reset_email(email, &user_name, &reset_token).await.ok();

    Ok(reset_token)
}
