use serde::{Deserialize, Serialize};
use sqlx::Row;
use tauri::State;
use uuid::Uuid;

use crate::middleware::validate_session;
use crate::AppState;

#[derive(Serialize, Deserialize)]
pub struct Activity {
    pub id: String,
    pub user_id: String,
    pub user_email: String,
    pub entity_type: String,
    pub entity_id: String,
    pub action: String,
    pub description: String,
    pub metadata: Option<String>,
    pub created_at: String,
}

#[derive(Serialize, Deserialize)]
pub struct Comment {
    pub id: String,
    pub entity_type: String,
    pub entity_id: String,
    pub user_id: String,
    pub user_email: String,
    pub content: String,
    pub parent_id: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[tauri::command]
pub async fn create_activity(
    entity_type: String,
    entity_id: String,
    action: String,
    description: String,
    metadata: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Activity, String> {
    let db = state.db.lock().await;

    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let activity_id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO activity_feed (id, user_id, entity_type, entity_id, action, description, metadata, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&activity_id)
    .bind(&user.id)
    .bind(&entity_type)
    .bind(&entity_id)
    .bind(&action)
    .bind(&description)
    .bind(&metadata)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create activity: {}", e))?;

    Ok(Activity {
        id: activity_id,
        user_id: user.id.clone(),
        user_email: user.email,
        entity_type,
        entity_id,
        action,
        description,
        metadata,
        created_at: now,
    })
}

#[tauri::command]
pub async fn get_activity_feed(
    entity_type: Option<String>,
    entity_id: Option<String>,
    limit: Option<i32>,
    offset: Option<i32>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<Activity>, String> {
    let db = state.db.lock().await;

    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let limit = limit.unwrap_or(50);
    let offset = offset.unwrap_or(0);

    let rows = if let Some(et) = entity_type {
        if let Some(ei) = entity_id {
            // Filter by both entity_type and entity_id
            sqlx::query(
                r#"
                SELECT a.id, a.user_id, u.email as user_email, a.entity_type, a.entity_id, 
                       a.action, a.description, a.metadata, a.created_at
                FROM activity_feed a
                INNER JOIN users u ON a.user_id = u.id
                WHERE a.entity_type = ? AND a.entity_id = ?
                ORDER BY a.created_at DESC
                LIMIT ? OFFSET ?
                "#,
            )
            .bind(&et)
            .bind(&ei)
            .bind(limit)
            .bind(offset)
            .fetch_all(&db.pool)
            .await
        } else {
            // Filter by entity_type only
            sqlx::query(
                r#"
                SELECT a.id, a.user_id, u.email as user_email, a.entity_type, a.entity_id, 
                       a.action, a.description, a.metadata, a.created_at
                FROM activity_feed a
                INNER JOIN users u ON a.user_id = u.id
                WHERE a.entity_type = ?
                ORDER BY a.created_at DESC
                LIMIT ? OFFSET ?
                "#,
            )
            .bind(&et)
            .bind(limit)
            .bind(offset)
            .fetch_all(&db.pool)
            .await
        }
    } else {
        // No filters
        sqlx::query(
            r#"
            SELECT a.id, a.user_id, u.email as user_email, a.entity_type, a.entity_id, 
                   a.action, a.description, a.metadata, a.created_at
            FROM activity_feed a
            INNER JOIN users u ON a.user_id = u.id
            ORDER BY a.created_at DESC
            LIMIT ? OFFSET ?
            "#,
        )
        .bind(limit)
        .bind(offset)
        .fetch_all(&db.pool)
        .await
    }
    .map_err(|e| format!("Failed to fetch activity feed: {}", e))?;

    let activities = rows
        .iter()
        .map(|row| Activity {
            id: row.get("id"),
            user_id: row.get("user_id"),
            user_email: row.get("user_email"),
            entity_type: row.get("entity_type"),
            entity_id: row.get("entity_id"),
            action: row.get("action"),
            description: row.get("description"),
            metadata: row.get("metadata"),
            created_at: row.get("created_at"),
        })
        .collect();

    Ok(activities)
}

#[tauri::command]
pub async fn create_comment(
    entity_type: String,
    entity_id: String,
    content: String,
    parent_id: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Comment, String> {
    let db = state.db.lock().await;

    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let comment_id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO comments (id, entity_type, entity_id, user_id, content, parent_id, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&comment_id)
    .bind(&entity_type)
    .bind(&entity_id)
    .bind(&user.id)
    .bind(&content)
    .bind(&parent_id)
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create comment: {}", e))?;

    // Create activity for the comment
    let description = format!("{} commented on {}", user.email, entity_type);
    let activity_id = Uuid::new_v4().to_string();
    sqlx::query(
        r#"
        INSERT INTO activity_feed (id, user_id, entity_type, entity_id, action, description, metadata, created_at)
        VALUES (?, ?, ?, ?, 'comment', ?, NULL, ?)
        "#,
    )
    .bind(&activity_id)
    .bind(&user.id)
    .bind(&entity_type)
    .bind(&entity_id)
    .bind(&description)
    .bind(&now)
    .execute(&db.pool)
    .await
    .ok(); // Don't fail if activity creation fails

    Ok(Comment {
        id: comment_id,
        entity_type,
        entity_id,
        user_id: user.id.clone(),
        user_email: user.email,
        content,
        parent_id,
        created_at: now.clone(),
        updated_at: now,
    })
}

#[tauri::command]
pub async fn get_comments(
    entity_type: String,
    entity_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<Comment>, String> {
    let db = state.db.lock().await;

    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT c.id, c.entity_type, c.entity_id, c.user_id, u.email as user_email,
               c.content, c.parent_id, c.created_at, c.updated_at
        FROM comments c
        INNER JOIN users u ON c.user_id = u.id
        WHERE c.entity_type = ? AND c.entity_id = ?
        ORDER BY c.created_at ASC
        "#,
    )
    .bind(&entity_type)
    .bind(&entity_id)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch comments: {}", e))?;

    let comments = rows
        .iter()
        .map(|row| Comment {
            id: row.get("id"),
            entity_type: row.get("entity_type"),
            entity_id: row.get("entity_id"),
            user_id: row.get("user_id"),
            user_email: row.get("user_email"),
            content: row.get("content"),
            parent_id: row.get("parent_id"),
            created_at: row.get("created_at"),
            updated_at: row.get("updated_at"),
        })
        .collect();

    Ok(comments)
}

#[tauri::command]
pub async fn update_comment(
    comment_id: String,
    content: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<Comment, String> {
    let db = state.db.lock().await;

    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Check if user owns the comment
    let row = sqlx::query(
        r#"
        SELECT user_id, entity_type, entity_id, parent_id, created_at
        FROM comments
        WHERE id = ?
        "#,
    )
    .bind(&comment_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch comment: {}", e))?
    .ok_or_else(|| "Comment not found".to_string())?;

    let comment_user_id: String = row.get("user_id");
    if comment_user_id != user.id && !user.roles.contains(&"admin".to_string()) {
        return Err("Permission denied".to_string());
    }

    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE comments
        SET content = ?, updated_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&content)
    .bind(&now)
    .bind(&comment_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to update comment: {}", e))?;

    Ok(Comment {
        id: comment_id,
        entity_type: row.get("entity_type"),
        entity_id: row.get("entity_id"),
        user_id: user.id.clone(),
        user_email: user.email,
        content,
        parent_id: row.get("parent_id"),
        created_at: row.get("created_at"),
        updated_at: now,
    })
}

#[tauri::command]
pub async fn delete_comment(
    comment_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;

    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Check if user owns the comment
    let row = sqlx::query(
        r#"
        SELECT user_id
        FROM comments
        WHERE id = ?
        "#,
    )
    .bind(&comment_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch comment: {}", e))?
    .ok_or_else(|| "Comment not found".to_string())?;

    let comment_user_id: String = row.get("user_id");
    if comment_user_id != user.id && !user.roles.contains(&"admin".to_string()) {
        return Err("Permission denied".to_string());
    }

    sqlx::query(
        r#"
        DELETE FROM comments
        WHERE id = ?
        "#,
    )
    .bind(&comment_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to delete comment: {}", e))?;

    Ok(())
}
