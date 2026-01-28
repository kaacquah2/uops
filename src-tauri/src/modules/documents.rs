use serde::{Deserialize, Serialize};
use sqlx::Row;
use std::collections::HashMap;
use tauri::State;
use uuid::Uuid;

use crate::middleware::validate_session;
use crate::AppState;

#[derive(Serialize, Deserialize)]
pub struct DocumentVersion {
    pub id: String,
    pub document_id: String,
    pub version_number: i32,
    pub content: String,
    pub created_by: String,
    pub created_by_email: String,
    pub created_at: String,
}

#[derive(Serialize, Deserialize)]
pub struct Template {
    pub id: String,
    pub name: String,
    pub content: String,
    pub category: String,
    pub variables: Option<Vec<String>>,
    pub created_by: String,
    pub created_at: String,
    pub updated_at: String,
}

#[tauri::command]
pub async fn create_document_version(
    document_id: String,
    content: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<DocumentVersion, String> {
    let db = state.db.lock().await;

    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Get current version number
    let current_version: i32 = sqlx::query_scalar(
        r#"
        SELECT COALESCE(MAX(version_number), 0)
        FROM document_versions
        WHERE document_id = ?
        "#,
    )
    .bind(&document_id)
    .fetch_one(&db.pool)
    .await
    .unwrap_or(0);

    let new_version = current_version + 1;
    let version_id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO document_versions (id, document_id, version_number, content, created_by, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&version_id)
    .bind(&document_id)
    .bind(new_version)
    .bind(&content)
    .bind(&user.id)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create version: {}", e))?;

    // Update the main document content
    sqlx::query(
        r#"
        UPDATE knowledge_items
        SET content = ?, updated_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&content)
    .bind(&now)
    .bind(&document_id)
    .execute(&db.pool)
    .await
    .ok(); // Don't fail if main document update fails

    Ok(DocumentVersion {
        id: version_id,
        document_id,
        version_number: new_version,
        content,
        created_by: user.id.clone(),
        created_by_email: user.email,
        created_at: now,
    })
}

#[tauri::command]
pub async fn get_document_versions(
    document_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<DocumentVersion>, String> {
    let db = state.db.lock().await;

    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT dv.id, dv.document_id, dv.version_number, dv.content, dv.created_by, u.email as created_by_email, dv.created_at
        FROM document_versions dv
        INNER JOIN users u ON dv.created_by = u.id
        WHERE dv.document_id = ?
        ORDER BY dv.version_number DESC
        "#,
    )
    .bind(&document_id)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch versions: {}", e))?;

    let versions = rows
        .iter()
        .map(|row| DocumentVersion {
            id: row.get("id"),
            document_id: row.get("document_id"),
            version_number: row.get("version_number"),
            content: row.get("content"),
            created_by: row.get("created_by"),
            created_by_email: row.get("created_by_email"),
            created_at: row.get("created_at"),
        })
        .collect();

    Ok(versions)
}

#[tauri::command]
pub async fn restore_document_version(
    version_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;

    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Get the version content
    let row = sqlx::query(
        r#"
        SELECT document_id, content
        FROM document_versions
        WHERE id = ?
        "#,
    )
    .bind(&version_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch version: {}", e))?
    .ok_or_else(|| "Version not found".to_string())?;

    let document_id: String = row.get("document_id");
    let content: String = row.get("content");

    // Create a new version with the restored content
    create_document_version(document_id.clone(), content.clone(), token.clone(), state.clone()).await?;

    Ok(())
}

#[tauri::command]
pub async fn create_template(
    name: String,
    content: String,
    category: String,
    variables: Option<Vec<String>>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Template, String> {
    let db = state.db.lock().await;

    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let template_id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();
    let variables_json = variables.as_ref().map(|v| serde_json::to_string(v).unwrap());

    sqlx::query(
        r#"
        INSERT INTO templates (id, name, content, category, variables, created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&template_id)
    .bind(&name)
    .bind(&content)
    .bind(&category)
    .bind(&variables_json)
    .bind(&user.id)
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create template: {}", e))?;

    Ok(Template {
        id: template_id,
        name,
        content,
        category,
        variables,
        created_by: user.id,
        created_at: now.clone(),
        updated_at: now,
    })
}

#[tauri::command]
pub async fn get_templates(
    category: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<Template>, String> {
    let db = state.db.lock().await;

    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = if let Some(cat) = category {
        sqlx::query(
            r#"
            SELECT id, name, content, category, variables, created_by, created_at, updated_at
            FROM templates
            WHERE category = ?
            ORDER BY name
            "#,
        )
        .bind(&cat)
        .fetch_all(&db.pool)
        .await
    } else {
        sqlx::query(
            r#"
            SELECT id, name, content, category, variables, created_by, created_at, updated_at
            FROM templates
            ORDER BY category, name
            "#,
        )
        .fetch_all(&db.pool)
        .await
    }
    .map_err(|e| format!("Failed to fetch templates: {}", e))?;

    let templates = rows
        .iter()
        .map(|row| {
            let variables_str: Option<String> = row.get("variables");
            let variables = variables_str.and_then(|s| serde_json::from_str(&s).ok());

            Template {
                id: row.get("id"),
                name: row.get("name"),
                content: row.get("content"),
                category: row.get("category"),
                variables,
                created_by: row.get("created_by"),
                created_at: row.get("created_at"),
                updated_at: row.get("updated_at"),
            }
        })
        .collect();

    Ok(templates)
}

#[tauri::command]
pub async fn create_from_template(
    template_id: String,
    variable_values: HashMap<String, String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<serde_json::Value, String> {
    let db = state.db.lock().await;

    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Get template
    let row = sqlx::query(
        r#"
        SELECT content, category
        FROM templates
        WHERE id = ?
        "#,
    )
    .bind(&template_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch template: {}", e))?
    .ok_or_else(|| "Template not found".to_string())?;

    let mut content: String = row.get("content");
    let category: String = row.get("category");

    // Replace variables in content
    for (key, value) in variable_values {
        let placeholder = format!("{{{{{}}}}}", key); // {{ becomes { in format string
        content = content.replace(&placeholder, &value);
    }

    // Create knowledge item from template
    let item_id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO knowledge_items (id, title, content, type, created_by, tags, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&item_id)
    .bind(format!("Document from template"))
    .bind(&content)
    .bind(&category)
    .bind(&user.id)
    .bind("")
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create document: {}", e))?;

    Ok(serde_json::json!({
        "id": item_id,
        "content": content,
        "created_at": now,
    }))
}

#[tauri::command]
pub async fn delete_template(
    template_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;

    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Check if user owns the template or is admin
    let row = sqlx::query(
        r#"
        SELECT created_by
        FROM templates
        WHERE id = ?
        "#,
    )
    .bind(&template_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch template: {}", e))?
    .ok_or_else(|| "Template not found".to_string())?;

    let created_by: String = row.get("created_by");
    if created_by != user.id && !user.roles.contains(&"admin".to_string()) {
        return Err("Permission denied".to_string());
    }

    sqlx::query(
        r#"
        DELETE FROM templates
        WHERE id = ?
        "#,
    )
    .bind(&template_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to delete template: {}", e))?;

    Ok(())
}
