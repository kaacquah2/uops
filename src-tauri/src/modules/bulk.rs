use serde::{Deserialize, Serialize};
use sqlx::Row;
use tauri::State;

use crate::middleware::validate_session;
use crate::AppState;

#[derive(Serialize, Deserialize)]
pub struct BulkResult {
    pub total: usize,
    pub successful: usize,
    pub failed: usize,
    pub errors: Vec<String>,
}

#[derive(Serialize, Deserialize)]
pub struct CsvImportResult {
    pub total_rows: usize,
    pub imported: usize,
    pub skipped: usize,
    pub errors: Vec<String>,
}

#[tauri::command]
pub async fn bulk_update_knowledge(
    entity_ids: Vec<String>,
    updates: serde_json::Value,
    token: String,
    state: State<'_, AppState>,
) -> Result<BulkResult, String> {
    let db = state.db.lock().await;

    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let mut successful = 0;
    let mut failed = 0;
    let mut errors = Vec::new();

    for entity_id in &entity_ids {
        // Build update query based on provided fields
        let mut set_clauses = Vec::new();
        let mut has_updates = false;

        if let Some(title) = updates.get("title").and_then(|v| v.as_str()) {
            set_clauses.push(format!("title = '{}'", title.replace("'", "''")));
            has_updates = true;
        }

        if let Some(content) = updates.get("content").and_then(|v| v.as_str()) {
            set_clauses.push(format!("content = '{}'", content.replace("'", "''")));
            has_updates = true;
        }

        if let Some(tags) = updates.get("tags").and_then(|v| v.as_str()) {
            set_clauses.push(format!("tags = '{}'", tags.replace("'", "''")));
            has_updates = true;
        }

        if !has_updates {
            continue;
        }

        set_clauses.push(format!(
            "updated_at = '{}'",
            chrono::Utc::now().to_rfc3339()
        ));

        let query = format!(
            "UPDATE knowledge_items SET {} WHERE id = ?",
            set_clauses.join(", ")
        );

        match sqlx::query(&query)
            .bind(entity_id)
            .execute(&db.pool)
            .await
        {
            Ok(_) => successful += 1,
            Err(e) => {
                failed += 1;
                errors.push(format!("Failed to update {}: {}", entity_id, e));
            }
        }
    }

    Ok(BulkResult {
        total: entity_ids.len(),
        successful,
        failed,
        errors,
    })
}

