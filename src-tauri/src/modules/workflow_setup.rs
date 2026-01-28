// Approval Workflow Setup Module
// Admin commands to configure manager relationships and organizational role holders

use serde::{Deserialize, Serialize};
use sqlx::Row;
use tauri::State;
use uuid::Uuid;

use crate::middleware::validate_session;
use crate::permissions;
use crate::AppState;

// ============================================
// MANAGER RELATIONSHIP MANAGEMENT
// ============================================

#[derive(Serialize, Deserialize, Debug)]
pub struct ManagerRelationship {
    pub employee_id: String,
    pub employee_email: String,
    pub manager_id: Option<String>,
    pub manager_email: Option<String>,
}

/// Get all manager relationships
#[tauri::command]
pub async fn get_manager_relationships(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<ManagerRelationship>, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Check admin permission
    if !permissions::has_role(&user.id, "admin", &db.pool).await.map_err(|e| e.to_string())? {
        return Err("Admin permission required".to_string());
    }

    let rows = sqlx::query(
        r#"
        SELECT 
            er.user_id as employee_id,
            u.email as employee_email,
            er.manager_id,
            m.email as manager_email
        FROM employee_records er
        JOIN users u ON er.user_id = u.id
        LEFT JOIN users m ON er.manager_id = m.id
        ORDER BY u.email
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    let relationships = rows
        .into_iter()
        .map(|row| ManagerRelationship {
            employee_id: row.try_get("employee_id").unwrap(),
            employee_email: row.try_get("employee_email").unwrap(),
            manager_id: row.try_get("manager_id").ok(),
            manager_email: row.try_get("manager_email").ok(),
        })
        .collect();

    Ok(relationships)
}

/// Assign manager to employee
#[tauri::command]
pub async fn assign_manager(
    employee_id: String,
    manager_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Check admin permission
    if !permissions::has_role(&user.id, "admin", &db.pool).await.map_err(|e| e.to_string())? {
        return Err("Admin permission required".to_string());
    }

    // Verify employee exists
    let employee_exists = sqlx::query_scalar::<_, i64>(
        "SELECT COUNT(*) FROM employee_records WHERE user_id = ?"
    )
    .bind(&employee_id)
    .fetch_one(&db.pool)
    .await
    .map_err(|e| e.to_string())? > 0;

    if !employee_exists {
        return Err(format!("Employee record not found for user_id: {}", employee_id));
    }

    // Verify manager exists
    let manager_exists = sqlx::query_scalar::<_, i64>(
        "SELECT COUNT(*) FROM users WHERE id = ?"
    )
    .bind(&manager_id)
    .fetch_one(&db.pool)
    .await
    .map_err(|e| e.to_string())? > 0;

    if !manager_exists {
        return Err(format!("Manager user not found: {}", manager_id));
    }

    // Check for circular reference (employee cannot be their own manager)
    if employee_id == manager_id {
        return Err("Employee cannot be their own manager".to_string());
    }

    // Update manager_id
    sqlx::query(
        "UPDATE employee_records SET manager_id = ? WHERE user_id = ?"
    )
    .bind(&manager_id)
    .bind(&employee_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

/// Bulk assign manager to multiple employees
#[tauri::command]
pub async fn bulk_assign_manager(
    employee_ids: Vec<String>,
    manager_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<usize, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Check admin permission
    if !permissions::has_role(&user.id, "admin", &db.pool).await.map_err(|e| e.to_string())? {
        return Err("Admin permission required".to_string());
    }

    let mut updated_count = 0;

    for employee_id in employee_ids {
        // Skip if employee is same as manager
        if employee_id == manager_id {
            continue;
        }

        let result = sqlx::query(
            "UPDATE employee_records SET manager_id = ? WHERE user_id = ?"
        )
        .bind(&manager_id)
        .bind(&employee_id)
        .execute(&db.pool)
        .await;

        if result.is_ok() && result.unwrap().rows_affected() > 0 {
            updated_count += 1;
        }
    }

    Ok(updated_count)
}

// ============================================
// ORGANIZATIONAL ROLE HOLDERS MANAGEMENT
// ============================================

#[derive(Serialize, Deserialize, Debug)]
pub struct OrganizationRoleHolder {
    pub id: String,
    pub role_id: String,
    pub role_name: Option<String>,
    pub user_id: String,
    pub user_email: String,
    pub department_id: Option<String>,
    pub department_name: Option<String>,
    pub is_primary: bool,
    pub active: bool,
    pub assigned_at: String,
    pub assigned_by: String,
    pub notes: Option<String>,
}

/// Get all organizational role holders
#[tauri::command]
pub async fn get_organization_role_holders(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<OrganizationRoleHolder>, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Check admin permission
    if !permissions::has_role(&user.id, "admin", &db.pool).await.map_err(|e| e.to_string())? {
        return Err("Admin permission required".to_string());
    }

    let rows = sqlx::query(
        r#"
        SELECT 
            orh.id,
            orh.role_id,
            r.name as role_name,
            orh.user_id,
            u.email as user_email,
            orh.department_id,
            d.name as department_name,
            orh.is_primary,
            orh.active,
            orh.assigned_at,
            orh.assigned_by,
            orh.notes
        FROM organization_role_holders orh
        JOIN users u ON orh.user_id = u.id
        LEFT JOIN roles r ON orh.role_id = r.id
        LEFT JOIN departments d ON orh.department_id = d.id
        ORDER BY orh.role_id, orh.is_primary DESC
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    let role_holders = rows
        .into_iter()
        .map(|row| OrganizationRoleHolder {
            id: row.try_get("id").unwrap(),
            role_id: row.try_get("role_id").unwrap(),
            role_name: row.try_get("role_name").ok(),
            user_id: row.try_get("user_id").unwrap(),
            user_email: row.try_get("user_email").unwrap(),
            department_id: row.try_get("department_id").ok(),
            department_name: row.try_get("department_name").ok(),
            is_primary: row.try_get::<i64, _>("is_primary").unwrap() == 1,
            active: row.try_get::<i64, _>("active").unwrap() == 1,
            assigned_at: row.try_get("assigned_at").unwrap(),
            assigned_by: row.try_get("assigned_by").unwrap(),
            notes: row.try_get("notes").ok(),
        })
        .collect();

    Ok(role_holders)
}

/// Assign organizational role holder
#[tauri::command]
pub async fn assign_organization_role_holder(
    role_id: String,
    user_id: String,
    department_id: Option<String>,
    is_primary: bool,
    notes: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<String, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Check admin permission
    if !permissions::has_role(&user.id, "admin", &db.pool).await.map_err(|e| e.to_string())? {
        return Err("Admin permission required".to_string());
    }

    // Verify role exists
    let role_exists = sqlx::query_scalar::<_, i64>(
        "SELECT COUNT(*) FROM roles WHERE id = ?"
    )
    .bind(&role_id)
    .fetch_one(&db.pool)
    .await
    .map_err(|e| e.to_string())? > 0;

    if !role_exists {
        return Err(format!("Role not found: {}", role_id));
    }

    // Verify user exists
    let user_exists = sqlx::query_scalar::<_, i64>(
        "SELECT COUNT(*) FROM users WHERE id = ?"
    )
    .bind(&user_id)
    .fetch_one(&db.pool)
    .await
    .map_err(|e| e.to_string())? > 0;

    if !user_exists {
        return Err(format!("User not found: {}", user_id));
    }

    // If department specified, verify it exists
    if let Some(ref dept_id) = department_id {
        let dept_exists = sqlx::query_scalar::<_, i64>(
            "SELECT COUNT(*) FROM departments WHERE id = ?"
        )
        .bind(dept_id)
        .fetch_one(&db.pool)
        .await
        .map_err(|e| e.to_string())? > 0;

        if !dept_exists {
            return Err(format!("Department not found: {}", dept_id));
        }
    }

    // If setting as primary, demote existing primary
    if is_primary {
        if let Some(ref dept_id) = department_id {
            // Department-specific: demote primary in same department
            sqlx::query(
                "UPDATE organization_role_holders SET is_primary = 0 
                 WHERE role_id = ? AND department_id = ? AND is_primary = 1"
            )
            .bind(&role_id)
            .bind(dept_id)
            .execute(&db.pool)
            .await
            .map_err(|e| e.to_string())?;
        } else {
            // Organization-wide: demote primary for this role (where department_id IS NULL)
            sqlx::query(
                "UPDATE organization_role_holders SET is_primary = 0 
                 WHERE role_id = ? AND department_id IS NULL AND is_primary = 1"
            )
            .bind(&role_id)
            .execute(&db.pool)
            .await
            .map_err(|e| e.to_string())?;
        }
    }

    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO organization_role_holders (
            id, role_id, user_id, department_id, is_primary, active,
            assigned_at, assigned_by, notes
        ) VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&role_id)
    .bind(&user_id)
    .bind(&department_id)
    .bind(is_primary as i64)
    .bind(&now)
    .bind(&user.id)
    .bind(&notes)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(id)
}

/// Remove organizational role holder
#[tauri::command]
pub async fn remove_organization_role_holder(
    holder_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Check admin permission
    if !permissions::has_role(&user.id, "admin", &db.pool).await.map_err(|e| e.to_string())? {
        return Err("Admin permission required".to_string());
    }

    // Instead of deleting, mark as inactive
    sqlx::query(
        "UPDATE organization_role_holders SET active = 0 WHERE id = ?"
    )
    .bind(&holder_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

/// Toggle organizational role holder active status
#[tauri::command]
pub async fn toggle_organization_role_holder(
    holder_id: String,
    active: bool,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Check admin permission
    if !permissions::has_role(&user.id, "admin", &db.pool).await.map_err(|e| e.to_string())? {
        return Err("Admin permission required".to_string());
    }

    sqlx::query(
        "UPDATE organization_role_holders SET active = ? WHERE id = ?"
    )
    .bind(active as i64)
    .bind(&holder_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

// ============================================
// SETUP VALIDATION & DIAGNOSTIC
// ============================================

#[derive(Serialize, Deserialize, Debug)]
pub struct WorkflowSetupStatus {
    pub managers_configured: usize,
    pub managers_missing: usize,
    pub role_holders_configured: Vec<String>,
    pub role_holders_missing: Vec<String>,
    pub is_ready: bool,
    pub warnings: Vec<String>,
}

/// Check workflow setup status
#[tauri::command]
pub async fn check_workflow_setup_status(
    token: String,
    state: State<'_, AppState>,
) -> Result<WorkflowSetupStatus, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Check admin permission
    if !permissions::has_role(&user.id, "admin", &db.pool).await.map_err(|e| e.to_string())? {
        return Err("Admin permission required".to_string());
    }

    // Count managers configured
    let managers_configured = sqlx::query_scalar::<_, i64>(
        "SELECT COUNT(*) FROM employee_records WHERE manager_id IS NOT NULL"
    )
    .fetch_one(&db.pool)
    .await
    .map_err(|e| e.to_string())? as usize;

    let managers_missing = sqlx::query_scalar::<_, i64>(
        "SELECT COUNT(*) FROM employee_records WHERE manager_id IS NULL"
    )
    .fetch_one(&db.pool)
    .await
    .map_err(|e| e.to_string())? as usize;

    // Check required organizational roles
    let required_roles = vec![
        "finance_manager",
        "executive",
        "hr_manager",
    ];

    let mut role_holders_configured = Vec::new();
    let mut role_holders_missing = Vec::new();

    for role in &required_roles {
        let count = sqlx::query_scalar::<_, i64>(
            "SELECT COUNT(*) FROM organization_role_holders WHERE role_id = ? AND active = 1"
        )
        .bind(role)
        .fetch_one(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

        if count > 0 {
            role_holders_configured.push(role.to_string());
        } else {
            role_holders_missing.push(role.to_string());
        }
    }

    // Generate warnings
    let mut warnings = Vec::new();

    if managers_missing > 0 {
        warnings.push(format!(
            "{} employees have no assigned manager. They won't be able to create approval requests.",
            managers_missing
        ));
    }

    for missing_role in &role_holders_missing {
        warnings.push(format!(
            "No active {} assigned. Approvals requiring this role will fail.",
            missing_role
        ));
    }

    let is_ready = role_holders_missing.is_empty() && managers_configured > 0;

    Ok(WorkflowSetupStatus {
        managers_configured,
        managers_missing,
        role_holders_configured,
        role_holders_missing,
        is_ready,
        warnings,
    })
}

/// Get users who can be assigned as managers (have manager role)
#[tauri::command]
pub async fn get_potential_managers(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<(String, String)>, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Check admin permission
    if !permissions::has_role(&user.id, "admin", &db.pool).await.map_err(|e| e.to_string())? {
        return Err("Admin permission required".to_string());
    }

    let rows = sqlx::query(
        r#"
        SELECT DISTINCT u.id, u.email
        FROM users u
        INNER JOIN user_roles ur ON u.id = ur.user_id
        WHERE ur.role_id = 'manager'
        ORDER BY u.email
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    let managers = rows
        .into_iter()
        .map(|row| {
            let id: String = row.try_get("id").unwrap();
            let email: String = row.try_get("email").unwrap();
            (id, email)
        })
        .collect();

    Ok(managers)
}

/// Get available users for organizational roles
#[tauri::command]
pub async fn get_potential_role_holders(
    role_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<(String, String)>, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Check admin permission
    if !permissions::has_role(&user.id, "admin", &db.pool).await.map_err(|e| e.to_string())? {
        return Err("Admin permission required".to_string());
    }

    let rows = sqlx::query(
        r#"
        SELECT DISTINCT u.id, u.email
        FROM users u
        INNER JOIN user_roles ur ON u.id = ur.user_id
        WHERE ur.role_id = ?
        ORDER BY u.email
        "#,
    )
    .bind(&role_id)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    let potential_holders = rows
        .into_iter()
        .map(|row| {
            let id: String = row.try_get("id").unwrap();
            let email: String = row.try_get("email").unwrap();
            (id, email)
        })
        .collect();

    Ok(potential_holders)
}
