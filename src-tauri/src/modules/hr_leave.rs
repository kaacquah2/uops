// Enterprise Leave Management System
// Comprehensive leave management with configurable types, rolling balances, multi-stage approvals

use serde::{Deserialize, Serialize};
use sqlx::{Pool, Row, Sqlite};
use tauri::State;
use uuid::Uuid;
use chrono::{Utc, Datelike, Duration};

use crate::middleware::validate_session;
use crate::AppState;
use crate::audit;
use crate::notifications::NotificationService;

// ============================================
// DATA STRUCTURES
// ============================================

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct LeaveType {
    pub id: String,
    pub name: String,
    pub code: String,
    pub is_paid: bool,
    pub requires_documents: bool,
    pub max_days_per_year: Option<f64>,
    pub carryover_max_days: f64,
    pub approval_flow_json: String,
    pub description: Option<String>,
    pub color: String,
    pub icon: String,
    pub active: bool,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct LeaveBalance {
    pub id: String,
    pub employee_id: String,
    pub leave_type_id: String,
    pub leave_type_name: Option<String>,
    pub leave_type_color: Option<String>,
    pub period_start_date: String,
    pub period_end_date: String,
    pub total_entitled_days: f64,
    pub used_days: f64,
    pub carried_over_days: f64,
    pub pending_days: f64,
    pub available_days: f64,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct LeaveRequestFull {
    pub id: String,
    pub employee_id: String,
    pub employee_name: Option<String>,
    pub leave_type_id: String,
    pub leave_type_name: Option<String>,
    pub leave_type_color: Option<String>,
    pub leave_type: String, // Legacy field
    pub start_date: String,
    pub end_date: String,
    pub days_count: f64,
    pub reason: Option<String>,
    pub is_paid: bool,
    pub status: String,
    pub current_approval_stage: String,
    pub document_required: bool,
    pub documents_uploaded: bool,
    pub approved_by_manager: Option<String>,
    pub manager_approved_at: Option<String>,
    pub approved_by_hr: Option<String>,
    pub hr_approved_at: Option<String>,
    pub approved_by_finance: Option<String>,
    pub finance_approved_at: Option<String>,
    pub approved_by_operations: Option<String>,
    pub operations_approved_at: Option<String>,
    pub rejected_by: Option<String>,
    pub rejection_reason: Option<String>,
    pub scheduled_at: Option<String>,
    pub activated_at: Option<String>,
    pub completed_at: Option<String>,
    pub payroll_processed: bool,
    pub balance_deducted: bool,
    pub created_at: String,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct LeaveDocument {
    pub id: String,
    pub leave_request_id: String,
    pub document_type: String,
    pub file_path: String,
    pub file_name: String,
    pub file_size: Option<i64>,
    pub mime_type: Option<String>,
    pub uploaded_at: String,
    pub uploaded_by: String,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct ApprovalHistoryEntry {
    pub id: String,
    pub leave_request_id: String,
    pub stage: String,
    pub approver_id: String,
    pub approver_name: Option<String>,
    pub approver_role: String,
    pub action: String,
    pub comments: Option<String>,
    pub previous_status: String,
    pub new_status: String,
    pub approved_at: String,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct PayrollAdjustment {
    pub id: String,
    pub leave_request_id: String,
    pub employee_id: String,
    pub employee_name: Option<String>,
    pub adjustment_type: String,
    pub days_unpaid: f64,
    pub amount_deducted: f64,
    pub currency: String,
    pub pay_period: String,
    pub processed: bool,
    pub processed_at: Option<String>,
    pub processed_by: Option<String>,
    pub notes: Option<String>,
    pub created_at: String,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct LeaveCalendarEntry {
    pub date: String,
    pub employee_id: String,
    pub employee_name: String,
    pub leave_type_name: String,
    pub leave_type_color: String,
    pub leave_request_id: String,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct LeaveOverlapCheck {
    pub has_overlap: bool,
    pub overlapping_requests: Vec<LeaveRequestFull>,
    pub message: Option<String>,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct LeaveSummaryReport {
    pub department: String,
    pub leave_type: String,
    pub total_requests: i32,
    pub total_days: f64,
    pub approved_requests: i32,
    pub pending_requests: i32,
    pub rejected_requests: i32,
}

// ============================================
// LEAVE TYPES MANAGEMENT
// ============================================

#[tauri::command]
pub async fn create_leave_type(
    name: String,
    code: String,
    is_paid: bool,
    requires_documents: bool,
    max_days_per_year: Option<f64>,
    carryover_max_days: f64,
    approval_flow_json: String,
    description: Option<String>,
    color: String,
    icon: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<LeaveType, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let id = format!("lt_{}", Uuid::new_v4());
    let now = Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO leave_types (
            id, name, code, is_paid, requires_documents, max_days_per_year,
            carryover_max_days, approval_flow_json, description, color, icon,
            active, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&name)
    .bind(&code)
    .bind(is_paid)
    .bind(requires_documents)
    .bind(max_days_per_year)
    .bind(carryover_max_days)
    .bind(&approval_flow_json)
    .bind(&description)
    .bind(&color)
    .bind(&icon)
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    // Audit log
    audit::log_audit_event(
        Some(&user.id),
        "create_leave_type",
        "leave_type",
        &id,
        None,
        Some(&serde_json::json!({ "name": name, "code": code })),
        Some(&format!("Created leave type: {}", name)),
        "INFO",
        Some("hr"),
        None,
        None,
        &db.pool,
    )
    .await
    .ok();

    Ok(LeaveType {
        id,
        name,
        code,
        is_paid,
        requires_documents,
        max_days_per_year,
        carryover_max_days,
        approval_flow_json,
        description,
        color,
        icon,
        active: true,
        created_at: now.clone(),
        updated_at: now,
    })
}

#[tauri::command]
pub async fn get_leave_types(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<LeaveType>, String> {
    let db = state.db.lock().await;
    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT id, name, code, is_paid, requires_documents, max_days_per_year,
               carryover_max_days, approval_flow_json, description, color, icon,
               active, created_at, updated_at
        FROM leave_types
        WHERE active = 1
        ORDER BY name
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    let leave_types = rows
        .iter()
        .map(|row| LeaveType {
            id: row.get("id"),
            name: row.get("name"),
            code: row.get("code"),
            is_paid: row.try_get::<i32, _>("is_paid").unwrap_or(0) == 1,
            requires_documents: row.try_get::<i32, _>("requires_documents").unwrap_or(0) == 1,
            max_days_per_year: row.try_get("max_days_per_year").ok(),
            carryover_max_days: row.try_get("carryover_max_days").unwrap_or(0.0),
            approval_flow_json: row.get("approval_flow_json"),
            description: row.try_get("description").ok(),
            color: row.get("color"),
            icon: row.get("icon"),
            active: row.try_get::<i32, _>("active").unwrap_or(1) == 1,
            created_at: row.get("created_at"),
            updated_at: row.get("updated_at"),
        })
        .collect();

    Ok(leave_types)
}

#[tauri::command]
pub async fn update_leave_type(
    leave_type_id: String,
    name: String,
    is_paid: bool,
    requires_documents: bool,
    max_days_per_year: Option<f64>,
    carryover_max_days: f64,
    approval_flow_json: String,
    description: Option<String>,
    color: String,
    icon: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE leave_types
        SET name = ?, is_paid = ?, requires_documents = ?, max_days_per_year = ?,
            carryover_max_days = ?, approval_flow_json = ?, description = ?,
            color = ?, icon = ?, updated_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&name)
    .bind(is_paid)
    .bind(requires_documents)
    .bind(max_days_per_year)
    .bind(carryover_max_days)
    .bind(&approval_flow_json)
    .bind(&description)
    .bind(&color)
    .bind(&icon)
    .bind(&now)
    .bind(&leave_type_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    // Audit log
    audit::log_audit_event(
        Some(&user.id),
        "update_leave_type",
        "leave_type",
        &leave_type_id,
        None,
        Some(&serde_json::json!({ "name": name })),
        Some(&format!("Updated leave type: {}", name)),
        "INFO",
        Some("hr"),
        None,
        None,
        &db.pool,
    )
    .await
    .ok();

    Ok(())
}

#[tauri::command]
pub async fn deactivate_leave_type(
    leave_type_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE leave_types
        SET active = 0, updated_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&now)
    .bind(&leave_type_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    // Audit log
    audit::log_audit_event(
        Some(&user.id),
        "deactivate_leave_type",
        "leave_type",
        &leave_type_id,
        None,
        None,
        Some("Deactivated leave type"),
        "WARNING",
        Some("hr"),
        None,
        None,
        &db.pool,
    )
    .await
    .ok();

    Ok(())
}

// ============================================
// LEAVE BALANCE MANAGEMENT
// ============================================

#[tauri::command]
pub async fn get_my_leave_balances(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<LeaveBalance>, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    get_employee_leave_balances_internal(&user.id, &db.pool).await
}

#[tauri::command]
pub async fn get_employee_leave_balances(
    employee_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<LeaveBalance>, String> {
    let db = state.db.lock().await;
    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    get_employee_leave_balances_internal(&employee_id, &db.pool).await
}

async fn get_employee_leave_balances_internal(
    employee_id: &str,
    pool: &Pool<Sqlite>,
) -> Result<Vec<LeaveBalance>, String> {
    let rows = sqlx::query(
        r#"
        SELECT lb.*, lt.name as leave_type_name, lt.color as leave_type_color
        FROM leave_balances lb
        JOIN leave_types lt ON lb.leave_type_id = lt.id
        WHERE lb.employee_id = ?
          AND DATE(lb.period_end_date) >= DATE('now')
        ORDER BY lt.name
        "#,
    )
    .bind(employee_id)
    .fetch_all(pool)
    .await
    .map_err(|e| e.to_string())?;

    let balances = rows
        .iter()
        .map(|row| LeaveBalance {
            id: row.get("id"),
            employee_id: row.get("employee_id"),
            leave_type_id: row.get("leave_type_id"),
            leave_type_name: row.try_get("leave_type_name").ok(),
            leave_type_color: row.try_get("leave_type_color").ok(),
            period_start_date: row.get("period_start_date"),
            period_end_date: row.get("period_end_date"),
            total_entitled_days: row.get("total_entitled_days"),
            used_days: row.get("used_days"),
            carried_over_days: row.get("carried_over_days"),
            pending_days: row.get("pending_days"),
            available_days: row.get("available_days"),
            created_at: row.get("created_at"),
            updated_at: row.get("updated_at"),
        })
        .collect();

    Ok(balances)
}

#[tauri::command]
pub async fn calculate_leave_entitlement(
    _employee_id: String,
    leave_type_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<f64, String> {
    let db = state.db.lock().await;
    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Get leave type max days
    let row = sqlx::query(
        "SELECT max_days_per_year FROM leave_types WHERE id = ?",
    )
    .bind(&leave_type_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| e.to_string())?
    .ok_or("Leave type not found")?;

    let max_days: Option<f64> = row.try_get("max_days_per_year").ok();

    Ok(max_days.unwrap_or(0.0))
}

#[tauri::command]
pub async fn adjust_leave_balance(
    employee_id: String,
    leave_type_id: String,
    adjustment_days: f64,
    reason: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // SOD check: cannot adjust own balance
    if user.id == employee_id {
        return Err("Cannot adjust your own leave balance".to_string());
    }

    let now = Utc::now().to_rfc3339();

    // Get current balance
    let balance_row = sqlx::query(
        r#"
        SELECT available_days FROM leave_balances
        WHERE employee_id = ? AND leave_type_id = ?
          AND DATE(period_end_date) >= DATE('now')
        ORDER BY period_start_date DESC
        LIMIT 1
        "#,
    )
    .bind(&employee_id)
    .bind(&leave_type_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| e.to_string())?
    .ok_or("Leave balance not found")?;

    let current_available: f64 = balance_row.get("available_days");
    let new_available = current_available + adjustment_days;

    // Update balance
    sqlx::query(
        r#"
        UPDATE leave_balances
        SET available_days = ?, updated_at = ?
        WHERE employee_id = ? AND leave_type_id = ?
          AND DATE(period_end_date) >= DATE('now')
        "#,
    )
    .bind(new_available)
    .bind(&now)
    .bind(&employee_id)
    .bind(&leave_type_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    // Audit log
    audit::log_audit_event(
        Some(&user.id),
        "adjust_leave_balance",
        "leave_balance",
        &employee_id,
        Some(&serde_json::json!({ "available_days": current_available })),
        Some(&serde_json::json!({ "available_days": new_available, "adjustment": adjustment_days })),
        Some(&reason),
        "WARNING",
        Some("hr"),
        None,
        None,
        &db.pool,
    )
    .await
    .ok();

    Ok(())
}

// ============================================
// LEAVE REQUEST LIFECYCLE
// ============================================

#[tauri::command]
pub async fn create_leave_request_v2(
    leave_type_id: String,
    start_date: String,
    end_date: String,
    reason: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<LeaveRequestFull, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Get leave type details
    let leave_type_row = sqlx::query(
        "SELECT name, is_paid, requires_documents, approval_flow_json FROM leave_types WHERE id = ? AND active = 1",
    )
    .bind(&leave_type_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| e.to_string())?
    .ok_or("Leave type not found or inactive")?;

    let leave_type_name: String = leave_type_row.get("name");
    let is_paid: bool = leave_type_row.try_get::<i32, _>("is_paid").unwrap_or(0) == 1;
    let requires_documents: bool = leave_type_row.try_get::<i32, _>("requires_documents").unwrap_or(0) == 1;
    let approval_flow: String = leave_type_row.get("approval_flow_json");

    // Calculate business days
    let days_count = calculate_business_days(&start_date, &end_date)?;

    // Check balance
    let has_sufficient_balance = check_leave_balance(&user.id, &leave_type_id, days_count, &db.pool).await?;
    if !has_sufficient_balance {
        return Err("Insufficient leave balance".to_string());
    }

    // Check overlap
    let overlap = check_leave_overlap_internal(&user.id, &start_date, &end_date, None, &db.pool).await?;
    if overlap.has_overlap {
        return Err(format!("Leave request overlaps with existing leave: {}", overlap.message.unwrap_or_default()));
    }

    let id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();
    
    // Determine first approval stage from flow
    let first_stage = extract_first_approval_stage(&approval_flow);

    sqlx::query(
        r#"
        INSERT INTO leave_requests (
            id, employee_id, leave_type_id, leave_type, start_date, end_date,
            days_count, reason, is_paid, status, current_approval_stage,
            document_required, documents_uploaded, overlap_checked,
            balance_deducted, payroll_processed, staffing_notified, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, 0, 1, 0, 0, 0, ?)
        "#,
    )
    .bind(&id)
    .bind(&user.id)
    .bind(&leave_type_id)
    .bind(&leave_type_name)
    .bind(&start_date)
    .bind(&end_date)
    .bind(days_count)
    .bind(&reason)
    .bind(is_paid)
    .bind(&first_stage)
    .bind(requires_documents)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    // Update pending days in balance
    update_pending_balance(&user.id, &leave_type_id, days_count, &db.pool).await?;

    // Audit log
    audit::log_audit_event(
        Some(&user.id),
        "create_leave_request",
        "leave_request",
        &id,
        None,
        Some(&serde_json::json!({
            "leave_type": leave_type_name,
            "start_date": start_date,
            "end_date": end_date,
            "days": days_count
        })),
        reason.as_deref(),
        "INFO",
        Some("hr"),
        None,
        None,
        &db.pool,
    )
    .await
    .ok();

    // Notify manager (first approver)
    notify_next_approver(&id, &first_stage, &db.pool).await?;

    Ok(LeaveRequestFull {
        id: id.clone(),
        employee_id: user.id.clone(),
        employee_name: Some(user.email.clone()), // Use email as name, or fetch from users table
        leave_type_id,
        leave_type_name: Some(leave_type_name.clone()),
        leave_type_color: None,
        leave_type: leave_type_name,
        start_date,
        end_date,
        days_count,
        reason,
        is_paid,
        status: "pending".to_string(),
        current_approval_stage: first_stage,
        document_required: requires_documents,
        documents_uploaded: false,
        approved_by_manager: None,
        manager_approved_at: None,
        approved_by_hr: None,
        hr_approved_at: None,
        approved_by_finance: None,
        finance_approved_at: None,
        approved_by_operations: None,
        operations_approved_at: None,
        rejected_by: None,
        rejection_reason: None,
        scheduled_at: None,
        activated_at: None,
        completed_at: None,
        payroll_processed: false,
        balance_deducted: false,
        created_at: now,
    })
}

#[tauri::command]
pub async fn get_leave_requests_v2(
    status_filter: Option<String>,
    leave_type_filter: Option<String>,
    start_date_filter: Option<String>,
    end_date_filter: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<LeaveRequestFull>, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let mut query = r#"
        SELECT lr.*, u.full_name as employee_name, lt.name as leave_type_name, lt.color as leave_type_color
        FROM leave_requests lr
        LEFT JOIN users u ON lr.employee_id = u.id
        LEFT JOIN leave_types lt ON lr.leave_type_id = lt.id
        WHERE 1=1
    "#.to_string();

    // Check if user has hr:leave:read to see all, otherwise only their own
    let has_hr_permission = check_permission(&user.id, "hr:leave:read", &db.pool).await.unwrap_or(false);
    
    if !has_hr_permission {
        query.push_str(&format!(" AND lr.employee_id = '{}'", user.id));
    }

    if let Some(status) = &status_filter {
        query.push_str(&format!(" AND lr.status = '{}'", status));
    }

    if let Some(leave_type_id) = &leave_type_filter {
        query.push_str(&format!(" AND lr.leave_type_id = '{}'", leave_type_id));
    }

    if let Some(start_date) = &start_date_filter {
        query.push_str(&format!(" AND DATE(lr.start_date) >= DATE('{}')", start_date));
    }

    if let Some(end_date) = &end_date_filter {
        query.push_str(&format!(" AND DATE(lr.end_date) <= DATE('{}')", end_date));
    }

    query.push_str(" ORDER BY lr.created_at DESC");

    let rows = sqlx::query(&query)
        .fetch_all(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let requests = rows
        .iter()
        .map(|row| LeaveRequestFull {
            id: row.get("id"),
            employee_id: row.get("employee_id"),
            employee_name: row.try_get("employee_name").ok(),
            leave_type_id: row.try_get("leave_type_id").unwrap_or_default(),
            leave_type_name: row.try_get("leave_type_name").ok(),
            leave_type_color: row.try_get("leave_type_color").ok(),
            leave_type: row.get("leave_type"),
            start_date: row.get("start_date"),
            end_date: row.get("end_date"),
            days_count: row.get("days_count"),
            reason: row.try_get("reason").ok(),
            is_paid: row.try_get::<i32, _>("is_paid").unwrap_or(1) == 1,
            status: row.get("status"),
            current_approval_stage: row.try_get("current_approval_stage").unwrap_or("MANAGER".to_string()),
            document_required: row.try_get::<i32, _>("document_required").unwrap_or(0) == 1,
            documents_uploaded: row.try_get::<i32, _>("documents_uploaded").unwrap_or(0) == 1,
            approved_by_manager: row.try_get("approved_by_manager").ok(),
            manager_approved_at: row.try_get("manager_approved_at").ok(),
            approved_by_hr: row.try_get("approved_by_hr").ok(),
            hr_approved_at: row.try_get("hr_approved_at").ok(),
            approved_by_finance: row.try_get("approved_by_finance").ok(),
            finance_approved_at: row.try_get("finance_approved_at").ok(),
            approved_by_operations: row.try_get("approved_by_operations").ok(),
            operations_approved_at: row.try_get("operations_approved_at").ok(),
            rejected_by: row.try_get("rejected_by").ok(),
            rejection_reason: row.try_get("rejection_reason").ok(),
            scheduled_at: row.try_get("scheduled_at").ok(),
            activated_at: row.try_get("activated_at").ok(),
            completed_at: row.try_get("completed_at").ok(),
            payroll_processed: row.try_get::<i32, _>("payroll_processed").unwrap_or(0) == 1,
            balance_deducted: row.try_get::<i32, _>("balance_deducted").unwrap_or(0) == 1,
            created_at: row.get("created_at"),
        })
        .collect();

    Ok(requests)
}

#[tauri::command]
pub async fn get_leave_request_details(
    leave_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<LeaveRequestFull, String> {
    let db = state.db.lock().await;
    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let row = sqlx::query(
        r#"
        SELECT lr.*, u.full_name as employee_name, lt.name as leave_type_name, lt.color as leave_type_color
        FROM leave_requests lr
        LEFT JOIN users u ON lr.employee_id = u.id
        LEFT JOIN leave_types lt ON lr.leave_type_id = lt.id
        WHERE lr.id = ?
        "#,
    )
    .bind(&leave_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| e.to_string())?
    .ok_or("Leave request not found")?;

    Ok(LeaveRequestFull {
        id: row.get("id"),
        employee_id: row.get("employee_id"),
        employee_name: row.try_get("employee_name").ok(),
        leave_type_id: row.try_get("leave_type_id").unwrap_or_default(),
        leave_type_name: row.try_get("leave_type_name").ok(),
        leave_type_color: row.try_get("leave_type_color").ok(),
        leave_type: row.get("leave_type"),
        start_date: row.get("start_date"),
        end_date: row.get("end_date"),
        days_count: row.get("days_count"),
        reason: row.try_get("reason").ok(),
        is_paid: row.try_get::<i32, _>("is_paid").unwrap_or(1) == 1,
        status: row.get("status"),
        current_approval_stage: row.try_get("current_approval_stage").unwrap_or("MANAGER".to_string()),
        document_required: row.try_get::<i32, _>("document_required").unwrap_or(0) == 1,
        documents_uploaded: row.try_get::<i32, _>("documents_uploaded").unwrap_or(0) == 1,
        approved_by_manager: row.try_get("approved_by_manager").ok(),
        manager_approved_at: row.try_get("manager_approved_at").ok(),
        approved_by_hr: row.try_get("approved_by_hr").ok(),
        hr_approved_at: row.try_get("hr_approved_at").ok(),
        approved_by_finance: row.try_get("approved_by_finance").ok(),
        finance_approved_at: row.try_get("finance_approved_at").ok(),
        approved_by_operations: row.try_get("approved_by_operations").ok(),
        operations_approved_at: row.try_get("operations_approved_at").ok(),
        rejected_by: row.try_get("rejected_by").ok(),
        rejection_reason: row.try_get("rejection_reason").ok(),
        scheduled_at: row.try_get("scheduled_at").ok(),
        activated_at: row.try_get("activated_at").ok(),
        completed_at: row.try_get("completed_at").ok(),
        payroll_processed: row.try_get::<i32, _>("payroll_processed").unwrap_or(0) == 1,
        balance_deducted: row.try_get::<i32, _>("balance_deducted").unwrap_or(0) == 1,
        created_at: row.get("created_at"),
    })
}

#[tauri::command]
pub async fn withdraw_leave_request(
    leave_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Get leave request
    let row = sqlx::query(
        "SELECT employee_id, leave_type_id, days_count, status FROM leave_requests WHERE id = ?",
    )
    .bind(&leave_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| e.to_string())?
    .ok_or("Leave request not found")?;

    let employee_id: String = row.get("employee_id");
    let leave_type_id: String = row.get("leave_type_id");
    let days_count: f64 = row.get("days_count");
    let status: String = row.get("status");

    // Can only withdraw own requests
    if employee_id != user.id {
        return Err("Can only withdraw your own leave requests".to_string());
    }

    // Can only withdraw pending or approved (not yet active) requests
    if status == "active" || status == "completed" {
        return Err("Cannot withdraw leave that has already started or completed".to_string());
    }

    let now = Utc::now().to_rfc3339();

    // Update status to withdrawn
    sqlx::query(
        "UPDATE leave_requests SET status = 'withdrawn', updated_at = ? WHERE id = ?",
    )
    .bind(&now)
    .bind(&leave_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    // Release pending days
    release_pending_balance(&employee_id, &leave_type_id, days_count, &db.pool).await?;

    // Audit log
    audit::log_audit_event(
        Some(&user.id),
        "withdraw_leave_request",
        "leave_request",
        &leave_id,
        Some(&serde_json::json!({ "status": status })),
        Some(&serde_json::json!({ "status": "withdrawn" })),
        Some("Leave request withdrawn by employee"),
        "INFO",
        Some("hr"),
        None,
        None,
        &db.pool,
    )
    .await
    .ok();

    Ok(())
}

// ============================================
// APPROVAL WORKFLOW
// ============================================

#[tauri::command]
pub async fn approve_by_operations(
    leave_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // SOD CHECK: Prevent self-approval
    let context = serde_json::json!({
        "reference_id": leave_id.clone(),
        "reference_type": "leave_request"
    });
    
    if let Some(violation) = crate::sod::check_sod_violation(
        &user.id,
        "approve_leave_by_operations",
        &context,
        &db.pool
    ).await.map_err(|e| e.to_string())? {
        return Err(format!("Segregation of Duties Violation: {}", violation.description));
    }

    let now = Utc::now().to_rfc3339();

    // Update to scheduled status (operations is final approval)
    sqlx::query(
        r#"
        UPDATE leave_requests 
        SET status = 'scheduled', approved_by_operations = ?, operations_approved_at = ?,
            current_approval_stage = 'COMPLETED', scheduled_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&user.id)
    .bind(&now)
    .bind(&now)
    .bind(&leave_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    // Log approval history
    log_approval_history(
        &leave_id,
        "OPERATIONS",
        &user.id,
        "Operations",
        "APPROVED",
        None,
        "finance_approved",
        "scheduled",
        &db.pool,
    )
    .await?;

    // Notify employee
    let leave_req = sqlx::query(
        "SELECT employee_id, start_date, end_date, days_count, leave_type FROM leave_requests WHERE id = ?",
    )
    .bind(&leave_id)
    .fetch_one(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    let employee_id: String = leave_req.get("employee_id");
    let start_date: String = leave_req.get("start_date");
    let end_date: String = leave_req.get("end_date");
    let days: f64 = leave_req.get("days_count");
    let leave_type: String = leave_req.get("leave_type");

    NotificationService::create_notification(
        &employee_id,
        "leave_approved",
        "Leave Request Approved",
        &format!(
            "Your {} leave from {} to {} ({} days) has been fully approved and scheduled!",
            leave_type, start_date, end_date, days
        ),
        Some(format!("/hr/leave")),
        &db.pool,
    )
    .await
    .ok();

    // Audit log
    audit::log_audit_event(
        Some(&user.id),
        "approve_leave_by_operations",
        "leave_request",
        &leave_id,
        None,
        None,
        Some("Operations approved leave - final approval"),
        "INFO",
        Some("operations"),
        None,
        None,
        &db.pool,
    )
    .await
    .ok();

    Ok(())
}

#[tauri::command]
pub async fn get_pending_approvals_by_stage(
    stage: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<LeaveRequestFull>, String> {
    let db = state.db.lock().await;
    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT lr.*, u.full_name as employee_name, lt.name as leave_type_name, lt.color as leave_type_color
        FROM leave_requests lr
        LEFT JOIN users u ON lr.employee_id = u.id
        LEFT JOIN leave_types lt ON lr.leave_type_id = lt.id
        WHERE lr.current_approval_stage = ?
          AND lr.status NOT IN ('approved', 'rejected', 'withdrawn', 'scheduled', 'active', 'completed')
        ORDER BY lr.created_at ASC
        "#,
    )
    .bind(&stage)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    let requests = rows
        .iter()
        .map(|row| LeaveRequestFull {
            id: row.get("id"),
            employee_id: row.get("employee_id"),
            employee_name: row.try_get("employee_name").ok(),
            leave_type_id: row.try_get("leave_type_id").unwrap_or_default(),
            leave_type_name: row.try_get("leave_type_name").ok(),
            leave_type_color: row.try_get("leave_type_color").ok(),
            leave_type: row.get("leave_type"),
            start_date: row.get("start_date"),
            end_date: row.get("end_date"),
            days_count: row.get("days_count"),
            reason: row.try_get("reason").ok(),
            is_paid: row.try_get::<i32, _>("is_paid").unwrap_or(1) == 1,
            status: row.get("status"),
            current_approval_stage: row.try_get("current_approval_stage").unwrap_or("MANAGER".to_string()),
            document_required: row.try_get::<i32, _>("document_required").unwrap_or(0) == 1,
            documents_uploaded: row.try_get::<i32, _>("documents_uploaded").unwrap_or(0) == 1,
            approved_by_manager: row.try_get("approved_by_manager").ok(),
            manager_approved_at: row.try_get("manager_approved_at").ok(),
            approved_by_hr: row.try_get("approved_by_hr").ok(),
            hr_approved_at: row.try_get("hr_approved_at").ok(),
            approved_by_finance: row.try_get("approved_by_finance").ok(),
            finance_approved_at: row.try_get("finance_approved_at").ok(),
            approved_by_operations: row.try_get("approved_by_operations").ok(),
            operations_approved_at: row.try_get("operations_approved_at").ok(),
            rejected_by: row.try_get("rejected_by").ok(),
            rejection_reason: row.try_get("rejection_reason").ok(),
            scheduled_at: row.try_get("scheduled_at").ok(),
            activated_at: row.try_get("activated_at").ok(),
            completed_at: row.try_get("completed_at").ok(),
            payroll_processed: row.try_get::<i32, _>("payroll_processed").unwrap_or(0) == 1,
            balance_deducted: row.try_get::<i32, _>("balance_deducted").unwrap_or(0) == 1,
            created_at: row.get("created_at"),
        })
        .collect();

    Ok(requests)
}

// ============================================
// CALENDAR & CONFLICTS
// ============================================

#[tauri::command]
pub async fn check_leave_overlap(
    employee_id: String,
    start_date: String,
    end_date: String,
    exclude_leave_id: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<LeaveOverlapCheck, String> {
    let db = state.db.lock().await;
    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    check_leave_overlap_internal(&employee_id, &start_date, &end_date, exclude_leave_id.as_deref(), &db.pool).await
}

async fn check_leave_overlap_internal(
    employee_id: &str,
    start_date: &str,
    end_date: &str,
    exclude_leave_id: Option<&str>,
    pool: &Pool<Sqlite>,
) -> Result<LeaveOverlapCheck, String> {
    let mut query = r#"
        SELECT lr.*, lt.name as leave_type_name, lt.color as leave_type_color
        FROM leave_requests lr
        LEFT JOIN leave_types lt ON lr.leave_type_id = lt.id
        WHERE lr.employee_id = ?
          AND lr.status NOT IN ('rejected', 'withdrawn')
          AND (
              (DATE(lr.start_date) <= DATE(?) AND DATE(lr.end_date) >= DATE(?))
              OR (DATE(lr.start_date) <= DATE(?) AND DATE(lr.end_date) >= DATE(?))
              OR (DATE(lr.start_date) >= DATE(?) AND DATE(lr.end_date) <= DATE(?))
          )
    "#.to_string();

    if let Some(exclude_id) = exclude_leave_id {
        query.push_str(&format!(" AND lr.id != '{}'", exclude_id));
    }

    let rows = sqlx::query(&query)
        .bind(employee_id)
        .bind(end_date)
        .bind(start_date)
        .bind(end_date)
        .bind(end_date)
        .bind(start_date)
        .bind(end_date)
        .fetch_all(pool)
        .await
        .map_err(|e| e.to_string())?;

    if rows.is_empty() {
        return Ok(LeaveOverlapCheck {
            has_overlap: false,
            overlapping_requests: vec![],
            message: None,
        });
    }

    let overlapping: Vec<LeaveRequestFull> = rows
        .iter()
        .map(|row| LeaveRequestFull {
            id: row.get("id"),
            employee_id: row.get("employee_id"),
            employee_name: None,
            leave_type_id: row.try_get("leave_type_id").unwrap_or_default(),
            leave_type_name: row.try_get("leave_type_name").ok(),
            leave_type_color: row.try_get("leave_type_color").ok(),
            leave_type: row.get("leave_type"),
            start_date: row.get("start_date"),
            end_date: row.get("end_date"),
            days_count: row.get("days_count"),
            reason: row.try_get("reason").ok(),
            is_paid: row.try_get::<i32, _>("is_paid").unwrap_or(1) == 1,
            status: row.get("status"),
            current_approval_stage: row.try_get("current_approval_stage").unwrap_or("MANAGER".to_string()),
            document_required: false,
            documents_uploaded: false,
            approved_by_manager: None,
            manager_approved_at: None,
            approved_by_hr: None,
            hr_approved_at: None,
            approved_by_finance: None,
            finance_approved_at: None,
            approved_by_operations: None,
            operations_approved_at: None,
            rejected_by: None,
            rejection_reason: None,
            scheduled_at: None,
            activated_at: None,
            completed_at: None,
            payroll_processed: false,
            balance_deducted: false,
            created_at: row.get("created_at"),
        })
        .collect();

    let message = format!(
        "Overlaps with {} existing leave request(s)",
        overlapping.len()
    );

    Ok(LeaveOverlapCheck {
        has_overlap: true,
        overlapping_requests: overlapping,
        message: Some(message),
    })
}

#[tauri::command]
pub async fn get_leave_calendar(
    start_date: String,
    end_date: String,
    department_id: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<LeaveCalendarEntry>, String> {
    let db = state.db.lock().await;
    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let mut query = r#"
        SELECT DISTINCT lr.id as leave_request_id, lr.start_date, lr.end_date,
               u.id as employee_id, u.full_name as employee_name,
               lt.name as leave_type_name, lt.color as leave_type_color
        FROM leave_requests lr
        JOIN users u ON lr.employee_id = u.id
        LEFT JOIN leave_types lt ON lr.leave_type_id = lt.id
        LEFT JOIN employee_records er ON er.user_id = u.id
        WHERE lr.status IN ('scheduled', 'approved', 'active')
          AND DATE(lr.start_date) <= DATE(?)
          AND DATE(lr.end_date) >= DATE(?)
    "#.to_string();

    if let Some(dept_id) = &department_id {
        query.push_str(&format!(" AND er.department_id = '{}'", dept_id));
    }

    query.push_str(" ORDER BY lr.start_date");

    let rows = sqlx::query(&query)
        .bind(&end_date)
        .bind(&start_date)
        .fetch_all(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Expand each leave request into individual date entries
    let mut calendar_entries = Vec::new();

    for row in rows {
        let leave_start: String = row.get("start_date");
        let leave_end: String = row.get("end_date");
        let employee_id: String = row.get("employee_id");
        let employee_name: String = row.get("employee_name");
        let leave_type_name: String = row.get("leave_type_name");
        let leave_type_color: String = row.get("leave_type_color");
        let leave_request_id: String = row.get("leave_request_id");

        // Generate date range
        let dates = generate_date_range(&leave_start, &leave_end)?;
        
        for date in dates {
            // Only include dates in the requested range
            if date >= start_date && date <= end_date {
                calendar_entries.push(LeaveCalendarEntry {
                    date: date.clone(),
                    employee_id: employee_id.clone(),
                    employee_name: employee_name.clone(),
                    leave_type_name: leave_type_name.clone(),
                    leave_type_color: leave_type_color.clone(),
                    leave_request_id: leave_request_id.clone(),
                });
            }
        }
    }

    Ok(calendar_entries)
}

#[tauri::command]
pub async fn get_team_leave_calendar(
    manager_id: String,
    start_date: String,
    end_date: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<LeaveCalendarEntry>, String> {
    let db = state.db.lock().await;
    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Get team members for this manager
    let rows = sqlx::query(
        r#"
        SELECT DISTINCT lr.id as leave_request_id, lr.start_date, lr.end_date,
               u.id as employee_id, u.full_name as employee_name,
               lt.name as leave_type_name, lt.color as leave_type_color
        FROM leave_requests lr
        JOIN users u ON lr.employee_id = u.id
        LEFT JOIN leave_types lt ON lr.leave_type_id = lt.id
        JOIN employee_records er ON er.user_id = u.id
        WHERE er.manager_id = ?
          AND lr.status IN ('scheduled', 'approved', 'active')
          AND DATE(lr.start_date) <= DATE(?)
          AND DATE(lr.end_date) >= DATE(?)
        ORDER BY lr.start_date
        "#,
    )
    .bind(&manager_id)
    .bind(&end_date)
    .bind(&start_date)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    // Expand into calendar entries
    let mut calendar_entries = Vec::new();

    for row in rows {
        let leave_start: String = row.get("start_date");
        let leave_end: String = row.get("end_date");
        let employee_id: String = row.get("employee_id");
        let employee_name: String = row.get("employee_name");
        let leave_type_name: String = row.get("leave_type_name");
        let leave_type_color: String = row.get("leave_type_color");
        let leave_request_id: String = row.get("leave_request_id");

        let dates = generate_date_range(&leave_start, &leave_end)?;
        
        for date in dates {
            if date >= start_date && date <= end_date {
                calendar_entries.push(LeaveCalendarEntry {
                    date: date.clone(),
                    employee_id: employee_id.clone(),
                    employee_name: employee_name.clone(),
                    leave_type_name: leave_type_name.clone(),
                    leave_type_color: leave_type_color.clone(),
                    leave_request_id: leave_request_id.clone(),
                });
            }
        }
    }

    Ok(calendar_entries)
}

// ============================================
// PAYROLL INTEGRATION
// ============================================

#[tauri::command]
pub async fn calculate_payroll_impact(
    leave_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<PayrollAdjustment, String> {
    let db = state.db.lock().await;
    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Get leave request details
    let lr_row = sqlx::query(
        "SELECT employee_id, days_count, is_paid, start_date FROM leave_requests WHERE id = ?",
    )
    .bind(&leave_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| e.to_string())?
    .ok_or("Leave request not found")?;

    let employee_id: String = lr_row.get("employee_id");
    let days_count: f64 = lr_row.get("days_count");
    let is_paid: bool = lr_row.try_get::<i32, _>("is_paid").unwrap_or(1) == 1;
    let start_date: String = lr_row.get("start_date");

    // Get employee salary
    let emp_row = sqlx::query(
        "SELECT salary FROM employee_records WHERE user_id = ?",
    )
    .bind(&employee_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    let monthly_salary: f64 = if let Some(row) = emp_row {
        row.try_get("salary").unwrap_or(0.0)
    } else {
        0.0
    };

    // Calculate deduction for unpaid leave
    let (days_unpaid, amount_deducted) = if !is_paid {
        let daily_rate = monthly_salary / 22.0; // Assume 22 working days per month
        (days_count, daily_rate * days_count)
    } else {
        (0.0, 0.0)
    };

    // Determine pay period (YYYY-MM from start_date)
    let pay_period = start_date.chars().take(7).collect::<String>();

    let adjustment_type = if is_paid {
        "PAID_LEAVE"
    } else {
        "UNPAID_DEDUCTION"
    };

    let id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();

    // Create payroll adjustment record
    sqlx::query(
        r#"
        INSERT INTO payroll_adjustments (
            id, leave_request_id, employee_id, adjustment_type,
            days_unpaid, amount_deducted, currency, pay_period,
            processed, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'USD', ?, 0, ?)
        "#,
    )
    .bind(&id)
    .bind(&leave_id)
    .bind(&employee_id)
    .bind(adjustment_type)
    .bind(days_unpaid)
    .bind(amount_deducted)
    .bind(&pay_period)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(PayrollAdjustment {
        id,
        leave_request_id: leave_id,
        employee_id,
        employee_name: None,
        adjustment_type: adjustment_type.to_string(),
        days_unpaid,
        amount_deducted,
        currency: "USD".to_string(),
        pay_period,
        processed: false,
        processed_at: None,
        processed_by: None,
        notes: None,
        created_at: now,
    })
}

#[tauri::command]
pub async fn get_pending_payroll_adjustments(
    pay_period: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<PayrollAdjustment>, String> {
    let db = state.db.lock().await;
    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let mut query = r#"
        SELECT pa.*, u.full_name as employee_name
        FROM payroll_adjustments pa
        LEFT JOIN users u ON pa.employee_id = u.id
        WHERE pa.processed = 0
    "#.to_string();

    if let Some(period) = &pay_period {
        query.push_str(&format!(" AND pa.pay_period = '{}'", period));
    }

    query.push_str(" ORDER BY pa.pay_period DESC, pa.created_at DESC");

    let rows = sqlx::query(&query)
        .fetch_all(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let adjustments = rows
        .iter()
        .map(|row| PayrollAdjustment {
            id: row.get("id"),
            leave_request_id: row.get("leave_request_id"),
            employee_id: row.get("employee_id"),
            employee_name: row.try_get("employee_name").ok(),
            adjustment_type: row.get("adjustment_type"),
            days_unpaid: row.get("days_unpaid"),
            amount_deducted: row.get("amount_deducted"),
            currency: row.get("currency"),
            pay_period: row.get("pay_period"),
            processed: row.try_get::<i32, _>("processed").unwrap_or(0) == 1,
            processed_at: row.try_get("processed_at").ok(),
            processed_by: row.try_get("processed_by").ok(),
            notes: row.try_get("notes").ok(),
            created_at: row.get("created_at"),
        })
        .collect();

    Ok(adjustments)
}

#[tauri::command]
pub async fn mark_payroll_processed(
    adjustment_id: String,
    notes: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE payroll_adjustments
        SET processed = 1, processed_at = ?, processed_by = ?, notes = ?
        WHERE id = ?
        "#,
    )
    .bind(&now)
    .bind(&user.id)
    .bind(&notes)
    .bind(&adjustment_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    // Audit log
    audit::log_audit_event(
        Some(&user.id),
        "mark_payroll_processed",
        "payroll_adjustment",
        &adjustment_id,
        None,
        None,
        notes.as_deref(),
        "INFO",
        Some("finance"),
        None,
        None,
        &db.pool,
    )
    .await
    .ok();

    Ok(())
}

// ============================================
// REPORTS
// ============================================

#[tauri::command]
pub async fn get_leave_summary_report(
    start_date: String,
    end_date: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<LeaveSummaryReport>, String> {
    let db = state.db.lock().await;
    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT 
            COALESCE(d.name, 'No Department') as department,
            lt.name as leave_type,
            COUNT(*) as total_requests,
            SUM(lr.days_count) as total_days,
            SUM(CASE WHEN lr.status IN ('approved', 'scheduled', 'active', 'completed') THEN 1 ELSE 0 END) as approved_requests,
            SUM(CASE WHEN lr.status IN ('pending', 'manager_approved', 'hr_approved', 'finance_approved') THEN 1 ELSE 0 END) as pending_requests,
            SUM(CASE WHEN lr.status = 'rejected' THEN 1 ELSE 0 END) as rejected_requests
        FROM leave_requests lr
        LEFT JOIN leave_types lt ON lr.leave_type_id = lt.id
        LEFT JOIN employee_records er ON lr.employee_id = er.user_id
        LEFT JOIN departments d ON er.department_id = d.id
        WHERE DATE(lr.created_at) BETWEEN DATE(?) AND DATE(?)
        GROUP BY d.name, lt.name
        ORDER BY d.name, lt.name
        "#,
    )
    .bind(&start_date)
    .bind(&end_date)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    let report = rows
        .iter()
        .map(|row| LeaveSummaryReport {
            department: row.get("department"),
            leave_type: row.get("leave_type"),
            total_requests: row.get("total_requests"),
            total_days: row.try_get("total_days").unwrap_or(0.0),
            approved_requests: row.get("approved_requests"),
            pending_requests: row.get("pending_requests"),
            rejected_requests: row.get("rejected_requests"),
        })
        .collect();

    Ok(report)
}

// ============================================
// DOCUMENT MANAGEMENT
// ============================================

#[tauri::command]
pub async fn upload_leave_document(
    leave_id: String,
    document_type: String,
    file_name: String,
    file_data: Vec<u8>,
    token: String,
    state: State<'_, AppState>,
) -> Result<LeaveDocument, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Verify leave request exists and user is the owner
    let leave_row = sqlx::query(
        "SELECT employee_id, document_required FROM leave_requests WHERE id = ?",
    )
    .bind(&leave_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| e.to_string())?
    .ok_or("Leave request not found")?;

    let employee_id: String = leave_row.get("employee_id");
    
    // Check if user owns this leave request or has HR permission
    let has_hr_permission = check_permission(&user.id, "hr:leave:admin", &db.pool).await.unwrap_or(false);
    if employee_id != user.id && !has_hr_permission {
        return Err("You can only upload documents for your own leave requests".to_string());
    }

    // Create documents directory if it doesn't exist
    let docs_dir = std::path::Path::new("./leave_documents");
    if !docs_dir.exists() {
        std::fs::create_dir_all(docs_dir).map_err(|e| format!("Failed to create documents directory: {}", e))?;
    }

    // Generate unique file name
    let file_extension = std::path::Path::new(&file_name)
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("bin");
    let unique_name = format!("{}_{}.{}", leave_id, Uuid::new_v4(), file_extension);
    let file_path = docs_dir.join(&unique_name);

    // Write file to disk
    std::fs::write(&file_path, &file_data)
        .map_err(|e| format!("Failed to save file: {}", e))?;

    let file_path_str = file_path.to_string_lossy().to_string();
    let file_size = file_data.len() as i64;
    let mime_type = get_mime_type(&file_name);
    
    let doc_id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();

    // Save document record to database
    sqlx::query(
        r#"
        INSERT INTO leave_documents 
        (id, leave_request_id, document_type, file_path, file_name, 
         file_size, mime_type, uploaded_at, uploaded_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&doc_id)
    .bind(&leave_id)
    .bind(&document_type)
    .bind(&file_path_str)
    .bind(&file_name)
    .bind(file_size)
    .bind(&mime_type)
    .bind(&now)
    .bind(&user.id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    // Update leave request to mark documents as uploaded
    sqlx::query(
        "UPDATE leave_requests SET documents_uploaded = 1 WHERE id = ?",
    )
    .bind(&leave_id)
    .execute(&db.pool)
    .await
    .ok();

    // Audit log
    audit::log_audit_event(
        Some(&user.id),
        "upload_leave_document",
        "leave_document",
        &doc_id,
        None,
        Some(&serde_json::json!({
            "leave_id": leave_id,
            "file_name": file_name,
            "document_type": document_type,
            "file_size": file_size
        })),
        Some(&format!("Uploaded document: {}", file_name)),
        "INFO",
        Some("hr"),
        None,
        None,
        &db.pool,
    )
    .await
    .ok();

    Ok(LeaveDocument {
        id: doc_id,
        leave_request_id: leave_id,
        document_type,
        file_path: file_path_str,
        file_name,
        file_size: Some(file_size),
        mime_type: Some(mime_type),
        uploaded_at: now.clone(),
        uploaded_by: user.id,
    })
}

#[tauri::command]
pub async fn get_leave_documents(
    leave_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<LeaveDocument>, String> {
    let db = state.db.lock().await;
    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT id, leave_request_id, document_type, file_path, file_name,
               file_size, mime_type, uploaded_at, uploaded_by
        FROM leave_documents
        WHERE leave_request_id = ?
        ORDER BY uploaded_at DESC
        "#,
    )
    .bind(&leave_id)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    let documents = rows
        .iter()
        .map(|row| LeaveDocument {
            id: row.get("id"),
            leave_request_id: row.get("leave_request_id"),
            document_type: row.get("document_type"),
            file_path: row.get("file_path"),
            file_name: row.get("file_name"),
            file_size: row.try_get("file_size").ok(),
            mime_type: row.try_get("mime_type").ok(),
            uploaded_at: row.get("uploaded_at"),
            uploaded_by: row.get("uploaded_by"),
        })
        .collect();

    Ok(documents)
}

#[tauri::command]
pub async fn delete_leave_document(
    document_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Get document info
    let doc_row = sqlx::query(
        "SELECT leave_request_id, file_path, uploaded_by FROM leave_documents WHERE id = ?",
    )
    .bind(&document_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| e.to_string())?
    .ok_or("Document not found")?;

    let file_path: String = doc_row.get("file_path");
    let uploaded_by: String = doc_row.get("uploaded_by");

    // Check if user owns this document or has HR permission
    let has_hr_permission = check_permission(&user.id, "hr:leave:admin", &db.pool).await.unwrap_or(false);
    if uploaded_by != user.id && !has_hr_permission {
        return Err("You can only delete your own documents".to_string());
    }

    // Delete file from disk
    if std::path::Path::new(&file_path).exists() {
        std::fs::remove_file(&file_path)
            .map_err(|e| format!("Failed to delete file: {}", e))?;
    }

    // Delete from database
    sqlx::query("DELETE FROM leave_documents WHERE id = ?")
        .bind(&document_id)
        .execute(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Audit log
    audit::log_audit_event(
        Some(&user.id),
        "delete_leave_document",
        "leave_document",
        &document_id,
        None,
        None,
        Some("Deleted leave document"),
        "WARNING",
        Some("hr"),
        None,
        None,
        &db.pool,
    )
    .await
    .ok();

    Ok(())
}

#[tauri::command]
pub async fn download_leave_document(
    document_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<u8>, String> {
    let db = state.db.lock().await;
    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Get document info
    let doc_row = sqlx::query(
        "SELECT file_path FROM leave_documents WHERE id = ?",
    )
    .bind(&document_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| e.to_string())?
    .ok_or("Document not found")?;

    let file_path: String = doc_row.get("file_path");

    // Read file from disk
    let file_data = std::fs::read(&file_path)
        .map_err(|e| format!("Failed to read file: {}", e))?;

    Ok(file_data)
}

fn get_mime_type(filename: &str) -> String {
    let extension = std::path::Path::new(filename)
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("");

    match extension.to_lowercase().as_str() {
        "pdf" => "application/pdf",
        "doc" => "application/msword",
        "docx" => "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "jpg" | "jpeg" => "image/jpeg",
        "png" => "image/png",
        "gif" => "image/gif",
        "txt" => "text/plain",
        _ => "application/octet-stream",
    }.to_string()
}

// ============================================
// HELPER FUNCTIONS
// ============================================

fn calculate_business_days(start_date: &str, end_date: &str) -> Result<f64, String> {
    let start = chrono::NaiveDate::parse_from_str(start_date, "%Y-%m-%d")
        .map_err(|e| format!("Invalid start date: {}", e))?;
    let end = chrono::NaiveDate::parse_from_str(end_date, "%Y-%m-%d")
        .map_err(|e| format!("Invalid end date: {}", e))?;

    let mut days = 0.0;
    let mut current = start;

    while current <= end {
        // Skip weekends (Saturday = 6, Sunday = 7)
        let weekday = current.weekday().number_from_monday();
        if weekday < 6 {
            days += 1.0;
        }
        current = current + Duration::days(1);
    }

    Ok(days)
}

async fn check_leave_balance(
    employee_id: &str,
    leave_type_id: &str,
    days_requested: f64,
    pool: &Pool<Sqlite>,
) -> Result<bool, String> {
    let row = sqlx::query(
        r#"
        SELECT available_days FROM leave_balances
        WHERE employee_id = ? AND leave_type_id = ?
          AND DATE(period_end_date) >= DATE('now')
        ORDER BY period_start_date DESC
        LIMIT 1
        "#,
    )
    .bind(employee_id)
    .bind(leave_type_id)
    .fetch_optional(pool)
    .await
    .map_err(|e| e.to_string())?;

    match row {
        Some(r) => {
            let available: f64 = r.get("available_days");
            Ok(available >= days_requested)
        }
        None => {
            // No balance found - might be unlimited type (e.g., unpaid)
            // Check if leave type has no max_days limit
            let lt_row = sqlx::query("SELECT max_days_per_year FROM leave_types WHERE id = ?")
                .bind(leave_type_id)
                .fetch_one(pool)
                .await
                .map_err(|e| e.to_string())?;
            
            let max_days: Option<f64> = lt_row.try_get("max_days_per_year").ok();
            Ok(max_days.is_none()) // If no limit, allow
        }
    }
}

async fn update_pending_balance(
    employee_id: &str,
    leave_type_id: &str,
    days: f64,
    pool: &Pool<Sqlite>,
) -> Result<(), String> {
    let now = Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE leave_balances
        SET pending_days = pending_days + ?,
            available_days = available_days - ?,
            updated_at = ?
        WHERE employee_id = ? AND leave_type_id = ?
          AND DATE(period_end_date) >= DATE('now')
        "#,
    )
    .bind(days)
    .bind(days)
    .bind(&now)
    .bind(employee_id)
    .bind(leave_type_id)
    .execute(pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

async fn release_pending_balance(
    employee_id: &str,
    leave_type_id: &str,
    days: f64,
    pool: &Pool<Sqlite>,
) -> Result<(), String> {
    let now = Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE leave_balances
        SET pending_days = pending_days - ?,
            available_days = available_days + ?,
            updated_at = ?
        WHERE employee_id = ? AND leave_type_id = ?
          AND DATE(period_end_date) >= DATE('now')
        "#,
    )
    .bind(days)
    .bind(days)
    .bind(&now)
    .bind(employee_id)
    .bind(leave_type_id)
    .execute(pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

fn extract_first_approval_stage(approval_flow_json: &str) -> String {
    // Parse JSON array and return first stage
    if let Ok(flow) = serde_json::from_str::<Vec<String>>(approval_flow_json) {
        flow.first().cloned().unwrap_or("MANAGER".to_string())
    } else {
        "MANAGER".to_string()
    }
}

async fn notify_next_approver(
    leave_id: &str,
    stage: &str,
    pool: &Pool<Sqlite>,
) -> Result<(), String> {
    // Get leave details
    let lr_row = sqlx::query(
        r#"
        SELECT lr.employee_id, lr.start_date, lr.end_date, lr.days_count, lt.name as leave_type,
               u.full_name as employee_name
        FROM leave_requests lr
        LEFT JOIN leave_types lt ON lr.leave_type_id = lt.id
        LEFT JOIN users u ON lr.employee_id = u.id
        WHERE lr.id = ?
        "#,
    )
    .bind(leave_id)
    .fetch_optional(pool)
    .await
    .map_err(|e| e.to_string())?;

    if let Some(row) = lr_row {
        let employee_name: String = row.get("employee_name");
        let leave_type: String = row.get("leave_type");
        let start_date: String = row.get("start_date");
        let end_date: String = row.get("end_date");
        let days: f64 = row.get("days_count");

        let message = format!(
            "{} has requested {} leave from {} to {} ({} days). Please review and approve.",
            employee_name, leave_type, start_date, end_date, days
        );

        // Find users with appropriate role for this stage
        let approver_permission = match stage {
            "MANAGER" => "hr:leave:approve", // Managers also need approve permission
            "HR" => "hr:leave:approve",
            "FINANCE" => "finance:*:approve",
            "OPERATIONS" => "operations:leave:approve",
            _ => "hr:leave:approve",
        };

        // Get users with this permission
        let approvers = sqlx::query(
            r#"
            SELECT DISTINCT u.id
            FROM users u
            JOIN role_assignments ra ON u.id = ra.user_id
            JOIN role_permissions rp ON ra.role_id = rp.role_id
            JOIN permissions p ON rp.permission_id = p.id
            WHERE p.id = ?
            "#,
        )
        .bind(approver_permission)
        .fetch_all(pool)
        .await
        .map_err(|e| e.to_string())?;

        // Notify all approvers
        for approver in approvers {
            let approver_id: String = approver.get("id");
            NotificationService::create_notification(
                &approver_id,
                "leave_pending_approval",
                "Leave Request Pending Approval",
                &message,
                Some("/hr/leave/approvals".to_string()),
                pool,
            )
            .await
            .ok();
        }
    }

    Ok(())
}

async fn log_approval_history(
    leave_id: &str,
    stage: &str,
    approver_id: &str,
    approver_role: &str,
    action: &str,
    comments: Option<String>,
    previous_status: &str,
    new_status: &str,
    pool: &Pool<Sqlite>,
) -> Result<(), String> {
    let id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO leave_approval_history (
            id, leave_request_id, stage, approver_id, approver_role,
            action, comments, previous_status, new_status, approved_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(leave_id)
    .bind(stage)
    .bind(approver_id)
    .bind(approver_role)
    .bind(action)
    .bind(&comments)
    .bind(previous_status)
    .bind(new_status)
    .bind(&now)
    .execute(pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

async fn check_permission(user_id: &str, permission: &str, pool: &Pool<Sqlite>) -> Result<bool, String> {
    let row = sqlx::query(
        r#"
        SELECT COUNT(*) as count
        FROM users u
        JOIN role_assignments ra ON u.id = ra.user_id
        JOIN role_permissions rp ON ra.role_id = rp.role_id
        JOIN permissions p ON rp.permission_id = p.id
        WHERE u.id = ? AND p.id = ?
        "#,
    )
    .bind(user_id)
    .bind(permission)
    .fetch_one(pool)
    .await
    .map_err(|e| e.to_string())?;

    let count: i32 = row.get("count");
    Ok(count > 0)
}

fn generate_date_range(start_date: &str, end_date: &str) -> Result<Vec<String>, String> {
    let start = chrono::NaiveDate::parse_from_str(start_date, "%Y-%m-%d")
        .map_err(|e| format!("Invalid start date: {}", e))?;
    let end = chrono::NaiveDate::parse_from_str(end_date, "%Y-%m-%d")
        .map_err(|e| format!("Invalid end date: {}", e))?;

    let mut dates = Vec::new();
    let mut current = start;

    while current <= end {
        dates.push(current.format("%Y-%m-%d").to_string());
        current = current + Duration::days(1);
    }

    Ok(dates)
}