#[tauri::command]
pub async fn bulk_delete(
    entity_type: String,
    entity_ids: Vec<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<BulkResult, String> {
    let db = state.db.lock().await;

    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Map entity type to table name
    let table = match entity_type.as_str() {
        "knowledge" => "knowledge_items",
        "assets" => "assets",
        "incidents" => "incidents",
        "risks" => "risks",
        "contracts" => "contracts",
        "classifications" => "classifications",
        _ => return Err("Invalid entity type".to_string()),
    };

    let mut successful = 0;
    let mut failed = 0;
    let mut errors = Vec::new();

    for entity_id in &entity_ids {
        let query = format!("DELETE FROM {} WHERE id = ?", table);

        match sqlx::query(&query)
            .bind(entity_id)
            .execute(&db.pool)
            .await
        {
            Ok(_) => successful += 1,
            Err(e) => {
                failed += 1;
                errors.push(format!("Failed to delete {}: {}", entity_id, e));
            }
        }
    }

    Ok(BulkResult {
        total: entity_ids.len(),
        successful,
        failed,
        errors,
    })
}

#[tauri::command]
pub async fn export_to_csv(
    entity_type: String,
    entity_ids: Option<Vec<String>>,
    token: String,
    state: State<'_, AppState>,
) -> Result<String, String> {
    let db = state.db.lock().await;

    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    match entity_type.as_str() {
        "knowledge" => {
            let rows = if let Some(ids) = entity_ids {
                // Build IN clause
                let placeholders = ids.iter().map(|_| "?").collect::<Vec<_>>().join(",");
                let query = format!(
                    "SELECT id, title, content, type, tags, created_at FROM knowledge_items WHERE id IN ({})",
                    placeholders
                );

                let mut q = sqlx::query(&query);
                for id in ids {
                    q = q.bind(id);
                }
                q.fetch_all(&db.pool).await
            } else {
                sqlx::query("SELECT id, title, content, type, tags, created_at FROM knowledge_items")
                    .fetch_all(&db.pool)
                    .await
            }
            .map_err(|e| format!("Failed to fetch data: {}", e))?;

            // Build CSV
            let mut csv = String::from("ID,Title,Content,Type,Tags,Created At\n");
            for row in rows {
                let id: String = row.get("id");
                let title: String = row.get("title");
                let content: String = row.get("content");
                let item_type: String = row.get("type");
                let tags: Option<String> = row.get("tags");
                let created_at: String = row.get("created_at");

                csv.push_str(&format!(
                    "\"{}\",\"{}\",\"{}\",\"{}\",\"{}\",\"{}\"\n",
                    id.replace("\"", "\"\""),
                    title.replace("\"", "\"\""),
                    content.replace("\"", "\"\"").chars().take(100).collect::<String>(), // Truncate content
                    item_type.replace("\"", "\"\""),
                    tags.unwrap_or_default().replace("\"", "\"\""),
                    created_at.replace("\"", "\"\""),
                ));
            }

            Ok(csv)
        }
        "assets" => {
            let rows = if let Some(ids) = entity_ids {
                let placeholders = ids.iter().map(|_| "?").collect::<Vec<_>>().join(",");
                let query = format!(
                    "SELECT id, name, type, serial, location, status, created_at FROM assets WHERE id IN ({})",
                    placeholders
                );

                let mut q = sqlx::query(&query);
                for id in ids {
                    q = q.bind(id);
                }
                q.fetch_all(&db.pool).await
            } else {
                sqlx::query("SELECT id, name, type, serial, location, status, created_at FROM assets")
                    .fetch_all(&db.pool)
                    .await
            }
            .map_err(|e| format!("Failed to fetch data: {}", e))?;

            let mut csv = String::from("ID,Name,Type,Serial,Location,Status,Created At\n");
            for row in rows {
                csv.push_str(&format!(
                    "\"{}\",\"{}\",\"{}\",\"{}\",\"{}\",\"{}\",\"{}\"\n",
                    row.get::<String, _>("id").replace("\"", "\"\""),
                    row.get::<String, _>("name").replace("\"", "\"\""),
                    row.get::<String, _>("type").replace("\"", "\"\""),
                    row.get::<Option<String>, _>("serial")
                        .unwrap_or_default()
                        .replace("\"", "\"\""),
                    row.get::<Option<String>, _>("location")
                        .unwrap_or_default()
                        .replace("\"", "\"\""),
                    row.get::<String, _>("status").replace("\"", "\"\""),
                    row.get::<String, _>("created_at").replace("\"", "\"\""),
                ));
            }

            Ok(csv)
        }
        _ => Err("Unsupported entity type for export".to_string()),
    }
}

#[tauri::command]
pub async fn import_from_csv(
    entity_type: String,
    csv_data: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<CsvImportResult, String> {
    let db = state.db.lock().await;

    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Simple CSV parsing (would be better with a proper CSV library)
    let lines: Vec<&str> = csv_data.lines().collect();
    if lines.is_empty() {
        return Err("CSV data is empty".to_string());
    }

    let mut imported = 0;
    let mut skipped = 0;
    let mut errors = Vec::new();

    // Skip header row
    for (idx, line) in lines.iter().skip(1).enumerate() {
        // Very basic CSV parsing (doesn't handle quoted commas properly)
        let fields: Vec<&str> = line.split(',').map(|s| s.trim_matches('"')).collect();

        match entity_type.as_str() {
            "knowledge" => {
                if fields.len() < 4 {
                    skipped += 1;
                    errors.push(format!("Row {}: Invalid format", idx + 2));
                    continue;
                }

                let title = fields.get(0).unwrap_or(&"");
                let content = fields.get(1).unwrap_or(&"");
                let item_type = fields.get(2).unwrap_or(&"");
                let tags = fields.get(3).unwrap_or(&"");

                let id = uuid::Uuid::new_v4().to_string();
                let now = chrono::Utc::now().to_rfc3339();

                match sqlx::query(
                    r#"
                    INSERT INTO knowledge_items (id, title, content, type, tags, created_by, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    "#,
                )
                .bind(&id)
                .bind(title)
                .bind(content)
                .bind(item_type)
                .bind(tags)
                .bind(&user.id)
                .bind(&now)
                .bind(&now)
                .execute(&db.pool)
                .await
                {
                    Ok(_) => imported += 1,
                    Err(e) => {
                        skipped += 1;
                        errors.push(format!("Row {}: {}", idx + 2, e));
                    }
                }
            }
            _ => {
                return Err("Unsupported entity type for import".to_string());
            }
        }
    }

    Ok(CsvImportResult {
        total_rows: lines.len() - 1,
        imported,
        skipped,
        errors,
    })
}
