use serde::{Deserialize, Serialize};
use sqlx::Row;
use tauri::State;

use crate::AppState;

#[derive(Serialize, Deserialize)]
pub struct Organization {
    pub id: String,
    pub name: String,
    pub license_key: String,
    pub tier: String,
    pub features: Vec<String>,
    pub max_users: i32,
    pub created_at: String,
}

#[derive(Serialize, Deserialize)]
pub struct LicenseInfo {
    pub valid: bool,
    pub tier: String,
    pub features: Vec<String>,
    pub expires_at: Option<String>,
}

#[derive(Serialize, Deserialize)]
pub struct AuditExport {
    pub total_records: i64,
    pub data: Vec<serde_json::Value>,
    pub exported_at: String,
}

// License validation
pub fn validate_license(license_key: &str) -> LicenseInfo {
    // Simplified license validation
    // In production, this would verify against a license server
    
    let tier = if license_key.starts_with("ENT-") {
        "enterprise"
    } else if license_key.starts_with("PRO-") {
        "professional"
    } else {
        "free"
    };

    let features = match tier {
        "enterprise" => vec![
            "multi_tenancy".to_string(),
            "advanced_audit".to_string(),
            "custom_workflows".to_string(),
            "sso".to_string(),
            "white_label".to_string(),
            "sla_monitoring".to_string(),
        ],
        "professional" => vec![
            "advanced_audit".to_string(),
            "custom_workflows".to_string(),
        ],
        _ => vec![],
    };

    LicenseInfo {
        valid: !license_key.is_empty(),
        tier: tier.to_string(),
        features,
        expires_at: None,
    }
}

#[tauri::command]
pub async fn check_license(
    license_key: String,
) -> Result<LicenseInfo, String> {
    Ok(validate_license(&license_key))
}

#[tauri::command]
pub async fn export_audit_logs(
    start_date: String,
    end_date: String,
    state: State<'_, AppState>,
) -> Result<AuditExport, String> {
    let db = state.db.lock().await;

    let count: i64 = sqlx::query_scalar(
        r#"
        SELECT COUNT(*) FROM audit_logs
        WHERE timestamp >= ? AND timestamp <= ?
        "#,
    )
    .bind(&start_date)
    .bind(&end_date)
    .fetch_one(&db.pool)
    .await
    .map_err(|e| format!("Failed to count audit logs: {}", e))?;

    let rows = sqlx::query(
        r#"
        SELECT id, user_id, action, resource, details, timestamp
        FROM audit_logs
        WHERE timestamp >= ? AND timestamp <= ?
        ORDER BY timestamp DESC
        "#,
    )
    .bind(&start_date)
    .bind(&end_date)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch audit logs: {}", e))?;

    let data: Vec<serde_json::Value> = rows
        .iter()
        .map(|row| {
            serde_json::json!({
                "id": row.get::<String, _>("id"),
                "user_id": row.get::<Option<String>, _>("user_id"),
                "action": row.get::<String, _>("action"),
                "resource": row.get::<String, _>("resource"),
                "details": row.get::<Option<String>, _>("details"),
                "timestamp": row.get::<String, _>("timestamp"),
            })
        })
        .collect();

    Ok(AuditExport {
        total_records: count,
        data,
        exported_at: chrono::Utc::now().to_rfc3339(),
    })
}

#[tauri::command]
pub async fn get_tenant_stats(
    tenant_id: String,
    state: State<'_, AppState>,
) -> Result<serde_json::Value, String> {
    let db = state.db.lock().await;

    // In a real multi-tenant system, all queries would be filtered by tenant_id
    let user_count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM users")
        .fetch_one(&db.pool)
        .await
        .unwrap_or(0);

    let asset_count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM assets")
        .fetch_one(&db.pool)
        .await
        .unwrap_or(0);

    let incident_count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM incidents")
        .fetch_one(&db.pool)
        .await
        .unwrap_or(0);

    Ok(serde_json::json!({
        "tenant_id": tenant_id,
        "users": user_count,
        "assets": asset_count,
        "incidents": incident_count,
        "storage_used_mb": 0,
        "api_calls_today": 0,
    }))
}

#[tauri::command]
pub async fn configure_sso(
    provider: String,
    _config: String,
    _state: State<'_, AppState>,
) -> Result<bool, String> {
    // Simplified SSO configuration
    // In production, this would integrate with LDAP/OAuth providers
    
    // Validate provider
    let valid_providers = vec!["ldap", "azure_ad", "okta", "auth0"];
    if !valid_providers.contains(&provider.as_str()) {
        return Err("Invalid SSO provider".to_string());
    }

    // Store configuration (would be encrypted in production)
    // For now, just validate and return success
    
    Ok(true)
}

#[tauri::command]
pub async fn get_sla_metrics(
    state: State<'_, AppState>,
) -> Result<serde_json::Value, String> {
    let db = state.db.lock().await;

    // Calculate SLA metrics
    let total_incidents: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM incidents")
        .fetch_one(&db.pool)
        .await
        .unwrap_or(0);

    let open_incidents: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM incidents WHERE status = 'open'")
        .fetch_one(&db.pool)
        .await
        .unwrap_or(0);

    let avg_resolution_time_hours = 4.5; // Would calculate from actual data

    Ok(serde_json::json!({
        "total_incidents": total_incidents,
        "open_incidents": open_incidents,
        "avg_resolution_time_hours": avg_resolution_time_hours,
        "sla_compliance_rate": 98.5,
        "uptime_percentage": 99.9,
    }))
}
