use serde::{Deserialize, Serialize};
use sqlx::Row;
use tauri::State;
use uuid::Uuid;

use crate::middleware::{require_admin, validate_session};
use crate::AppState;

#[derive(Serialize, Deserialize)]
pub struct Department {
    pub id: String,
    pub name: String,
    pub parent_id: Option<String>,
    pub manager_id: Option<String>,
    pub description: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Serialize, Deserialize)]
pub struct Team {
    pub id: String,
    pub name: String,
    pub department_id: String,
    pub lead_id: Option<String>,
    pub description: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[tauri::command]
pub async fn create_department(
    name: String,
    parent_id: Option<String>,
    manager_id: Option<String>,
    description: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Department, String> {
    let db = state.db.lock().await;

    // Require admin permission
    require_admin(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let dept_id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO departments (id, name, parent_id, manager_id, description, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&dept_id)
    .bind(&name)
    .bind(&parent_id)
    .bind(&manager_id)
    .bind(&description)
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create department: {}", e))?;

    Ok(Department {
        id: dept_id,
        name,
        parent_id,
        manager_id,
        description,
        created_at: now.clone(),
        updated_at: now,
    })
}

#[tauri::command]
pub async fn get_departments(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<Department>, String> {
    let db = state.db.lock().await;

    // Validate session
    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT id, name, parent_id, manager_id, description, created_at, updated_at
        FROM departments
        ORDER BY name
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch departments: {}", e))?;

    let departments = rows
        .iter()
        .map(|row| Department {
            id: row.get("id"),
            name: row.get("name"),
            parent_id: row.get("parent_id"),
            manager_id: row.get("manager_id"),
            description: row.get("description"),
            created_at: row.get("created_at"),
            updated_at: row.get("updated_at"),
        })
        .collect();

    Ok(departments)
}

#[tauri::command]
pub async fn update_department(
    department_id: String,
    name: String,
    parent_id: Option<String>,
    manager_id: Option<String>,
    description: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Department, String> {
    let db = state.db.lock().await;

    // Require admin permission
    require_admin(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE departments
        SET name = ?, parent_id = ?, manager_id = ?, description = ?, updated_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&name)
    .bind(&parent_id)
    .bind(&manager_id)
    .bind(&description)
    .bind(&now)
    .bind(&department_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to update department: {}", e))?;

    // Get created_at
    let row = sqlx::query(
        r#"
        SELECT created_at FROM departments WHERE id = ?
        "#,
    )
    .bind(&department_id)
    .fetch_one(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch department: {}", e))?;

    Ok(Department {
        id: department_id,
        name,
        parent_id,
        manager_id,
        description,
        created_at: row.get("created_at"),
        updated_at: now,
    })
}

#[tauri::command]
pub async fn delete_department(
    department_id: String,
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
        DELETE FROM departments
        WHERE id = ?
        "#,
    )
    .bind(&department_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to delete department: {}", e))?;

    Ok(())
}

#[tauri::command]
pub async fn assign_user_to_department(
    user_id: String,
    department_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;

    // Require admin permission
    require_admin(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    // Remove existing department assignments for this user
    sqlx::query(
        r#"
        DELETE FROM user_departments
        WHERE user_id = ?
        "#,
    )
    .bind(&user_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to remove old department: {}", e))?;

    // Assign to new department
    sqlx::query(
        r#"
        INSERT INTO user_departments (user_id, department_id, assigned_at)
        VALUES (?, ?, ?)
        "#,
    )
    .bind(&user_id)
    .bind(&department_id)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to assign department: {}", e))?;

    Ok(())
}

#[tauri::command]
pub async fn create_team(
    name: String,
    department_id: String,
    lead_id: Option<String>,
    description: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Team, String> {
    let db = state.db.lock().await;

    // Require admin permission
    require_admin(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let team_id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO teams (id, name, department_id, lead_id, description, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&team_id)
    .bind(&name)
    .bind(&department_id)
    .bind(&lead_id)
    .bind(&description)
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create team: {}", e))?;

    Ok(Team {
        id: team_id,
        name,
        department_id,
        lead_id,
        description,
        created_at: now.clone(),
        updated_at: now,
    })
}

#[tauri::command]
pub async fn get_teams(
    department_id: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<Team>, String> {
    let db = state.db.lock().await;

    // Validate session
    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = if let Some(dept_id) = department_id {
        sqlx::query(
            r#"
            SELECT id, name, department_id, lead_id, description, created_at, updated_at
            FROM teams
            WHERE department_id = ?
            ORDER BY name
            "#,
        )
        .bind(&dept_id)
        .fetch_all(&db.pool)
        .await
        .map_err(|e| format!("Failed to fetch teams: {}", e))?
    } else {
        sqlx::query(
            r#"
            SELECT id, name, department_id, lead_id, description, created_at, updated_at
            FROM teams
            ORDER BY name
            "#,
        )
        .fetch_all(&db.pool)
        .await
        .map_err(|e| format!("Failed to fetch teams: {}", e))?
    };

    let teams = rows
        .iter()
        .map(|row| Team {
            id: row.get("id"),
            name: row.get("name"),
            department_id: row.get("department_id"),
            lead_id: row.get("lead_id"),
            description: row.get("description"),
            created_at: row.get("created_at"),
            updated_at: row.get("updated_at"),
        })
        .collect();

    Ok(teams)
}

#[tauri::command]
pub async fn update_team(
    team_id: String,
    name: String,
    department_id: String,
    lead_id: Option<String>,
    description: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Team, String> {
    let db = state.db.lock().await;

    // Require admin permission
    require_admin(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE teams
        SET name = ?, department_id = ?, lead_id = ?, description = ?, updated_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&name)
    .bind(&department_id)
    .bind(&lead_id)
    .bind(&description)
    .bind(&now)
    .bind(&team_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to update team: {}", e))?;

    // Get created_at
    let row = sqlx::query(
        r#"
        SELECT created_at FROM teams WHERE id = ?
        "#,
    )
    .bind(&team_id)
    .fetch_one(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch team: {}", e))?;

    Ok(Team {
        id: team_id,
        name,
        department_id,
        lead_id,
        description,
        created_at: row.get("created_at"),
        updated_at: now,
    })
}

#[tauri::command]
pub async fn delete_team(
    team_id: String,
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
        DELETE FROM teams
        WHERE id = ?
        "#,
    )
    .bind(&team_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to delete team: {}", e))?;

    Ok(())
}

#[tauri::command]
pub async fn assign_user_to_team(
    user_id: String,
    team_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;

    // Require admin permission
    require_admin(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    // Remove existing team assignments for this user
    sqlx::query(
        r#"
        DELETE FROM user_teams
        WHERE user_id = ?
        "#,
    )
    .bind(&user_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to remove old team: {}", e))?;

    // Assign to new team
    sqlx::query(
        r#"
        INSERT INTO user_teams (user_id, team_id, assigned_at)
        VALUES (?, ?, ?)
        "#,
    )
    .bind(&user_id)
    .bind(&team_id)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to assign team: {}", e))?;

    Ok(())
}

#[tauri::command]
pub async fn get_department_users(
    department_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<serde_json::Value>, String> {
    let db = state.db.lock().await;

    // Validate session
    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT u.id, u.email, u.created_at
        FROM users u
        INNER JOIN user_departments ud ON u.id = ud.user_id
        WHERE ud.department_id = ?
        ORDER BY u.email
        "#,
    )
    .bind(&department_id)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch users: {}", e))?;

    let users = rows
        .iter()
        .map(|row| {
            serde_json::json!({
                "id": row.get::<String, _>("id"),
                "email": row.get::<String, _>("email"),
                "created_at": row.get::<String, _>("created_at"),
            })
        })
        .collect();

    Ok(users)
}

#[tauri::command]
pub async fn get_team_users(
    team_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<serde_json::Value>, String> {
    let db = state.db.lock().await;

    // Validate session
    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT u.id, u.email, u.created_at
        FROM users u
        INNER JOIN user_teams ut ON u.id = ut.user_id
        WHERE ut.team_id = ?
        ORDER BY u.email
        "#,
    )
    .bind(&team_id)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch users: {}", e))?;

    let users = rows
        .iter()
        .map(|row| {
            serde_json::json!({
                "id": row.get::<String, _>("id"),
                "email": row.get::<String, _>("email"),
                "created_at": row.get::<String, _>("created_at"),
            })
        })
        .collect();

    Ok(users)
}
