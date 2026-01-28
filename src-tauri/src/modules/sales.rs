use serde::{Deserialize, Serialize};
use sqlx::Row;
use tauri::State;
use uuid::Uuid;

use crate::middleware::validate_session;
use crate::AppState;

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Lead {
    pub id: String,
    pub company_name: String,
    pub contact_name: String,
    pub contact_email: Option<String>,
    pub contact_phone: Option<String>,
    pub source: Option<String>,
    pub status: String,
    pub assigned_to: Option<String>,
    pub assigned_to_email: Option<String>,
    pub notes: Option<String>,
    pub created_at: String,
    pub converted_at: Option<String>,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct Deal {
    pub id: String,
    pub deal_name: String,
    pub lead_id: Option<String>,
    pub company_name: String,
    pub value: f64,
    pub currency: String,
    pub stage: String,
    pub probability: i32,
    pub expected_close_date: Option<String>,
    pub assigned_to: String,
    pub assigned_to_email: Option<String>,
    pub notes: Option<String>,
    pub created_at: String,
    pub closed_at: Option<String>,
}

// ============================================
// LEADS
// ============================================

#[tauri::command]
pub async fn create_lead(
    company_name: String,
    contact_name: String,
    contact_email: Option<String>,
    contact_phone: Option<String>,
    source: Option<String>,
    notes: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Lead, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO leads (
            id, company_name, contact_name, contact_email, contact_phone, 
            source, status, notes, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'new', ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&company_name)
    .bind(&contact_name)
    .bind(&contact_email)
    .bind(&contact_phone)
    .bind(&source)
    .bind(&notes)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(Lead {
        id,
        company_name,
        contact_name,
        contact_email,
        contact_phone,
        source,
        status: "new".to_string(),
        assigned_to: None,
        assigned_to_email: None,
        notes,
        created_at: now,
        converted_at: None,
    })
}

#[tauri::command]
pub async fn get_leads(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<Lead>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT l.*, u.email as assigned_to_email
        FROM leads l
        LEFT JOIN users u ON l.assigned_to = u.id
        ORDER BY l.created_at DESC
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    let leads = rows
        .into_iter()
        .map(|row| Lead {
            id: row.try_get("id").unwrap(),
            company_name: row.try_get("company_name").unwrap(),
            contact_name: row.try_get("contact_name").unwrap(),
            contact_email: row.try_get("contact_email").ok(),
            contact_phone: row.try_get("contact_phone").ok(),
            source: row.try_get("source").ok(),
            status: row.try_get("status").unwrap(),
            assigned_to: row.try_get("assigned_to").ok(),
            assigned_to_email: row.try_get("assigned_to_email").ok(),
            notes: row.try_get("notes").ok(),
            created_at: row.try_get("created_at").unwrap(),
            converted_at: row.try_get("converted_at").ok(),
        })
        .collect();

    Ok(leads)
}

// ============================================
// DEALS
// ============================================

#[tauri::command]
pub async fn create_deal(
    deal_name: String,
    company_name: String,
    value: f64,
    currency: String,
    stage: String,
    probability: i32,
    expected_close_date: Option<String>,
    notes: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Deal, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO deals (
            id, deal_name, company_name, value, currency, stage, 
            probability, expected_close_date, assigned_to, notes, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&deal_name)
    .bind(&company_name)
    .bind(value)
    .bind(&currency)
    .bind(&stage)
    .bind(probability)
    .bind(&expected_close_date)
    .bind(&user.id)
    .bind(&notes)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(Deal {
        id,
        deal_name,
        lead_id: None,
        company_name,
        value,
        currency,
        stage,
        probability,
        expected_close_date,
        assigned_to: user.id.clone(),
        assigned_to_email: Some(user.email),
        notes,
        created_at: now,
        closed_at: None,
    })
}

#[tauri::command]
pub async fn get_deals(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<Deal>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT d.*, u.email as assigned_to_email
        FROM deals d
        LEFT JOIN users u ON d.assigned_to = u.id
        ORDER BY d.created_at DESC
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    let deals = rows
        .into_iter()
        .map(|row| Deal {
            id: row.try_get("id").unwrap(),
            deal_name: row.try_get("deal_name").unwrap(),
            lead_id: row.try_get("lead_id").ok(),
            company_name: row.try_get("company_name").unwrap(),
            value: row.try_get("value").unwrap(),
            currency: row.try_get("currency").unwrap(),
            stage: row.try_get("stage").unwrap(),
            probability: row.try_get("probability").unwrap(),
            expected_close_date: row.try_get("expected_close_date").ok(),
            assigned_to: row.try_get("assigned_to").unwrap(),
            assigned_to_email: row.try_get("assigned_to_email").ok(),
            notes: row.try_get("notes").ok(),
            created_at: row.try_get("created_at").unwrap(),
            closed_at: row.try_get("closed_at").ok(),
        })
        .collect();

    Ok(deals)
}

#[tauri::command]
pub async fn update_deal_stage(
    deal_id: String,
    stage: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    sqlx::query(
        r#"
        UPDATE deals 
        SET stage = ?
        WHERE id = ?
        "#,
    )
    .bind(&stage)
    .bind(&deal_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}
