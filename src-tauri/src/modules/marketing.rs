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
pub struct MarketingCampaign {
    pub id: String,
    pub name: String,
    pub campaign_type: String,
    pub description: Option<String>,
    pub start_date: String,
    pub end_date: Option<String>,
    pub budget: Option<f64>,
    pub spent: f64,
    pub target_audience: Option<String>,
    pub status: String,
    pub created_by: String,
    pub created_at: String,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct CampaignMetrics {
    pub id: String,
    pub campaign_id: String,
    pub metric_date: String,
    pub impressions: i32,
    pub clicks: i32,
    pub conversions: i32,
    pub cost: f64,
    pub revenue: f64,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct MarketingContent {
    pub id: String,
    pub title: String,
    pub content_type: String,
    pub content: Option<String>,
    pub author_id: String,
    pub status: String,
    pub published_at: Option<String>,
    pub tags: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

// ============================================
// CAMPAIGNS
// ============================================

#[tauri::command]
pub async fn create_campaign(
    name: String,
    campaign_type: String,
    description: Option<String>,
    start_date: String,
    end_date: Option<String>,
    budget: Option<f64>,
    target_audience: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<MarketingCampaign, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO marketing_campaigns (
            id, name, campaign_type, description, start_date, 
            end_date, budget, spent, target_audience, status, 
            created_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, 'planning', ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&name)
    .bind(&campaign_type)
    .bind(&description)
    .bind(&start_date)
    .bind(&end_date)
    .bind(budget)
    .bind(&target_audience)
    .bind(&user.id)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(MarketingCampaign {
        id,
        name,
        campaign_type,
        description,
        start_date,
        end_date,
        budget,
        spent: 0.0,
        target_audience,
        status: "planning".to_string(),
        created_by: user.id,
        created_at: now,
    })
}

#[tauri::command]
pub async fn get_campaigns(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<MarketingCampaign>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query("SELECT * FROM marketing_campaigns ORDER BY created_at DESC")
        .fetch_all(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let campaigns = rows
        .into_iter()
        .map(|row| MarketingCampaign {
            id: row.try_get("id").unwrap(),
            name: row.try_get("name").unwrap(),
            campaign_type: row.try_get("campaign_type").unwrap(),
            description: row.try_get("description").ok(),
            start_date: row.try_get("start_date").unwrap(),
            end_date: row.try_get("end_date").ok(),
            budget: row.try_get("budget").ok(),
            spent: row.try_get("spent").unwrap_or(0.0),
            target_audience: row.try_get("target_audience").ok(),
            status: row.try_get("status").unwrap(),
            created_by: row.try_get("created_by").unwrap(),
            created_at: row.try_get("created_at").unwrap(),
        })
        .collect();

    Ok(campaigns)
}

#[tauri::command]
pub async fn update_campaign_status(
    campaign_id: String,
    status: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    sqlx::query(
        r#"
        UPDATE marketing_campaigns 
        SET status = ?
        WHERE id = ?
        "#,
    )
    .bind(&status)
    .bind(&campaign_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn delete_campaign(
    campaign_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    sqlx::query("DELETE FROM marketing_campaigns WHERE id = ?")
        .bind(&campaign_id)
        .execute(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    Ok(())
}

// ============================================
// CAMPAIGN METRICS
// ============================================

#[tauri::command]
pub async fn add_campaign_metrics(
    campaign_id: String,
    metric_date: String,
    impressions: i32,
    clicks: i32,
    conversions: i32,
    cost: f64,
    revenue: f64,
    token: String,
    state: State<'_, AppState>,
) -> Result<CampaignMetrics, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let id = Uuid::new_v4().to_string();

    sqlx::query(
        r#"
        INSERT INTO campaign_metrics (
            id, campaign_id, metric_date, impressions, clicks,
            conversions, cost, revenue
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&campaign_id)
    .bind(&metric_date)
    .bind(impressions)
    .bind(clicks)
    .bind(conversions)
    .bind(cost)
    .bind(revenue)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    // Update campaign spent amount
    sqlx::query(
        r#"
        UPDATE marketing_campaigns 
        SET spent = spent + ?
        WHERE id = ?
        "#,
    )
    .bind(cost)
    .bind(&campaign_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(CampaignMetrics {
        id,
        campaign_id,
        metric_date,
        impressions,
        clicks,
        conversions,
        cost,
        revenue,
    })
}

#[tauri::command]
pub async fn get_campaign_metrics(
    campaign_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<CampaignMetrics>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        "SELECT * FROM campaign_metrics WHERE campaign_id = ? ORDER BY metric_date DESC",
    )
    .bind(&campaign_id)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    let metrics = rows
        .into_iter()
        .map(|row| CampaignMetrics {
            id: row.try_get("id").unwrap(),
            campaign_id: row.try_get("campaign_id").unwrap(),
            metric_date: row.try_get("metric_date").unwrap(),
            impressions: row.try_get("impressions").unwrap_or(0),
            clicks: row.try_get("clicks").unwrap_or(0),
            conversions: row.try_get("conversions").unwrap_or(0),
            cost: row.try_get("cost").unwrap_or(0.0),
            revenue: row.try_get("revenue").unwrap_or(0.0),
        })
        .collect();

    Ok(metrics)
}

// ============================================
// MARKETING CONTENT
// ============================================

#[tauri::command]
pub async fn create_marketing_content(
    title: String,
    content_type: String,
    content: Option<String>,
    tags: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<MarketingContent, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO marketing_content (
            id, title, content_type, content, author_id, 
            status, tags, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, 'draft', ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&title)
    .bind(&content_type)
    .bind(&content)
    .bind(&user.id)
    .bind(&tags)
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(MarketingContent {
        id,
        title,
        content_type,
        content,
        author_id: user.id,
        status: "draft".to_string(),
        published_at: None,
        tags,
        created_at: now.clone(),
        updated_at: now,
    })
}

#[tauri::command]
pub async fn get_marketing_content(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<MarketingContent>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query("SELECT * FROM marketing_content ORDER BY created_at DESC")
        .fetch_all(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let content_list = rows
        .into_iter()
        .map(|row| MarketingContent {
            id: row.try_get("id").unwrap(),
            title: row.try_get("title").unwrap(),
            content_type: row.try_get("content_type").unwrap(),
            content: row.try_get("content").ok(),
            author_id: row.try_get("author_id").unwrap(),
            status: row.try_get("status").unwrap(),
            published_at: row.try_get("published_at").ok(),
            tags: row.try_get("tags").ok(),
            created_at: row.try_get("created_at").unwrap(),
            updated_at: row.try_get("updated_at").unwrap(),
        })
        .collect();

    Ok(content_list)
}

#[tauri::command]
pub async fn publish_marketing_content(
    content_id: String,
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
        UPDATE marketing_content 
        SET status = 'published', published_at = ?, updated_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&now)
    .bind(&now)
    .bind(&content_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn update_marketing_content(
    content_id: String,
    title: Option<String>,
    content: Option<String>,
    tags: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();
    let mut updates = Vec::new();
    let mut query = "UPDATE marketing_content SET updated_at = ?".to_string();

    if title.is_some() {
        updates.push("title = ?");
    }
    if content.is_some() {
        updates.push("content = ?");
    }
    if tags.is_some() {
        updates.push("tags = ?");
    }

    if !updates.is_empty() {
        query.push_str(", ");
        query.push_str(&updates.join(", "));
    }

    query.push_str(" WHERE id = ?");

    let mut q = sqlx::query(&query).bind(&now);
    
    if let Some(t) = title {
        q = q.bind(t);
    }
    if let Some(c) = content {
        q = q.bind(c);
    }
    if let Some(tg) = tags {
        q = q.bind(tg);
    }
    q = q.bind(content_id);

    q.execute(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn delete_marketing_content(
    content_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    sqlx::query("DELETE FROM marketing_content WHERE id = ?")
        .bind(&content_id)
        .execute(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    Ok(())
}
