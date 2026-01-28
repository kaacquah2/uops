use sqlx::{Pool, Sqlite};
use crate::error::AppResult;

/// Check if this is the first run (no users exist)
pub async fn is_first_run(pool: &Pool<Sqlite>) -> AppResult<bool> {
    let count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM users")
        .fetch_one(pool)
        .await?;
    
    Ok(count == 0)
}

/// Check if any admin users exist
pub async fn has_admin_user(pool: &Pool<Sqlite>) -> AppResult<bool> {
    let count: i64 = sqlx::query_scalar(
        r#"
        SELECT COUNT(*)
        FROM user_roles
        WHERE role_id = 'admin'
        "#,
    )
    .fetch_one(pool)
    .await?;
    
    Ok(count > 0)
}

/// Ensure the admin role exists in the database
async fn ensure_admin_role_exists(pool: &Pool<Sqlite>) -> AppResult<()> {
    let now = chrono::Utc::now().to_rfc3339();
    
    // Check if admin role exists
    let admin_exists: Option<(String,)> = sqlx::query_as(
        "SELECT id FROM roles WHERE id = 'admin'"
    )
    .fetch_optional(pool)
    .await?;
    
    if admin_exists.is_none() {
        // Create the admin role
        sqlx::query(
            r#"
            INSERT INTO roles (id, name, description, permissions, is_default, created_at)
            VALUES ('admin', 'Administrator', 'Full system administrator with all permissions', '["*"]', 0, ?)
            "#,
        )
        .bind(&now)
        .execute(pool)
        .await?;
    }
    
    Ok(())
}

/// Make a user an admin (used during first setup)
pub async fn make_user_admin(user_id: &str, pool: &Pool<Sqlite>) -> AppResult<()> {
    let now = chrono::Utc::now().to_rfc3339();
    
    // Ensure admin role exists before assigning
    ensure_admin_role_exists(pool).await?;
    
    // Remove any existing roles
    sqlx::query("DELETE FROM user_roles WHERE user_id = ?")
        .bind(user_id)
        .execute(pool)
        .await?;
    
    // Add admin role
    sqlx::query(
        r#"
        INSERT INTO user_roles (user_id, role_id, assigned_at)
        VALUES (?, 'admin', ?)
        "#,
    )
    .bind(user_id)
    .bind(&now)
    .execute(pool)
    .await?;
    
    Ok(())
}

// Tauri commands

use tauri::State;
use crate::AppState;

#[tauri::command]
pub async fn check_setup_status(
    state: State<'_, AppState>,
) -> Result<serde_json::Value, String> {
    let db = state.db.lock().await;
    
    let is_first = is_first_run(&db.pool)
        .await
        .map_err(|e| e.to_string())?;
    
    let has_admin = if !is_first {
        has_admin_user(&db.pool)
            .await
            .map_err(|e| e.to_string())?
    } else {
        false
    };
    
    Ok(serde_json::json!({
        "is_first_run": is_first,
        "has_admin": has_admin,
        "needs_setup": !has_admin
    }))
}

#[tauri::command]
pub async fn complete_initial_setup(
    user_id: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    
    // Only allow if no admin exists
    let has_admin = has_admin_user(&db.pool)
        .await
        .map_err(|e| e.to_string())?;
    
    if has_admin {
        return Err("Setup already completed. An admin user exists.".to_string());
    }
    
    // Verify user exists before attempting to make them admin
    let user_exists: Option<(String,)> = sqlx::query_as(
        "SELECT id FROM users WHERE id = ?"
    )
    .bind(&user_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| format!("Database error checking user: {}", e))?;
    
    if user_exists.is_none() {
        return Err(format!("User with ID '{}' not found in database. Please log in first.", user_id));
    }
    
    make_user_admin(&user_id, &db.pool)
        .await
        .map_err(|e| e.to_string())?;
    
    Ok(())
}

/// Create initial admin user with specific credentials (only works if no admin exists)
#[tauri::command]
pub async fn create_initial_admin_user(
    email: String,
    password: String,
    state: State<'_, AppState>,
) -> Result<serde_json::Value, String> {
    use uuid::Uuid;
    use crate::crypto::CryptoService;
    
    let db = state.db.lock().await;
    
    // Only allow if no admin exists
    let has_admin = has_admin_user(&db.pool)
        .await
        .map_err(|e| e.to_string())?;
    
    if has_admin {
        return Err("Setup already completed. An admin user already exists.".to_string());
    }
    
    // Validate email
    if !email.contains('@') {
        return Err("Invalid email address".to_string());
    }
    
    // Check if email already exists
    let existing: Option<(String,)> = sqlx::query_as("SELECT id FROM users WHERE email = ?")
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
    
    // Ensure admin role exists before creating user
    ensure_admin_role_exists(&db.pool)
        .await
        .map_err(|e| format!("Failed to ensure admin role exists: {}", e))?;
    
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
    
    // Assign admin role
    sqlx::query(
        r#"
        INSERT INTO user_roles (user_id, role_id, assigned_at)
        VALUES (?, 'admin', ?)
        "#,
    )
    .bind(&user_id)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to assign admin role: {}", e))?;
    
    Ok(serde_json::json!({
        "id": user_id,
        "email": email,
        "role": "admin",
        "created_at": now
    }))
}

