use serde::{Deserialize, Serialize};
use sqlx::{Pool, Row, Sqlite};
use uuid::Uuid;

use crate::error::{AppError, AppResult};

#[derive(Serialize, Deserialize, Clone)]
pub struct Integration {
    pub id: String,
    pub integration_type: String,
    pub name: String,
    pub config: serde_json::Value,
    pub active: bool,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Serialize, Deserialize)]
pub struct SlackConfig {
    pub webhook_url: String,
    pub channel: Option<String>,
}

#[derive(Serialize, Deserialize)]
pub struct EmailConfig {
    pub smtp_host: String,
    pub smtp_port: u16,
    pub smtp_username: String,
    pub smtp_password: String,
    pub from_email: String,
}

#[derive(Serialize, Deserialize)]
pub struct WebhookConfig {
    pub url: String,
    pub auth_header: Option<String>,
    pub method: String,
}

pub struct IntegrationService;

impl IntegrationService {
    pub async fn create_integration(
        integration_type: &str,
        name: &str,
        config: serde_json::Value,
        pool: &Pool<Sqlite>,
    ) -> AppResult<Integration> {
        let integration_id = Uuid::new_v4().to_string();
        let now = chrono::Utc::now().to_rfc3339();
        let config_json = serde_json::to_string(&config)
            .map_err(|e| AppError::Internal(format!("Failed to serialize config: {}", e)))?;

        sqlx::query(
            r#"
            INSERT INTO integrations (id, integration_type, name, config, active, created_at, updated_at)
            VALUES (?, ?, ?, ?, 1, ?, ?)
            "#,
        )
        .bind(&integration_id)
        .bind(integration_type)
        .bind(name)
        .bind(&config_json)
        .bind(&now)
        .bind(&now)
        .execute(pool)
        .await?;

        Ok(Integration {
            id: integration_id,
            integration_type: integration_type.to_string(),
            name: name.to_string(),
            config,
            active: true,
            created_at: now.clone(),
            updated_at: now,
        })
    }

    pub async fn get_integrations(
        integration_type: Option<String>,
        pool: &Pool<Sqlite>,
    ) -> AppResult<Vec<Integration>> {
        let rows = if let Some(it) = integration_type {
            sqlx::query(
                r#"
                SELECT id, integration_type, name, config, active, created_at, updated_at
                FROM integrations
                WHERE integration_type = ?
                ORDER BY name
                "#,
            )
            .bind(&it)
            .fetch_all(pool)
            .await?
        } else {
            sqlx::query(
                r#"
                SELECT id, integration_type, name, config, active, created_at, updated_at
                FROM integrations
                ORDER BY integration_type, name
                "#,
            )
            .fetch_all(pool)
            .await?
        };

        let integrations = rows
            .iter()
            .map(|row| {
                let config_str: String = row.get("config");
                let config: serde_json::Value = serde_json::from_str(&config_str)
                    .unwrap_or(serde_json::json!({}));

                Integration {
                    id: row.get("id"),
                    integration_type: row.get("integration_type"),
                    name: row.get("name"),
                    config,
                    active: row.get::<i32, _>("active") != 0,
                    created_at: row.get("created_at"),
                    updated_at: row.get("updated_at"),
                }
            })
            .collect();

        Ok(integrations)
    }

    pub async fn trigger_webhook(
        integration_id: &str,
        payload: serde_json::Value,
        pool: &Pool<Sqlite>,
    ) -> AppResult<()> {
        let row = sqlx::query(
            r#"
            SELECT config, active
            FROM integrations
            WHERE id = ? AND integration_type = 'webhook'
            "#,
        )
        .bind(integration_id)
        .fetch_optional(pool)
        .await?
        .ok_or_else(|| AppError::NotFound("Integration not found".to_string()))?;

        let active: bool = row.get::<i32, _>("active") != 0;
        if !active {
            return Ok(()); // Silently skip inactive integrations
        }

        let config_str: String = row.get("config");
        let config: WebhookConfig = serde_json::from_str(&config_str)
            .map_err(|e| AppError::Internal(format!("Invalid webhook config: {}", e)))?;

        // In production, this would make an actual HTTP request
        // For now, we just log it
        println!("Webhook trigger: {} -> {}", integration_id, config.url);
        println!("Payload: {}", serde_json::to_string_pretty(&payload).unwrap());

        Ok(())
    }
}

// Tauri commands

use tauri::State;
use crate::middleware::{require_admin, validate_session};
use crate::AppState;

#[tauri::command]
pub async fn create_integration(
    integration_type: String,
    name: String,
    config: serde_json::Value,
    token: String,
    state: State<'_, AppState>,
) -> Result<Integration, String> {
    let db = state.db.lock().await;

    require_admin(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    IntegrationService::create_integration(&integration_type, &name, config, &db.pool)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn get_integrations(
    integration_type: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<Integration>, String> {
    let db = state.db.lock().await;

    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    IntegrationService::get_integrations(integration_type, &db.pool)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn update_integration(
    integration_id: String,
    name: String,
    config: serde_json::Value,
    active: bool,
    token: String,
    state: State<'_, AppState>,
) -> Result<Integration, String> {
    let db = state.db.lock().await;

    require_admin(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();
    let config_json = serde_json::to_string(&config)
        .map_err(|e| format!("Failed to serialize config: {}", e))?;

    sqlx::query(
        r#"
        UPDATE integrations
        SET name = ?, config = ?, active = ?, updated_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&name)
    .bind(&config_json)
    .bind(active as i32)
    .bind(&now)
    .bind(&integration_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to update integration: {}", e))?;

    // Get the integration_type
    let row = sqlx::query(
        r#"
        SELECT integration_type, created_at
        FROM integrations
        WHERE id = ?
        "#,
    )
    .bind(&integration_id)
    .fetch_one(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch integration: {}", e))?;

    Ok(Integration {
        id: integration_id,
        integration_type: row.get("integration_type"),
        name,
        config,
        active,
        created_at: row.get("created_at"),
        updated_at: now,
    })
}

#[tauri::command]
pub async fn delete_integration(
    integration_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;

    require_admin(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    sqlx::query(
        r#"
        DELETE FROM integrations
        WHERE id = ?
        "#,
    )
    .bind(&integration_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to delete integration: {}", e))?;

    Ok(())
}

#[tauri::command]
pub async fn test_integration(
    integration_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<String, String> {
    let db = state.db.lock().await;

    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Trigger a test webhook
    let test_payload = serde_json::json!({
        "test": true,
        "message": "Test notification from UOP Platform",
        "timestamp": chrono::Utc::now().to_rfc3339(),
    });

    IntegrationService::trigger_webhook(&integration_id, test_payload, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    Ok("Integration test completed. Check logs for details.".to_string())
}
