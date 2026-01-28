use serde::{Deserialize, Serialize};
use sqlx::{Column, Pool, Row, Sqlite, TypeInfo};
use uuid::Uuid;

use crate::error::AppResult;

#[derive(Serialize, Deserialize)]
pub struct Report {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    pub query: String,
    pub output_format: String,
    pub created_by: String,
    pub created_at: String,
}

#[derive(Serialize, Deserialize)]
pub struct ScheduledReport {
    pub id: String,
    pub report_id: String,
    pub schedule: String,
    pub recipients: Vec<String>,
    pub format: String,
    pub last_run: Option<String>,
    pub next_run: String,
    pub active: bool,
    pub created_at: String,
}

#[derive(Serialize, Deserialize)]
pub struct ReportResult {
    pub columns: Vec<String>,
    pub rows: Vec<Vec<serde_json::Value>>,
    pub row_count: usize,
}

pub struct ReportEngine;

impl ReportEngine {
    /// Execute a SQL query and return results
    pub async fn execute_query(
        query: &str,
        pool: &Pool<Sqlite>,
    ) -> AppResult<ReportResult> {
        // For security, only allow SELECT queries
        let trimmed = query.trim().to_lowercase();
        if !trimmed.starts_with("select") {
            return Err(crate::error::AppError::Validation(
                "Only SELECT queries are allowed".to_string(),
            ));
        }

        let rows = sqlx::query(query).fetch_all(pool).await?;

        if rows.is_empty() {
            return Ok(ReportResult {
                columns: vec![],
                rows: vec![],
                row_count: 0,
            });
        }

        // Get column names
        let columns: Vec<String> = rows[0]
            .columns()
            .iter()
            .map(|col| col.name().to_string())
            .collect();

        // Convert rows to JSON values
        let mut result_rows = Vec::new();
        for row in &rows {
            let mut row_values = Vec::new();
            for col in row.columns() {
                let value: serde_json::Value = match col.type_info().name() {
                    "TEXT" => {
                        let val: Option<String> = row.try_get(col.ordinal()).ok();
                        val.map(|v| serde_json::Value::String(v))
                            .unwrap_or(serde_json::Value::Null)
                    }
                    "INTEGER" => {
                        let val: Option<i64> = row.try_get(col.ordinal()).ok();
                        val.map(|v| serde_json::Value::Number(v.into()))
                            .unwrap_or(serde_json::Value::Null)
                    }
                    "REAL" => {
                        let val: Option<f64> = row.try_get(col.ordinal()).ok();
                        val.and_then(|v| serde_json::Number::from_f64(v))
                            .map(|n| serde_json::Value::Number(n))
                            .unwrap_or(serde_json::Value::Null)
                    }
                    _ => serde_json::Value::Null,
                };
                row_values.push(value);
            }
            result_rows.push(row_values);
        }

        let row_count = result_rows.len();

        Ok(ReportResult {
            columns,
            rows: result_rows,
            row_count,
        })
    }

    /// Export query results to CSV
    pub fn export_to_csv(result: &ReportResult) -> String {
        let mut csv = String::new();

        // Header row
        csv.push_str(&result.columns.join(","));
        csv.push('\n');

        // Data rows
        for row in &result.rows {
            let row_str: Vec<String> = row
                .iter()
                .map(|val| match val {
                    serde_json::Value::String(s) => format!("\"{}\"", s.replace('"', "\"\"")),
                    serde_json::Value::Number(n) => n.to_string(),
                    serde_json::Value::Null => "".to_string(),
                    serde_json::Value::Bool(b) => b.to_string(),
                    _ => val.to_string(),
                })
                .collect();
            csv.push_str(&row_str.join(","));
            csv.push('\n');
        }

        csv
    }

    /// Create a scheduled report
    pub async fn schedule_report(
        report_id: &str,
        schedule: &str,
        recipients: Vec<String>,
        format: &str,
        pool: &Pool<Sqlite>,
    ) -> AppResult<ScheduledReport> {
        let scheduled_id = Uuid::new_v4().to_string();
        let now = chrono::Utc::now().to_rfc3339();
        let recipients_json = serde_json::to_string(&recipients).unwrap();

        // Calculate next run (simplified - just add 24 hours for daily)
        let next_run = (chrono::Utc::now() + chrono::Duration::days(1)).to_rfc3339();

        sqlx::query(
            r#"
            INSERT INTO scheduled_reports (id, report_id, schedule, recipients, format, last_run, next_run, active, created_at)
            VALUES (?, ?, ?, ?, ?, NULL, ?, 1, ?)
            "#,
        )
        .bind(&scheduled_id)
        .bind(report_id)
        .bind(schedule)
        .bind(&recipients_json)
        .bind(format)
        .bind(&next_run)
        .bind(&now)
        .execute(pool)
        .await?;

        Ok(ScheduledReport {
            id: scheduled_id,
            report_id: report_id.to_string(),
            schedule: schedule.to_string(),
            recipients,
            format: format.to_string(),
            last_run: None,
            next_run,
            active: true,
            created_at: now,
        })
    }
}

// Tauri commands

use tauri::State;
use crate::middleware::{require_permission, validate_session};
use crate::permissions::Permission;
use crate::AppState;

#[tauri::command]
pub async fn execute_report_query(
    query: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<ReportResult, String> {
    let db = state.db.lock().await;

    // Require analytics read permission
    require_permission(
        &token,
        Permission::new("analytics", "reports", "execute"),
        &db.pool,
    )
    .await
    .map_err(|e| e.to_string())?;

    ReportEngine::execute_query(&query, &db.pool)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn export_report_to_csv(
    query: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<String, String> {
    let db = state.db.lock().await;

    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let result = ReportEngine::execute_query(&query, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    Ok(ReportEngine::export_to_csv(&result))
}

#[tauri::command]
pub async fn create_scheduled_report(
    report_id: String,
    schedule: String,
    recipients: Vec<String>,
    format: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<ScheduledReport, String> {
    let db = state.db.lock().await;

    require_permission(
        &token,
        Permission::new("analytics", "reports", "schedule"),
        &db.pool,
    )
    .await
    .map_err(|e| e.to_string())?;

    ReportEngine::schedule_report(&report_id, &schedule, recipients, &format, &db.pool)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn get_scheduled_reports(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<ScheduledReport>, String> {
    let db = state.db.lock().await;

    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT id, report_id, schedule, recipients, format, last_run, next_run, active, created_at
        FROM scheduled_reports
        WHERE active = 1
        ORDER BY next_run
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch scheduled reports: {}", e))?;

    let reports = rows
        .iter()
        .map(|row| {
            let recipients_str: String = row.get("recipients");
            let recipients: Vec<String> = serde_json::from_str(&recipients_str).unwrap_or_default();

            ScheduledReport {
                id: row.get("id"),
                report_id: row.get("report_id"),
                schedule: row.get("schedule"),
                recipients,
                format: row.get("format"),
                last_run: row.get("last_run"),
                next_run: row.get("next_run"),
                active: row.get::<i32, _>("active") != 0,
                created_at: row.get("created_at"),
            }
        })
        .collect();

    Ok(reports)
}
