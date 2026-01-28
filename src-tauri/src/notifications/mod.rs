pub mod email;

use serde::{Deserialize, Serialize};
use sqlx::{Pool, Row, Sqlite};
use uuid::Uuid;

use crate::error::AppResult;
pub use email::{EmailConfig, EmailService};

#[derive(Serialize, Deserialize, Clone)]
pub struct Notification {
    pub id: String,
    pub user_id: String,
    pub notification_type: String,
    pub title: String,
    pub message: String,
    pub action_url: Option<String>,
    pub read: bool,
    pub created_at: String,
}

pub struct NotificationService;

impl NotificationService {
    pub async fn create_notification(
        user_id: &str,
        notification_type: &str,
        title: &str,
        message: &str,
        action_url: Option<String>,
        pool: &Pool<Sqlite>,
    ) -> AppResult<Notification> {
        let notification_id = Uuid::new_v4().to_string();
        let now = chrono::Utc::now().to_rfc3339();

        sqlx::query(
            r#"
            INSERT INTO notifications (id, user_id, type, title, message, action_url, read, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 0, ?)
            "#,
        )
        .bind(&notification_id)
        .bind(user_id)
        .bind(notification_type)
        .bind(title)
        .bind(message)
        .bind(&action_url)
        .bind(&now)
        .execute(pool)
        .await?;

        Ok(Notification {
            id: notification_id,
            user_id: user_id.to_string(),
            notification_type: notification_type.to_string(),
            title: title.to_string(),
            message: message.to_string(),
            action_url,
            read: false,
            created_at: now,
        })
    }

    pub async fn notify_users(
        user_ids: Vec<String>,
        notification_type: &str,
        title: &str,
        message: &str,
        action_url: Option<String>,
        pool: &Pool<Sqlite>,
    ) -> AppResult<()> {
        for user_id in user_ids {
            Self::create_notification(
                &user_id,
                notification_type,
                title,
                message,
                action_url.clone(),
                pool,
            )
            .await
            .ok(); // Don't fail entire operation if one notification fails
        }

        Ok(())
    }

    pub async fn get_user_notifications(
        user_id: &str,
        unread_only: bool,
        limit: i32,
        pool: &Pool<Sqlite>,
    ) -> AppResult<Vec<Notification>> {
        let rows = if unread_only {
            sqlx::query(
                r#"
                SELECT id, user_id, type, title, message, action_url, read, created_at
                FROM notifications
                WHERE user_id = ? AND read = 0
                ORDER BY created_at DESC
                LIMIT ?
                "#,
            )
            .bind(user_id)
            .bind(limit)
            .fetch_all(pool)
            .await?
        } else {
            sqlx::query(
                r#"
                SELECT id, user_id, type, title, message, action_url, read, created_at
                FROM notifications
                WHERE user_id = ?
                ORDER BY created_at DESC
                LIMIT ?
                "#,
            )
            .bind(user_id)
            .bind(limit)
            .fetch_all(pool)
            .await?
        };

        let notifications = rows
            .iter()
            .map(|row| Notification {
                id: row.get("id"),
                user_id: row.get("user_id"),
                notification_type: row.get("type"),
                title: row.get("title"),
                message: row.get("message"),
                action_url: row.get("action_url"),
                read: row.get::<i32, _>("read") != 0,
                created_at: row.get("created_at"),
            })
            .collect();

        Ok(notifications)
    }

    pub async fn mark_as_read(
        notification_id: &str,
        pool: &Pool<Sqlite>,
    ) -> AppResult<()> {
        sqlx::query(
            r#"
            UPDATE notifications
            SET read = 1
            WHERE id = ?
            "#,
        )
        .bind(notification_id)
        .execute(pool)
        .await?;

        Ok(())
    }

    pub async fn mark_all_as_read(user_id: &str, pool: &Pool<Sqlite>) -> AppResult<()> {
        sqlx::query(
            r#"
            UPDATE notifications
            SET read = 1
            WHERE user_id = ? AND read = 0
            "#,
        )
        .bind(user_id)
        .execute(pool)
        .await?;

        Ok(())
    }

    pub async fn get_unread_count(user_id: &str, pool: &Pool<Sqlite>) -> AppResult<i32> {
        let count: i32 = sqlx::query_scalar(
            r#"
            SELECT COUNT(*)
            FROM notifications
            WHERE user_id = ? AND read = 0
            "#,
        )
        .bind(user_id)
        .fetch_one(pool)
        .await?;

        Ok(count)
    }
}

// Tauri commands

use tauri::State;
use crate::middleware::validate_session;
use crate::AppState;

#[tauri::command]
pub async fn get_notifications(
    unread_only: bool,
    limit: Option<i32>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<Notification>, String> {
    let db = state.db.lock().await;

    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    NotificationService::get_user_notifications(&user.id, unread_only, limit.unwrap_or(50), &db.pool)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn mark_notification_read(
    notification_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;

    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    NotificationService::mark_as_read(&notification_id, &db.pool)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn mark_all_notifications_read(
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;

    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    NotificationService::mark_all_as_read(&user.id, &db.pool)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn get_unread_notification_count(
    token: String,
    state: State<'_, AppState>,
) -> Result<i32, String> {
    let db = state.db.lock().await;

    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    NotificationService::get_unread_count(&user.id, &db.pool)
        .await
        .map_err(|e| e.to_string())
}
