use serde::{Deserialize, Serialize};
use sqlx::Row;
use tauri::State;
use uuid::Uuid;

use crate::middleware::require_admin;
use crate::AppState;

#[derive(Serialize, Deserialize)]
pub struct Role {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    pub permissions: Vec<String>,
    pub created_at: String,
}

#[derive(Serialize, Deserialize)]
pub struct CreateRoleRequest {
    pub name: String,
    pub description: Option<String>,
    pub permission_ids: Vec<String>,
}

#[derive(Serialize, Deserialize)]
pub struct UpdateRoleRequest {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    pub permission_ids: Vec<String>,
}

#[tauri::command]
pub async fn create_role(
    name: String,
    description: Option<String>,
    permission_ids: Vec<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Role, String> {
    let db = state.db.lock().await;

    // Require admin permission
    require_admin(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let role_id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    // Insert role
    sqlx::query(
        r#"
        INSERT INTO roles (id, name, permissions, created_at)
        VALUES (?, ?, '[]', ?)
        "#,
    )
    .bind(&role_id)
    .bind(&name)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create role: {}", e))?;

    // Assign permissions to role
    for perm_id in &permission_ids {
        sqlx::query(
            r#"
            INSERT INTO role_permissions (role_id, permission_id, granted)
            VALUES (?, ?, 1)
            "#,
        )
        .bind(&role_id)
        .bind(perm_id)
        .execute(&db.pool)
        .await
        .map_err(|e| format!("Failed to assign permission: {}", e))?;
    }

    Ok(Role {
        id: role_id,
        name,
        description,
        permissions: permission_ids,
        created_at: now,
    })
}

#[tauri::command]
pub async fn get_roles(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<Role>, String> {
    let db = state.db.lock().await;

    // Validate session
    crate::middleware::validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT id, name, created_at
        FROM roles
        ORDER BY name
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch roles: {}", e))?;

    let mut roles = Vec::new();
    for row in rows {
        let role_id: String = row.get("id");

        // Get permissions for this role
        let perm_rows = sqlx::query(
            r#"
            SELECT permission_id
            FROM role_permissions
            WHERE role_id = ? AND granted = 1
            "#,
        )
        .bind(&role_id)
        .fetch_all(&db.pool)
        .await
        .map_err(|e| format!("Failed to fetch permissions: {}", e))?;

        let permissions: Vec<String> = perm_rows
            .iter()
            .map(|r| r.get::<String, _>("permission_id"))
            .collect();

        roles.push(Role {
            id: role_id,
            name: row.get("name"),
            description: None,
            permissions,
            created_at: row.get("created_at"),
        });
    }

    Ok(roles)
}

#[tauri::command]
pub async fn update_role(
    role_id: String,
    name: String,
    description: Option<String>,
    permission_ids: Vec<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Role, String> {
    let db = state.db.lock().await;

    // Require admin permission
    require_admin(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Update role
    sqlx::query(
        r#"
        UPDATE roles
        SET name = ?
        WHERE id = ?
        "#,
    )
    .bind(&name)
    .bind(&role_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to update role: {}", e))?;

    // Delete existing role permissions
    sqlx::query(
        r#"
        DELETE FROM role_permissions
        WHERE role_id = ?
        "#,
    )
    .bind(&role_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to delete role permissions: {}", e))?;

    // Assign new permissions to role
    for perm_id in &permission_ids {
        sqlx::query(
            r#"
            INSERT INTO role_permissions (role_id, permission_id, granted)
            VALUES (?, ?, 1)
            "#,
        )
        .bind(&role_id)
        .bind(perm_id)
        .execute(&db.pool)
        .await
        .map_err(|e| format!("Failed to assign permission: {}", e))?;
    }

    Ok(Role {
        id: role_id,
        name,
        description,
        permissions: permission_ids,
        created_at: chrono::Utc::now().to_rfc3339(),
    })
}

#[tauri::command]
pub async fn delete_role(
    role_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;

    // Require admin permission
    require_admin(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Don't allow deleting default roles
    if ["admin", "executive", "manager", "supervisor", "analyst", "contributor", "auditor"]
        .contains(&role_id.as_str())
    {
        return Err("Cannot delete default role".to_string());
    }

    sqlx::query(
        r#"
        DELETE FROM roles
        WHERE id = ?
        "#,
    )
    .bind(&role_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to delete role: {}", e))?;

    Ok(())
}

#[tauri::command]
pub async fn assign_role_to_user(
    user_id: String,
    role_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;

    // Require admin permission
    require_admin(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_at)
        VALUES (?, ?, ?)
        "#,
    )
    .bind(&user_id)
    .bind(&role_id)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to assign role: {}", e))?;

    Ok(())
}

#[tauri::command]
pub async fn remove_role_from_user(
    user_id: String,
    role_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;

    // Require admin permission
    require_admin(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    sqlx::query(
        r#"
        DELETE FROM user_roles
        WHERE user_id = ? AND role_id = ?
        "#,
    )
    .bind(&user_id)
    .bind(&role_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to remove role: {}", e))?;

    Ok(())
}

#[tauri::command]
pub async fn get_available_permissions(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<crate::permissions::Permission>, String> {
    let db = state.db.lock().await;

    // Require admin permission
    require_admin(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT id, module, resource, action, description
        FROM permissions
        ORDER BY module, resource, action
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch permissions: {}", e))?;

    let permissions = rows
        .iter()
        .map(|row| crate::permissions::Permission {
            id: row.get("id"),
            module: row.get("module"),
            resource: row.get("resource"),
            action: row.get("action"),
            description: row.get("description"),
        })
        .collect();

    Ok(permissions)
}
