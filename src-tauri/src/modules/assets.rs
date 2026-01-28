use serde::{Deserialize, Serialize};
use sqlx::Row;
use tauri::State;
use uuid::Uuid;

use crate::AppState;

#[derive(Serialize, Deserialize, Clone)]
pub struct Asset {
    pub id: String,
    pub name: String,
    pub r#type: String,
    pub serial: Option<String>,
    pub location: Option<String>,
    pub owner: Option<String>,
    pub status: String,
    pub purchase_date: Option<String>,
    pub purchase_cost: Option<f64>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Serialize, Deserialize)]
pub struct MaintenanceLog {
    pub id: String,
    pub asset_id: String,
    pub action: String,
    pub performed_by: Option<String>,
    pub date: String,
    pub notes: Option<String>,
    pub cost: Option<f64>,
    pub created_at: String,
}

#[tauri::command]
pub async fn create_asset(
    name: String,
    asset_type: String,
    serial: Option<String>,
    location: Option<String>,
    owner: Option<String>,
    status: String,
    purchase_date: Option<String>,
    purchase_cost: Option<f64>,
    state: State<'_, AppState>,
) -> Result<Asset, String> {
    let db = state.db.lock().await;
    
    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO assets (id, name, type, serial, location, owner, status, purchase_date, purchase_cost, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&name)
    .bind(&asset_type)
    .bind(&serial)
    .bind(&location)
    .bind(&owner)
    .bind(&status)
    .bind(&purchase_date)
    .bind(purchase_cost)
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create asset: {}", e))?;

    Ok(Asset {
        id,
        name,
        r#type: asset_type,
        serial,
        location,
        owner,
        status,
        purchase_date,
        purchase_cost,
        created_at: now.clone(),
        updated_at: now,
    })
}

#[tauri::command]
pub async fn get_assets(
    state: State<'_, AppState>,
) -> Result<Vec<Asset>, String> {
    let db = state.db.lock().await;

    let rows = sqlx::query(
        r#"
        SELECT id, name, type, serial, location, owner, status, purchase_date, purchase_cost, created_at, updated_at
        FROM assets
        ORDER BY updated_at DESC
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch assets: {}", e))?;

    let assets = rows
        .iter()
        .map(|row| Asset {
            id: row.get("id"),
            name: row.get("name"),
            r#type: row.get("type"),
            serial: row.get("serial"),
            location: row.get("location"),
            owner: row.get("owner"),
            status: row.get("status"),
            purchase_date: row.get("purchase_date"),
            purchase_cost: row.get("purchase_cost"),
            created_at: row.get("created_at"),
            updated_at: row.get("updated_at"),
        })
        .collect();

    Ok(assets)
}

#[tauri::command]
pub async fn update_asset(
    id: String,
    name: String,
    location: Option<String>,
    owner: Option<String>,
    status: String,
    state: State<'_, AppState>,
) -> Result<Asset, String> {
    let db = state.db.lock().await;
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE assets
        SET name = ?, location = ?, owner = ?, status = ?, updated_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&name)
    .bind(&location)
    .bind(&owner)
    .bind(&status)
    .bind(&now)
    .bind(&id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to update asset: {}", e))?;

    // Fetch updated asset
    let row = sqlx::query(
        r#"
        SELECT id, name, type, serial, location, owner, status, purchase_date, purchase_cost, created_at, updated_at
        FROM assets
        WHERE id = ?
        "#,
    )
    .bind(&id)
    .fetch_one(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch updated asset: {}", e))?;

    Ok(Asset {
        id: row.get("id"),
        name: row.get("name"),
        r#type: row.get("type"),
        serial: row.get("serial"),
        location: row.get("location"),
        owner: row.get("owner"),
        status: row.get("status"),
        purchase_date: row.get("purchase_date"),
        purchase_cost: row.get("purchase_cost"),
        created_at: row.get("created_at"),
        updated_at: row.get("updated_at"),
    })
}

#[tauri::command]
pub async fn delete_asset(
    id: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;

    sqlx::query(
        r#"
        DELETE FROM assets WHERE id = ?
        "#,
    )
    .bind(&id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to delete asset: {}", e))?;

    Ok(())
}

#[tauri::command]
pub async fn add_maintenance_log(
    asset_id: String,
    action: String,
    performed_by: Option<String>,
    date: String,
    notes: Option<String>,
    cost: Option<f64>,
    state: State<'_, AppState>,
) -> Result<MaintenanceLog, String> {
    let db = state.db.lock().await;
    
    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO maintenance_logs (id, asset_id, action, performed_by, date, notes, cost, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&asset_id)
    .bind(&action)
    .bind(&performed_by)
    .bind(&date)
    .bind(&notes)
    .bind(cost)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to add maintenance log: {}", e))?;

    Ok(MaintenanceLog {
        id,
        asset_id,
        action,
        performed_by,
        date,
        notes,
        cost,
        created_at: now,
    })
}

#[tauri::command]
pub async fn get_maintenance_logs(
    asset_id: String,
    state: State<'_, AppState>,
) -> Result<Vec<MaintenanceLog>, String> {
    let db = state.db.lock().await;

    let rows = sqlx::query(
        r#"
        SELECT id, asset_id, action, performed_by, date, notes, cost, created_at
        FROM maintenance_logs
        WHERE asset_id = ?
        ORDER BY date DESC
        "#,
    )
    .bind(&asset_id)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch maintenance logs: {}", e))?;

    let logs = rows
        .iter()
        .map(|row| MaintenanceLog {
            id: row.get("id"),
            asset_id: row.get("asset_id"),
            action: row.get("action"),
            performed_by: row.get("performed_by"),
            date: row.get("date"),
            notes: row.get("notes"),
            cost: row.get("cost"),
            created_at: row.get("created_at"),
        })
        .collect();

    Ok(logs)
}
