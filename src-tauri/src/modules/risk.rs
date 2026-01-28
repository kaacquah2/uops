use serde::{Deserialize, Serialize};
use sqlx::Row;
use tauri::State;
use uuid::Uuid;

use crate::AppState;

#[derive(Serialize, Deserialize)]
pub struct Incident {
    pub id: String,
    pub title: String,
    pub description: String,
    pub severity: String,
    pub status: String,
    pub reported_by: String,
    pub assigned_to: Option<String>,
    pub timeline: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Serialize, Deserialize)]
pub struct Risk {
    pub id: String,
    pub description: String,
    pub category: String,
    pub probability: i32,
    pub impact: i32,
    pub risk_score: f64,
    pub mitigation: Option<String>,
    pub owner: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[tauri::command]
pub async fn create_incident(
    title: String,
    description: String,
    severity: String,
    reported_by: String,
    assigned_to: Option<String>,
    state: State<'_, AppState>,
) -> Result<Incident, String> {
    let db = state.db.lock().await;
    
    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO incidents (id, title, description, severity, status, reported_by, assigned_to, created_at, updated_at)
        VALUES (?, ?, ?, ?, 'open', ?, ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&title)
    .bind(&description)
    .bind(&severity)
    .bind(&reported_by)
    .bind(&assigned_to)
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create incident: {}", e))?;

    Ok(Incident {
        id,
        title,
        description,
        severity,
        status: "open".to_string(),
        reported_by,
        assigned_to,
        timeline: None,
        created_at: now.clone(),
        updated_at: now,
    })
}

#[tauri::command]
pub async fn get_incidents(
    state: State<'_, AppState>,
) -> Result<Vec<Incident>, String> {
    let db = state.db.lock().await;

    let rows = sqlx::query(
        r#"
        SELECT id, title, description, severity, status, reported_by, assigned_to, timeline, created_at, updated_at
        FROM incidents
        ORDER BY created_at DESC
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch incidents: {}", e))?;

    let incidents = rows
        .iter()
        .map(|row| Incident {
            id: row.get("id"),
            title: row.get("title"),
            description: row.get("description"),
            severity: row.get("severity"),
            status: row.get("status"),
            reported_by: row.get("reported_by"),
            assigned_to: row.get("assigned_to"),
            timeline: row.get("timeline"),
            created_at: row.get("created_at"),
            updated_at: row.get("updated_at"),
        })
        .collect();

    Ok(incidents)
}

#[tauri::command]
pub async fn update_incident(
    id: String,
    status: String,
    assigned_to: Option<String>,
    state: State<'_, AppState>,
) -> Result<Incident, String> {
    let db = state.db.lock().await;
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE incidents
        SET status = ?, assigned_to = ?, updated_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&status)
    .bind(&assigned_to)
    .bind(&now)
    .bind(&id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to update incident: {}", e))?;

    // Fetch updated incident
    let row = sqlx::query(
        r#"
        SELECT id, title, description, severity, status, reported_by, assigned_to, timeline, created_at, updated_at
        FROM incidents
        WHERE id = ?
        "#,
    )
    .bind(&id)
    .fetch_one(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch updated incident: {}", e))?;

    Ok(Incident {
        id: row.get("id"),
        title: row.get("title"),
        description: row.get("description"),
        severity: row.get("severity"),
        status: row.get("status"),
        reported_by: row.get("reported_by"),
        assigned_to: row.get("assigned_to"),
        timeline: row.get("timeline"),
        created_at: row.get("created_at"),
        updated_at: row.get("updated_at"),
    })
}

#[tauri::command]
pub async fn create_risk(
    description: String,
    category: String,
    probability: i32,
    impact: i32,
    mitigation: Option<String>,
    owner: Option<String>,
    state: State<'_, AppState>,
) -> Result<Risk, String> {
    let db = state.db.lock().await;
    
    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    // Calculate risk score: probability * impact
    let risk_score = (probability * impact) as f64;

    sqlx::query(
        r#"
        INSERT INTO risks (id, description, category, probability, impact, risk_score, mitigation, owner, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&description)
    .bind(&category)
    .bind(probability)
    .bind(impact)
    .bind(risk_score)
    .bind(&mitigation)
    .bind(&owner)
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create risk: {}", e))?;

    Ok(Risk {
        id,
        description,
        category,
        probability,
        impact,
        risk_score,
        mitigation,
        owner,
        created_at: now.clone(),
        updated_at: now,
    })
}

#[tauri::command]
pub async fn get_risks(
    state: State<'_, AppState>,
) -> Result<Vec<Risk>, String> {
    let db = state.db.lock().await;

    let rows = sqlx::query(
        r#"
        SELECT id, description, category, probability, impact, risk_score, mitigation, owner, created_at, updated_at
        FROM risks
        ORDER BY risk_score DESC
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch risks: {}", e))?;

    let risks = rows
        .iter()
        .map(|row| Risk {
            id: row.get("id"),
            description: row.get("description"),
            category: row.get("category"),
            probability: row.get::<i64, _>("probability") as i32,
            impact: row.get::<i64, _>("impact") as i32,
            risk_score: row.get("risk_score"),
            mitigation: row.get("mitigation"),
            owner: row.get("owner"),
            created_at: row.get("created_at"),
            updated_at: row.get("updated_at"),
        })
        .collect();

    Ok(risks)
}

#[tauri::command]
pub async fn calculate_risk_score(
    probability: i32,
    impact: i32,
) -> Result<f64, String> {
    // Risk Score Matrix:
    // Probability (1-5) * Impact (1-5) = Risk Score (1-25)
    // 1-5: Low, 6-12: Medium, 13-20: High, 21-25: Critical
    
    if probability < 1 || probability > 5 || impact < 1 || impact > 5 {
        return Err("Probability and Impact must be between 1 and 5".to_string());
    }

    let score = (probability * impact) as f64;
    Ok(score)
}
