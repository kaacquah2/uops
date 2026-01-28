use serde::{Deserialize, Serialize};
use sqlx::Row;
use tauri::State;
use uuid::Uuid;

use crate::middleware::validate_session;
use crate::AppState;

// ============================================
// DATA STRUCTURES
// ============================================

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Process {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    pub category: String,
    pub owner_id: String,
    pub steps: Option<String>,
    pub status: String,
    pub version: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct ProcessImprovement {
    pub id: String,
    pub process_id: String,
    pub submitted_by: String,
    pub title: String,
    pub description: String,
    pub expected_benefit: Option<String>,
    pub status: String,
    pub reviewed_by: Option<String>,
    pub implemented_at: Option<String>,
    pub created_at: String,
}

// ============================================
// PROCESSES
// ============================================

#[tauri::command]
pub async fn create_process(
    name: String,
    description: Option<String>,
    category: String,
    steps: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Process, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO processes (
            id, name, description, category, owner_id, 
            steps, status, version, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'draft', '1.0', ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&name)
    .bind(&description)
    .bind(&category)
    .bind(&user.id)
    .bind(&steps)
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(Process {
        id,
        name,
        description,
        category,
        owner_id: user.id,
        steps,
        status: "draft".to_string(),
        version: "1.0".to_string(),
        created_at: now.clone(),
        updated_at: now,
    })
}

#[tauri::command]
pub async fn get_processes(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<Process>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query("SELECT * FROM processes ORDER BY created_at DESC")
        .fetch_all(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let processes = rows
        .into_iter()
        .map(|row| Process {
            id: row.try_get("id").unwrap(),
            name: row.try_get("name").unwrap(),
            description: row.try_get("description").ok(),
            category: row.try_get("category").unwrap(),
            owner_id: row.try_get("owner_id").unwrap(),
            steps: row.try_get("steps").ok(),
            status: row.try_get("status").unwrap(),
            version: row.try_get("version").unwrap(),
            created_at: row.try_get("created_at").unwrap(),
            updated_at: row.try_get("updated_at").unwrap(),
        })
        .collect();

    Ok(processes)
}

#[tauri::command]
pub async fn update_process(
    process_id: String,
    name: Option<String>,
    description: Option<String>,
    steps: Option<String>,
    status: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();
    let mut updates = Vec::new();
    let mut query = "UPDATE processes SET updated_at = ?".to_string();

    if name.is_some() {
        updates.push("name = ?");
    }
    if description.is_some() {
        updates.push("description = ?");
    }
    if steps.is_some() {
        updates.push("steps = ?");
    }
    if status.is_some() {
        updates.push("status = ?");
    }

    if !updates.is_empty() {
        query.push_str(", ");
        query.push_str(&updates.join(", "));
    }

    query.push_str(" WHERE id = ?");

    let mut q = sqlx::query(&query).bind(&now);
    
    if let Some(n) = name {
        q = q.bind(n);
    }
    if let Some(d) = description {
        q = q.bind(d);
    }
    if let Some(s) = steps {
        q = q.bind(s);
    }
    if let Some(st) = status {
        q = q.bind(st);
    }
    q = q.bind(process_id);

    q.execute(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn activate_process(
    process_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE processes 
        SET status = 'active', updated_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&now)
    .bind(&process_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn deprecate_process(
    process_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE processes 
        SET status = 'deprecated', updated_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&now)
    .bind(&process_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

// ============================================
// PROCESS IMPROVEMENTS
// ============================================

#[tauri::command]
pub async fn create_process_improvement(
    process_id: String,
    title: String,
    description: String,
    expected_benefit: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<ProcessImprovement, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO process_improvements (
            id, process_id, submitted_by, title, description,
            expected_benefit, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'submitted', ?)
        "#,
    )
    .bind(&id)
    .bind(&process_id)
    .bind(&user.id)
    .bind(&title)
    .bind(&description)
    .bind(&expected_benefit)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(ProcessImprovement {
        id,
        process_id,
        submitted_by: user.id,
        title,
        description,
        expected_benefit,
        status: "submitted".to_string(),
        reviewed_by: None,
        implemented_at: None,
        created_at: now,
    })
}

#[tauri::command]
pub async fn get_process_improvements(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<ProcessImprovement>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query("SELECT * FROM process_improvements ORDER BY created_at DESC")
        .fetch_all(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let improvements = rows
        .into_iter()
        .map(|row| ProcessImprovement {
            id: row.try_get("id").unwrap(),
            process_id: row.try_get("process_id").unwrap(),
            submitted_by: row.try_get("submitted_by").unwrap(),
            title: row.try_get("title").unwrap(),
            description: row.try_get("description").unwrap(),
            expected_benefit: row.try_get("expected_benefit").ok(),
            status: row.try_get("status").unwrap(),
            reviewed_by: row.try_get("reviewed_by").ok(),
            implemented_at: row.try_get("implemented_at").ok(),
            created_at: row.try_get("created_at").unwrap(),
        })
        .collect();

    Ok(improvements)
}

#[tauri::command]
pub async fn approve_process_improvement(
    improvement_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    sqlx::query(
        r#"
        UPDATE process_improvements 
        SET status = 'approved', reviewed_by = ?
        WHERE id = ?
        "#,
    )
    .bind(&user.id)
    .bind(&improvement_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn reject_process_improvement(
    improvement_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    sqlx::query(
        r#"
        UPDATE process_improvements 
        SET status = 'rejected', reviewed_by = ?
        WHERE id = ?
        "#,
    )
    .bind(&user.id)
    .bind(&improvement_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn implement_process_improvement(
    improvement_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE process_improvements 
        SET status = 'implemented', implemented_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&now)
    .bind(&improvement_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}
