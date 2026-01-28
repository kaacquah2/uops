use serde::{Deserialize, Serialize};
use sqlx::Row;
use tauri::State;
use uuid::Uuid;

use crate::AppState;

#[derive(Serialize, Deserialize, Clone)]
pub struct KnowledgeItem {
    pub id: String,
    pub title: String,
    pub content: String,
    pub r#type: String,
    pub created_by: String,
    pub tags: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Serialize, Deserialize)]
pub struct Decision {
    pub id: String,
    pub title: String,
    pub decision: String,
    pub rationale: String,
    pub approver: String,
    pub status: String,
    pub date: String,
    pub created_at: String,
}

#[tauri::command]
pub async fn create_knowledge_item(
    title: String,
    content: String,
    item_type: String,
    created_by: String,
    tags: Option<String>,
    state: State<'_, AppState>,
) -> Result<KnowledgeItem, String> {
    let db = state.db.lock().await;
    
    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO knowledge_items (id, title, content, type, created_by, tags, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&title)
    .bind(&content)
    .bind(&item_type)
    .bind(&created_by)
    .bind(&tags)
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create knowledge item: {}", e))?;

    // Insert into FTS table
    sqlx::query(
        r#"
        INSERT INTO knowledge_fts (id, title, content, tags)
        VALUES (?, ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&title)
    .bind(&content)
    .bind(&tags)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to index knowledge item: {}", e))?;

    Ok(KnowledgeItem {
        id,
        title,
        content,
        r#type: item_type,
        created_by,
        tags,
        created_at: now.clone(),
        updated_at: now,
    })
}

#[tauri::command]
pub async fn get_knowledge_items(
    state: State<'_, AppState>,
) -> Result<Vec<KnowledgeItem>, String> {
    let db = state.db.lock().await;

    let rows = sqlx::query(
        r#"
        SELECT id, title, content, type, created_by, tags, created_at, updated_at
        FROM knowledge_items
        ORDER BY updated_at DESC
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch knowledge items: {}", e))?;

    let items = rows
        .iter()
        .map(|row| KnowledgeItem {
            id: row.get("id"),
            title: row.get("title"),
            content: row.get("content"),
            r#type: row.get("type"),
            created_by: row.get("created_by"),
            tags: row.get("tags"),
            created_at: row.get("created_at"),
            updated_at: row.get("updated_at"),
        })
        .collect();

    Ok(items)
}

#[tauri::command]
pub async fn update_knowledge_item(
    id: String,
    title: String,
    content: String,
    tags: Option<String>,
    state: State<'_, AppState>,
) -> Result<KnowledgeItem, String> {
    let db = state.db.lock().await;
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE knowledge_items
        SET title = ?, content = ?, tags = ?, updated_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&title)
    .bind(&content)
    .bind(&tags)
    .bind(&now)
    .bind(&id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to update knowledge item: {}", e))?;

    // Update FTS table
    sqlx::query(
        r#"
        UPDATE knowledge_fts
        SET title = ?, content = ?, tags = ?
        WHERE id = ?
        "#,
    )
    .bind(&title)
    .bind(&content)
    .bind(&tags)
    .bind(&id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to update index: {}", e))?;

    // Fetch updated item
    let row = sqlx::query(
        r#"
        SELECT id, title, content, type, created_by, tags, created_at, updated_at
        FROM knowledge_items
        WHERE id = ?
        "#,
    )
    .bind(&id)
    .fetch_one(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch updated item: {}", e))?;

    Ok(KnowledgeItem {
        id: row.get("id"),
        title: row.get("title"),
        content: row.get("content"),
        r#type: row.get("type"),
        created_by: row.get("created_by"),
        tags: row.get("tags"),
        created_at: row.get("created_at"),
        updated_at: row.get("updated_at"),
    })
}

#[tauri::command]
pub async fn delete_knowledge_item(
    id: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;

    sqlx::query(
        r#"
        DELETE FROM knowledge_items WHERE id = ?
        "#,
    )
    .bind(&id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to delete knowledge item: {}", e))?;

    // Delete from FTS
    sqlx::query(
        r#"
        DELETE FROM knowledge_fts WHERE id = ?
        "#,
    )
    .bind(&id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to delete from index: {}", e))?;

    Ok(())
}

#[tauri::command]
pub async fn search_knowledge(
    query: String,
    state: State<'_, AppState>,
) -> Result<Vec<KnowledgeItem>, String> {
    let db = state.db.lock().await;

    let rows = sqlx::query(
        r#"
        SELECT ki.id, ki.title, ki.content, ki.type, ki.created_by, ki.tags, ki.created_at, ki.updated_at
        FROM knowledge_items ki
        INNER JOIN knowledge_fts fts ON ki.id = fts.id
        WHERE knowledge_fts MATCH ?
        ORDER BY rank
        "#,
    )
    .bind(&query)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to search knowledge items: {}", e))?;

    let items = rows
        .iter()
        .map(|row| KnowledgeItem {
            id: row.get("id"),
            title: row.get("title"),
            content: row.get("content"),
            r#type: row.get("type"),
            created_by: row.get("created_by"),
            tags: row.get("tags"),
            created_at: row.get("created_at"),
            updated_at: row.get("updated_at"),
        })
        .collect();

    Ok(items)
}

#[tauri::command]
pub async fn create_decision(
    title: String,
    decision: String,
    rationale: String,
    approver: String,
    date: String,
    state: State<'_, AppState>,
) -> Result<Decision, String> {
    let db = state.db.lock().await;
    
    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO decisions (id, title, decision, rationale, approver, status, date, created_at)
        VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&title)
    .bind(&decision)
    .bind(&rationale)
    .bind(&approver)
    .bind(&date)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create decision: {}", e))?;

    Ok(Decision {
        id,
        title,
        decision,
        rationale,
        approver,
        status: "pending".to_string(),
        date,
        created_at: now,
    })
}

#[tauri::command]
pub async fn get_decisions(
    state: State<'_, AppState>,
) -> Result<Vec<Decision>, String> {
    let db = state.db.lock().await;

    let rows = sqlx::query(
        r#"
        SELECT id, title, decision, rationale, approver, status, date, created_at
        FROM decisions
        ORDER BY created_at DESC
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch decisions: {}", e))?;

    let decisions = rows
        .iter()
        .map(|row| Decision {
            id: row.get("id"),
            title: row.get("title"),
            decision: row.get("decision"),
            rationale: row.get("rationale"),
            approver: row.get("approver"),
            status: row.get("status"),
            date: row.get("date"),
            created_at: row.get("created_at"),
        })
        .collect();

    Ok(decisions)
}
