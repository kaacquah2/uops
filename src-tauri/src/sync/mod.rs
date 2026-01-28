use serde::{Deserialize, Serialize};
use sqlx::Row;
use tauri::State;
use uuid::Uuid;

use crate::AppState;

#[derive(Serialize, Deserialize)]
pub struct SyncStatus {
    pub is_online: bool,
    pub pending_events: i64,
    pub last_sync: Option<String>,
    pub conflicts: i64,
}

#[derive(Serialize, Deserialize)]
pub struct SyncEvent {
    pub id: String,
    pub entity: String,
    pub action: String,
    pub payload: String,
    pub timestamp: String,
    pub synced: bool,
}

#[derive(Serialize, Deserialize)]
pub struct SyncConflict {
    pub id: String,
    pub entity_id: String,
    pub entity_type: String,
    pub local_version: String,
    pub remote_version: String,
    pub resolved: bool,
    pub created_at: String,
}

#[tauri::command]
pub async fn sync_now(
    state: State<'_, AppState>,
) -> Result<SyncStatus, String> {
    let db = state.db.lock().await;

    // Get pending events
    let pending_count: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM event_queue WHERE synced = 0"
    )
    .fetch_one(&db.pool)
    .await
    .map_err(|e| format!("Failed to count pending events: {}", e))?;

    // In a real implementation, this would:
    // 1. Send pending events to server
    // 2. Receive remote events
    // 3. Detect and resolve conflicts
    // 4. Mark events as synced

    // For now, simulate sync by marking some events as synced
    sqlx::query(
        r#"
        UPDATE event_queue
        SET synced = 1
        WHERE synced = 0 AND timestamp < datetime('now', '-1 minute')
        "#,
    )
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to update sync status: {}", e))?;

    let conflicts: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM sync_conflicts WHERE resolved = 0"
    )
    .fetch_one(&db.pool)
    .await
    .map_err(|e| format!("Failed to count conflicts: {}", e))?;

    Ok(SyncStatus {
        is_online: true,
        pending_events: pending_count,
        last_sync: Some(chrono::Utc::now().to_rfc3339()),
        conflicts,
    })
}

#[tauri::command]
pub async fn get_sync_status(
    state: State<'_, AppState>,
) -> Result<SyncStatus, String> {
    let db = state.db.lock().await;

    let pending: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM event_queue WHERE synced = 0"
    )
    .fetch_one(&db.pool)
    .await
    .unwrap_or(0);

    let conflicts: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM sync_conflicts WHERE resolved = 0"
    )
    .fetch_one(&db.pool)
    .await
    .unwrap_or(0);

    // Get last sync time
    let last_sync: Option<String> = sqlx::query_scalar(
        "SELECT timestamp FROM event_queue WHERE synced = 1 ORDER BY timestamp DESC LIMIT 1"
    )
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| format!("Failed to get last sync: {}", e))?;

    Ok(SyncStatus {
        is_online: true, // Would check actual network status
        pending_events: pending,
        last_sync,
        conflicts,
    })
}

#[tauri::command]
pub async fn get_conflicts(
    state: State<'_, AppState>,
) -> Result<Vec<SyncConflict>, String> {
    let db = state.db.lock().await;

    let rows = sqlx::query(
        r#"
        SELECT id, entity_id, entity_type, local_version, remote_version, resolved, created_at
        FROM sync_conflicts
        WHERE resolved = 0
        ORDER BY created_at DESC
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch conflicts: {}", e))?;

    let conflicts = rows
        .iter()
        .map(|row| SyncConflict {
            id: row.get("id"),
            entity_id: row.get("entity_id"),
            entity_type: row.get("entity_type"),
            local_version: row.get("local_version"),
            remote_version: row.get("remote_version"),
            resolved: row.get::<i64, _>("resolved") != 0,
            created_at: row.get("created_at"),
        })
        .collect();

    Ok(conflicts)
}

#[tauri::command]
pub async fn resolve_conflict(
    conflict_id: String,
    _resolution: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;

    // In a real implementation, would apply the resolution strategy:
    // - "local": Keep local version
    // - "remote": Keep remote version
    // - "manual": User manually merged

    sqlx::query(
        r#"
        UPDATE sync_conflicts
        SET resolved = 1
        WHERE id = ?
        "#,
    )
    .bind(&conflict_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to resolve conflict: {}", e))?;

    Ok(())
}

// Helper function to add event to queue
pub async fn add_sync_event(
    pool: &sqlx::Pool<sqlx::Sqlite>,
    entity: &str,
    action: &str,
    payload: &str,
) -> Result<(), String> {
    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO event_queue (id, entity, action, payload, timestamp, synced)
        VALUES (?, ?, ?, ?, ?, 0)
        "#,
    )
    .bind(&id)
    .bind(entity)
    .bind(action)
    .bind(payload)
    .bind(&now)
    .execute(pool)
    .await
    .map_err(|e| format!("Failed to add sync event: {}", e))?;

    Ok(())
}