/// Seed demo users with Gmail addresses for testing (admin only)
#[tauri::command]
pub async fn seed_demo_users(
    state: State<'_, AppState>,
) -> Result<serde_json::Value, String> {
    let db = state.db.lock().await;
    let now = chrono::Utc::now().to_rfc3339();
    
    // Demo users data: (id, email, role_id)
    let demo_users = vec![
        // Executive Team
        ("user-ceo-001", "uop.ceo.demo@gmail.com", "ceo"),
        ("user-cfo-001", "uop.cfo.demo@gmail.com", "cfo"),
        ("user-exec-001", "uop.executive.demo@gmail.com", "executive"),
        // HR Department
        ("user-hr-mgr-001", "uop.hr.manager@gmail.com", "hr_manager"),
        ("user-recruiter-001", "uop.recruiter.demo@gmail.com", "recruiter"),
        ("user-recruiter-002", "uop.recruiter2.demo@gmail.com", "recruiter"),
        // Finance Department
        ("user-fin-mgr-001", "uop.finance.manager@gmail.com", "finance_manager"),
        ("user-accountant-001", "uop.accountant.demo@gmail.com", "accountant"),
        ("user-accountant-002", "uop.accountant2.demo@gmail.com", "accountant"),
        // IT Department
        ("user-it-mgr-001", "uop.it.manager@gmail.com", "it_manager"),
        ("user-it-support-001", "uop.it.support@gmail.com", "it_support"),
        ("user-it-support-002", "uop.it.support2@gmail.com", "it_support"),
        // Legal Department
        ("user-legal-001", "uop.legal.counsel@gmail.com", "legal_counsel"),
        ("user-paralegal-001", "uop.paralegal.demo@gmail.com", "paralegal"),
        // Operations Department
        ("user-ops-mgr-001", "uop.operations.manager@gmail.com", "operations_manager"),
        ("user-process-001", "uop.process.analyst@gmail.com", "process_analyst"),
        // Sales Department
        ("user-sales-mgr-001", "uop.sales.manager@gmail.com", "sales_manager"),
        ("user-sales-rep-001", "uop.sales.rep@gmail.com", "sales_rep"),
        ("user-sales-rep-002", "uop.sales.rep2@gmail.com", "sales_rep"),
        // Marketing Department
        ("user-mkt-mgr-001", "uop.marketing.manager@gmail.com", "marketing_manager"),
        ("user-content-001", "uop.content.creator@gmail.com", "content_creator"),
        ("user-content-002", "uop.content.creator2@gmail.com", "content_creator"),
        // General Staff
        ("user-manager-001", "uop.dept.manager@gmail.com", "manager"),
        ("user-supervisor-001", "uop.team.supervisor@gmail.com", "supervisor"),
        ("user-analyst-001", "uop.data.analyst@gmail.com", "analyst"),
        ("user-contributor-001", "uop.team.member@gmail.com", "contributor"),
        ("user-contributor-002", "uop.team.member2@gmail.com", "contributor"),
        ("user-auditor-001", "uop.internal.auditor@gmail.com", "auditor"),
    ];
    
    let placeholder_hash = "$argon2id$v=19$m=19456,t=2,p=1$placeholder";
    let mut created_count = 0;
    let mut skipped_count = 0;
    
    for (user_id, email, role_id) in &demo_users {
        // Check if user already exists
        let existing: Option<(String,)> = sqlx::query_as("SELECT id FROM users WHERE id = ? OR email = ?")
            .bind(user_id)
            .bind(email)
            .fetch_optional(&db.pool)
            .await
            .map_err(|e| format!("Database error: {}", e))?;
        
        if existing.is_some() {
            skipped_count += 1;
            continue;
        }
        
        // Ensure the role exists
        let role_exists: Option<(String,)> = sqlx::query_as("SELECT id FROM roles WHERE id = ?")
            .bind(role_id)
            .fetch_optional(&db.pool)
            .await
            .map_err(|e| format!("Database error: {}", e))?;
        
        if role_exists.is_none() {
            // Skip if role doesn't exist
            skipped_count += 1;
            continue;
        }
        
        // Insert user
        sqlx::query(
            r#"
            INSERT INTO users (id, email, password_hash, mfa_enabled, created_at, updated_at)
            VALUES (?, ?, ?, 0, ?, ?)
            "#,
        )
        .bind(user_id)
        .bind(email)
        .bind(placeholder_hash)
        .bind(&now)
        .bind(&now)
        .execute(&db.pool)
        .await
        .map_err(|e| format!("Failed to create user {}: {}", email, e))?;
        
        // Assign role
        sqlx::query(
            r#"
            INSERT INTO user_roles (user_id, role_id, assigned_at)
            VALUES (?, ?, ?)
            "#,
        )
        .bind(user_id)
        .bind(role_id)
        .bind(&now)
        .execute(&db.pool)
        .await
        .map_err(|e| format!("Failed to assign role {} to {}: {}", role_id, email, e))?;
        
        created_count += 1;
    }
    
    Ok(serde_json::json!({
        "success": true,
        "created": created_count,
        "skipped": skipped_count,
        "total": demo_users.len()
    }))
}
