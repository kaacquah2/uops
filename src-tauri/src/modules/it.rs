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
pub struct ITTicket {
    pub id: String,
    pub ticket_number: String,
    pub submitted_by: String,
    pub submitted_by_email: Option<String>,
    pub title: String,
    pub description: String,
    pub category: String,
    pub priority: String,
    pub status: String,
    pub assigned_to: Option<String>,
    pub assigned_to_email: Option<String>,
    pub resolution: Option<String>,
    pub created_at: String,
    pub resolved_at: Option<String>,
    pub closed_at: Option<String>,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct ITAsset {
    pub id: String,
    pub asset_tag: String,
    pub asset_type: String,
    pub make: Option<String>,
    pub model: Option<String>,
    pub serial_number: Option<String>,
    pub assigned_to: Option<String>,
    pub assigned_to_email: Option<String>,
    pub purchase_date: Option<String>,
    pub warranty_end: Option<String>,
    pub status: String,
    pub location: Option<String>,
    pub notes: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

// ============================================
// IT TICKETS
// ============================================

#[tauri::command]
pub async fn create_it_ticket(
    title: String,
    description: String,
    category: String,
    priority: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<ITTicket, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let id = Uuid::new_v4().to_string();
    let ticket_number = format!("TKT-{}", chrono::Utc::now().timestamp());
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO it_tickets (
            id, ticket_number, submitted_by, title, description, 
            category, priority, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?)
        "#,
    )
    .bind(&id)
    .bind(&ticket_number)
    .bind(&user.id)
    .bind(&title)
    .bind(&description)
    .bind(&category)
    .bind(&priority)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(ITTicket {
        id,
        ticket_number,
        submitted_by: user.id.clone(),
        submitted_by_email: Some(user.email),
        title,
        description,
        category,
        priority,
        status: "open".to_string(),
        assigned_to: None,
        assigned_to_email: None,
        resolution: None,
        created_at: now,
        resolved_at: None,
        closed_at: None,
    })
}

#[tauri::command]
pub async fn get_it_tickets(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<ITTicket>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT 
            t.*,
            u1.email as submitted_by_email,
            u2.email as assigned_to_email
        FROM it_tickets t
        LEFT JOIN users u1 ON t.submitted_by = u1.id
        LEFT JOIN users u2 ON t.assigned_to = u2.id
        ORDER BY t.created_at DESC
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    let tickets = rows
        .into_iter()
        .map(|row| ITTicket {
            id: row.try_get("id").unwrap(),
            ticket_number: row.try_get("ticket_number").unwrap(),
            submitted_by: row.try_get("submitted_by").unwrap(),
            submitted_by_email: row.try_get("submitted_by_email").ok(),
            title: row.try_get("title").unwrap(),
            description: row.try_get("description").unwrap(),
            category: row.try_get("category").unwrap(),
            priority: row.try_get("priority").unwrap(),
            status: row.try_get("status").unwrap(),
            assigned_to: row.try_get("assigned_to").ok(),
            assigned_to_email: row.try_get("assigned_to_email").ok(),
            resolution: row.try_get("resolution").ok(),
            created_at: row.try_get("created_at").unwrap(),
            resolved_at: row.try_get("resolved_at").ok(),
            closed_at: row.try_get("closed_at").ok(),
        })
        .collect();

    Ok(tickets)
}

#[tauri::command]
pub async fn assign_it_ticket(
    ticket_id: String,
    assigned_to: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    sqlx::query(
        r#"
        UPDATE it_tickets 
        SET assigned_to = ?, status = 'in_progress'
        WHERE id = ?
        "#,
    )
    .bind(&assigned_to)
    .bind(&ticket_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn resolve_it_ticket(
    ticket_id: String,
    resolution: String,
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
        UPDATE it_tickets 
        SET status = 'resolved', resolution = ?, resolved_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&resolution)
    .bind(&now)
    .bind(&ticket_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

// ============================================
// IT ASSETS
// ============================================

#[tauri::command]
pub async fn create_it_asset(
    asset_tag: String,
    asset_type: String,
    make: Option<String>,
    model: Option<String>,
    serial_number: Option<String>,
    assigned_to: Option<String>,
    purchase_date: Option<String>,
    warranty_end: Option<String>,
    location: Option<String>,
    notes: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<ITAsset, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO it_assets (
            id, asset_tag, asset_type, make, model, serial_number, 
            assigned_to, purchase_date, warranty_end, status, location, 
            notes, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&asset_tag)
    .bind(&asset_type)
    .bind(&make)
    .bind(&model)
    .bind(&serial_number)
    .bind(&assigned_to)
    .bind(&purchase_date)
    .bind(&warranty_end)
    .bind(&location)
    .bind(&notes)
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(ITAsset {
        id,
        asset_tag,
        asset_type,
        make,
        model,
        serial_number,
        assigned_to,
        assigned_to_email: None,
        purchase_date,
        warranty_end,
        status: "active".to_string(),
        location,
        notes,
        created_at: now.clone(),
        updated_at: now,
    })
}

#[tauri::command]
pub async fn get_it_assets(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<ITAsset>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT a.*, u.email as assigned_to_email
        FROM it_assets a
        LEFT JOIN users u ON a.assigned_to = u.id
        ORDER BY a.created_at DESC
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    let assets = rows
        .into_iter()
        .map(|row| ITAsset {
            id: row.try_get("id").unwrap(),
            asset_tag: row.try_get("asset_tag").unwrap(),
            asset_type: row.try_get("asset_type").unwrap(),
            make: row.try_get("make").ok(),
            model: row.try_get("model").ok(),
            serial_number: row.try_get("serial_number").ok(),
            assigned_to: row.try_get("assigned_to").ok(),
            assigned_to_email: row.try_get("assigned_to_email").ok(),
            purchase_date: row.try_get("purchase_date").ok(),
            warranty_end: row.try_get("warranty_end").ok(),
            status: row.try_get("status").unwrap(),
            location: row.try_get("location").ok(),
            notes: row.try_get("notes").ok(),
            created_at: row.try_get("created_at").unwrap(),
            updated_at: row.try_get("updated_at").unwrap(),
        })
        .collect();

    Ok(assets)
}

// ============================================
// ASSET LIFECYCLE MANAGEMENT
// ============================================

#[tauri::command]
pub async fn assign_asset(
    asset_id: String,
    user_id: String,
    location: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    let mut query = "UPDATE it_assets SET assigned_to = ?, updated_at = ?".to_string();
    
    if location.is_some() {
        query.push_str(", location = ?");
    }
    
    query.push_str(" WHERE id = ?");

    let mut q = sqlx::query(&query)
        .bind(&user_id)
        .bind(&now);
    
    if let Some(loc) = location {
        q = q.bind(loc);
    }
    
    q = q.bind(&asset_id);

    q.execute(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn unassign_asset(
    asset_id: String,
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
        UPDATE it_assets 
        SET assigned_to = NULL, updated_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&now)
    .bind(&asset_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn mark_asset_maintenance(
    asset_id: String,
    notes: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    let mut query = "UPDATE it_assets SET status = 'maintenance', updated_at = ?".to_string();
    
    if notes.is_some() {
        query.push_str(", notes = ?");
    }
    
    query.push_str(" WHERE id = ?");

    let mut q = sqlx::query(&query).bind(&now);
    
    if let Some(n) = notes {
        q = q.bind(n);
    }
    
    q = q.bind(&asset_id);

    q.execute(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn mark_asset_faulty(
    asset_id: String,
    notes: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    let mut query = "UPDATE it_assets SET status = 'faulty', updated_at = ?".to_string();
    
    if notes.is_some() {
        query.push_str(", notes = ?");
    }
    
    query.push_str(" WHERE id = ?");

    let mut q = sqlx::query(&query).bind(&now);
    
    if let Some(n) = notes {
        q = q.bind(n);
    }
    
    q = q.bind(&asset_id);

    q.execute(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn return_asset_to_service(
    asset_id: String,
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
        UPDATE it_assets 
        SET status = 'active', updated_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&now)
    .bind(&asset_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn retire_asset(
    asset_id: String,
    notes: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    let mut query = "UPDATE it_assets SET status = 'retired', assigned_to = NULL, updated_at = ?".to_string();
    
    if notes.is_some() {
        query.push_str(", notes = ?");
    }
    
    query.push_str(" WHERE id = ?");

    let mut q = sqlx::query(&query).bind(&now);
    
    if let Some(n) = notes {
        q = q.bind(n);
    }
    
    q = q.bind(&asset_id);

    q.execute(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn update_asset_location(
    asset_id: String,
    location: String,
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
        UPDATE it_assets 
        SET location = ?, updated_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&location)
    .bind(&now)
    .bind(&asset_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn get_asset_history(
    asset_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<String>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Get asset information
    let asset_row = sqlx::query("SELECT * FROM it_assets WHERE id = ?")
        .bind(&asset_id)
        .fetch_one(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let created_at: String = asset_row.try_get("created_at").unwrap();
    let updated_at: String = asset_row.try_get("updated_at").unwrap();
    let status: String = asset_row.try_get("status").unwrap();

    let mut history = Vec::new();
    history.push(format!("Asset created: {}", created_at));
    history.push(format!("Current status: {}", status));
    history.push(format!("Last updated: {}", updated_at));

    Ok(history)
}
