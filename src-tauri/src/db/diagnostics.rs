use sqlx::{Pool, Sqlite};
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
pub struct DatabaseDiagnostics {
    pub tables_count: i64,
    pub users_count: i64,
    pub roles_count: i64,
    pub roles_list: Vec<String>,
    pub user_roles_count: i64,
    pub has_admin_role: bool,
    pub foreign_keys_enabled: bool,
    pub orphaned_user_roles: Vec<OrphanedRecord>,
    pub missing_role_references: Vec<String>,
    pub issues: Vec<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct OrphanedRecord {
    pub user_id: String,
    pub role_id: String,
    pub issue: String,
}

pub async fn run_database_diagnostics(pool: &Pool<Sqlite>) -> Result<DatabaseDiagnostics, sqlx::Error> {
    let mut issues = Vec::new();

    // Check if foreign keys are enabled
    let fk_enabled: i64 = sqlx::query_scalar("PRAGMA foreign_keys")
        .fetch_one(pool)
        .await?;
    let foreign_keys_enabled = fk_enabled == 1;

    if !foreign_keys_enabled {
        issues.push("⚠️ Foreign keys are DISABLED".to_string());
    }

    // Count tables
    let tables_count: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
    )
    .fetch_one(pool)
    .await?;

    if tables_count < 10 {
        issues.push(format!("⚠️ Only {} tables found - database may be incomplete", tables_count));
    }

    // Check users table
    let users_count: i64 = match sqlx::query_scalar("SELECT COUNT(*) FROM users")
        .fetch_one(pool)
        .await
    {
        Ok(count) => count,
        Err(e) => {
            issues.push(format!("❌ Users table error: {}", e));
            0
        }
    };

    // Check roles table
    let roles_count: i64 = match sqlx::query_scalar("SELECT COUNT(*) FROM roles")
        .fetch_one(pool)
        .await
    {
        Ok(count) => count,
        Err(e) => {
            issues.push(format!("❌ Roles table error: {}", e));
            0
        }
    };

    // Get list of roles
    let roles_list: Vec<String> = sqlx::query_scalar("SELECT id FROM roles")
        .fetch_all(pool)
        .await
        .unwrap_or_default();

    // Check if admin role exists
    let has_admin_role = roles_list.contains(&"admin".to_string());
    if !has_admin_role {
        issues.push("❌ CRITICAL: 'admin' role is MISSING from roles table".to_string());
    }

    // Check for expected default roles
    let expected_roles = vec!["admin", "executive", "manager", "supervisor", "analyst", "contributor", "auditor"];
    for expected in &expected_roles {
        if !roles_list.contains(&expected.to_string()) {
            issues.push(format!("⚠️ Default role '{}' is missing", expected));
        }
    }

    // Check user_roles table
    let user_roles_count: i64 = match sqlx::query_scalar("SELECT COUNT(*) FROM user_roles")
        .fetch_one(pool)
        .await
    {
        Ok(count) => count,
        Err(e) => {
            issues.push(format!("❌ User_roles table error: {}", e));
            0
        }
    };

    // Find orphaned user_roles (references to non-existent users or roles)
    let mut orphaned_user_roles = Vec::new();

    // Check for user_roles with missing user references
    let orphaned_users: Vec<(String, String)> = sqlx::query_as(
        r#"
        SELECT ur.user_id, ur.role_id
        FROM user_roles ur
        LEFT JOIN users u ON ur.user_id = u.id
        WHERE u.id IS NULL
        "#
    )
    .fetch_all(pool)
    .await
    .unwrap_or_default();

    for (user_id, role_id) in orphaned_users {
        orphaned_user_roles.push(OrphanedRecord {
            user_id: user_id.clone(),
            role_id: role_id.clone(),
            issue: "User does not exist".to_string(),
        });
        issues.push(format!("❌ Orphaned user_role: user_id='{}' does not exist", user_id));
    }

    // Check for user_roles with missing role references
    let orphaned_roles: Vec<(String, String)> = sqlx::query_as(
        r#"
        SELECT ur.user_id, ur.role_id
        FROM user_roles ur
        LEFT JOIN roles r ON ur.role_id = r.id
        WHERE r.id IS NULL
        "#
    )
    .fetch_all(pool)
    .await
    .unwrap_or_default();

    let mut missing_role_references = Vec::new();
    for (user_id, role_id) in orphaned_roles {
        orphaned_user_roles.push(OrphanedRecord {
            user_id: user_id.clone(),
            role_id: role_id.clone(),
            issue: "Role does not exist".to_string(),
        });
        missing_role_references.push(role_id.clone());
        issues.push(format!("❌ CRITICAL: user_role references missing role '{}'", role_id));
    }

    // Check for admin users
    let admin_count: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM user_roles WHERE role_id = 'admin'"
    )
    .fetch_one(pool)
    .await
    .unwrap_or(0);

    if admin_count == 0 {
        issues.push("⚠️ No admin users found in the system".to_string());
    }

    // Check foreign key violations
    let fk_check: Vec<(String,)> = sqlx::query_as("PRAGMA foreign_key_check")
        .fetch_all(pool)
        .await
        .unwrap_or_default();

    if !fk_check.is_empty() {
        issues.push(format!("❌ CRITICAL: {} foreign key violations detected", fk_check.len()));
    }

    Ok(DatabaseDiagnostics {
        tables_count,
        users_count,
        roles_count,
        roles_list,
        user_roles_count,
        has_admin_role,
        foreign_keys_enabled,
        orphaned_user_roles,
        missing_role_references,
        issues,
    })
}
