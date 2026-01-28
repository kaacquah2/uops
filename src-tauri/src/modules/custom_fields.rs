use serde::{Deserialize, Serialize};
use sqlx::Row;
use tauri::State;
use uuid::Uuid;

use crate::middleware::{require_admin, validate_session};
use crate::AppState;

#[derive(Serialize, Deserialize)]
pub struct CustomField {
    pub id: String,
    pub entity_type: String,
    pub field_name: String,
    pub field_type: String,
    pub options: Option<Vec<String>>,
    pub required: bool,
    pub validation_rules: Option<String>,
    pub created_at: String,
}

#[derive(Serialize, Deserialize)]
pub struct CustomFieldValue {
    pub id: String,
    pub field_id: String,
    pub entity_id: String,
    pub value: String,
    pub created_at: String,
    pub updated_at: String,
}

#[tauri::command]
pub async fn create_custom_field(
    entity_type: String,
    field_name: String,
    field_type: String,
    options: Option<Vec<String>>,
    required: bool,
    validation_rules: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<CustomField, String> {
    let db = state.db.lock().await;

    // Require admin permission
    require_admin(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let field_id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();
    let options_json = options.as_ref().map(|o| serde_json::to_string(o).unwrap());

    sqlx::query(
        r#"
        INSERT INTO custom_fields (id, entity_type, field_name, field_type, options, required, validation_rules, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&field_id)
    .bind(&entity_type)
    .bind(&field_name)
    .bind(&field_type)
    .bind(&options_json)
    .bind(required as i32)
    .bind(&validation_rules)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to create custom field: {}", e))?;

    Ok(CustomField {
        id: field_id,
        entity_type,
        field_name,
        field_type,
        options,
        required,
        validation_rules,
        created_at: now,
    })
}

#[tauri::command]
pub async fn get_custom_fields(
    entity_type: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<CustomField>, String> {
    let db = state.db.lock().await;

    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT id, entity_type, field_name, field_type, options, required, validation_rules, created_at
        FROM custom_fields
        WHERE entity_type = ?
        ORDER BY field_name
        "#,
    )
    .bind(&entity_type)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch custom fields: {}", e))?;

    let fields = rows
        .iter()
        .map(|row| {
            let options_str: Option<String> = row.get("options");
            let options = options_str.and_then(|s| serde_json::from_str(&s).ok());

            CustomField {
                id: row.get("id"),
                entity_type: row.get("entity_type"),
                field_name: row.get("field_name"),
                field_type: row.get("field_type"),
                options,
                required: row.get::<i32, _>("required") != 0,
                validation_rules: row.get("validation_rules"),
                created_at: row.get("created_at"),
            }
        })
        .collect();

    Ok(fields)
}

#[tauri::command]
pub async fn delete_custom_field(
    field_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;

    require_admin(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    sqlx::query(
        r#"
        DELETE FROM custom_fields
        WHERE id = ?
        "#,
    )
    .bind(&field_id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to delete custom field: {}", e))?;

    Ok(())
}

#[tauri::command]
pub async fn set_custom_field_value(
    field_id: String,
    entity_id: String,
    value: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<CustomFieldValue, String> {
    let db = state.db.lock().await;

    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    // Check if value already exists
    let existing = sqlx::query(
        r#"
        SELECT id
        FROM custom_field_values
        WHERE field_id = ? AND entity_id = ?
        "#,
    )
    .bind(&field_id)
    .bind(&entity_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| format!("Failed to check existing value: {}", e))?;

    if let Some(row) = existing {
        let value_id: String = row.get("id");
        // Update existing value
        sqlx::query(
            r#"
            UPDATE custom_field_values
            SET value = ?, updated_at = ?
            WHERE id = ?
            "#,
        )
        .bind(&value)
        .bind(&now)
        .bind(&value_id)
        .execute(&db.pool)
        .await
        .map_err(|e| format!("Failed to update custom field value: {}", e))?;

        // Get created_at
        let created_row = sqlx::query(
            r#"
            SELECT created_at FROM custom_field_values WHERE id = ?
            "#,
        )
        .bind(&value_id)
        .fetch_one(&db.pool)
        .await
        .map_err(|e| format!("Failed to fetch value: {}", e))?;

        Ok(CustomFieldValue {
            id: value_id,
            field_id,
            entity_id,
            value,
            created_at: created_row.get("created_at"),
            updated_at: now,
        })
    } else {
        // Create new value
        let value_id = Uuid::new_v4().to_string();
        sqlx::query(
            r#"
            INSERT INTO custom_field_values (id, field_id, entity_id, value, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
            "#,
        )
        .bind(&value_id)
        .bind(&field_id)
        .bind(&entity_id)
        .bind(&value)
        .bind(&now)
        .bind(&now)
        .execute(&db.pool)
        .await
        .map_err(|e| format!("Failed to create custom field value: {}", e))?;

        Ok(CustomFieldValue {
            id: value_id,
            field_id,
            entity_id,
            value,
            created_at: now.clone(),
            updated_at: now,
        })
    }
}

#[tauri::command]
pub async fn get_custom_field_values(
    entity_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<CustomFieldValue>, String> {
    let db = state.db.lock().await;

    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT id, field_id, entity_id, value, created_at, updated_at
        FROM custom_field_values
        WHERE entity_id = ?
        "#,
    )
    .bind(&entity_id)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch custom field values: {}", e))?;

    let values = rows
        .iter()
        .map(|row| CustomFieldValue {
            id: row.get("id"),
            field_id: row.get("field_id"),
            entity_id: row.get("entity_id"),
            value: row.get("value"),
            created_at: row.get("created_at"),
            updated_at: row.get("updated_at"),
        })
        .collect();

    Ok(values)
}
