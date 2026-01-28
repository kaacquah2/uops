use serde::{Deserialize, Serialize};
use sqlx::Row;
use tauri::State;
use uuid::Uuid;

use crate::middleware::validate_session;
use crate::AppState;

// ============================================
// DATA STRUCTURES
// ============================================

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ExpenseReport {
    pub id: String,
    pub employee_id: String,
    pub employee_email: Option<String>,
    pub title: String,
    pub total_amount: f64,
    pub currency: String,
    pub category: String,
    pub description: Option<String>,
    pub receipt_urls: Option<String>,
    pub status: String,
    pub submitted_at: Option<String>,
    pub approved_by: Option<String>,
    pub approved_at: Option<String>,
    pub paid_at: Option<String>,
    pub created_at: String,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct ExpenseLineItem {
    pub id: String,
    pub expense_report_id: String,
    pub date: String,
    pub amount: f64,
    pub category: String,
    pub description: Option<String>,
    pub receipt_url: Option<String>,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct Budget {
    pub id: String,
    pub department_id: Option<String>,
    pub department_name: Option<String>,
    pub category: String,
    pub fiscal_year: String,
    pub allocated_amount: f64,
    pub spent_amount: f64,
    pub currency: String,
    pub notes: Option<String>,
    pub created_by: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct Invoice {
    pub id: String,
    pub invoice_number: String,
    pub vendor_name: String,
    pub amount: f64,
    pub currency: String,
    pub due_date: String,
    pub status: String,
    pub description: Option<String>,
    pub created_by: String,
    pub paid_at: Option<String>,
    pub created_at: String,
}

// ============================================
// EXPENSE REPORTS
// ============================================

#[tauri::command]
pub async fn create_expense_report(
    title: String,
    total_amount: f64,
    currency: String,
    category: String,
    description: Option<String>,
    receipt_urls: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<ExpenseReport, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // ✅ GET USER'S DEPARTMENT
    let dept_id = sqlx::query_scalar::<_, String>(
        "SELECT department_id FROM user_departments WHERE user_id = ? LIMIT 1"
    )
    .bind(&user.id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| e.to_string())?
    .ok_or_else(|| "User has no assigned department. Please contact admin.".to_string())?;

    // ✅ CHECK BUDGET AVAILABILITY
    crate::budget_controls::check_budget_availability(
        &dept_id,
        &category,
        total_amount,
        None,
        &db.pool
    )
    .await
    .map_err(|e| e.to_string())?;

    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO expense_reports (
            id, employee_id, title, total_amount, currency, 
            category, description, receipt_urls, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?)
        "#,
    )
    .bind(&id)
    .bind(&user.id)
    .bind(&title)
    .bind(total_amount)
    .bind(&currency)
    .bind(&category)
    .bind(&description)
    .bind(&receipt_urls)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    // ✅ CREATE BUDGET HOLD
    crate::budget_controls::create_budget_hold(
        &dept_id,
        &category,
        total_amount,
        "expense_report",
        &id,
        Some(&format!("Expense: {}", title)),
        &db.pool
    )
    .await
    .map_err(|e| e.to_string())?;

    Ok(ExpenseReport {
        id,
        employee_id: user.id.clone(),
        employee_email: Some(user.email),
        title,
        total_amount,
        currency,
        category,
        description,
        receipt_urls,
        status: "draft".to_string(),
        submitted_at: None,
        approved_by: None,
        approved_at: None,
        paid_at: None,
        created_at: now,
    })
}

#[tauri::command]
pub async fn get_expense_reports(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<ExpenseReport>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT er.*, u.email as employee_email
        FROM expense_reports er
        LEFT JOIN users u ON er.employee_id = u.id
        ORDER BY er.created_at DESC
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    let reports = rows
        .into_iter()
        .map(|row| ExpenseReport {
            id: row.try_get("id").unwrap(),
            employee_id: row.try_get("employee_id").unwrap(),
            employee_email: row.try_get("employee_email").ok(),
            title: row.try_get("title").unwrap(),
            total_amount: row.try_get("total_amount").unwrap(),
            currency: row.try_get("currency").unwrap(),
            category: row.try_get("category").unwrap(),
            description: row.try_get("description").ok(),
            receipt_urls: row.try_get("receipt_urls").ok(),
            status: row.try_get("status").unwrap(),
            submitted_at: row.try_get("submitted_at").ok(),
            approved_by: row.try_get("approved_by").ok(),
            approved_at: row.try_get("approved_at").ok(),
            paid_at: row.try_get("paid_at").ok(),
            created_at: row.try_get("created_at").unwrap(),
        })
        .collect();

    Ok(reports)
}

#[tauri::command]
pub async fn submit_expense_report(
    expense_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE expense_reports 
        SET status = 'submitted', submitted_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&now)
    .bind(&expense_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn approve_expense(
    expense_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // ✅ SOD CHECK: Prevent self-approval
    let context = serde_json::json!({
        "reference_id": expense_id.clone(),
        "reference_type": "expense_report"
    });
    
    if let Some(violation) = crate::sod::check_sod_violation(
        &user.id,
        "approve_expense",
        &context,
        &db.pool
    ).await.map_err(|e| e.to_string())? {
        return Err(format!("Segregation of Duties Violation: {}", violation.description));
    }

    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE expense_reports 
        SET status = 'approved', approved_by = ?, approved_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&user.id)
    .bind(&now)
    .bind(&expense_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    // ✅ CONVERT BUDGET HOLD TO SPENT
    crate::budget_controls::convert_hold_to_spent(
        "expense_report",
        &expense_id,
        &db.pool
    )
    .await
    .map_err(|e| e.to_string())?;

    // 📧 Send email notification to requester
    let expense = sqlx::query(
        r#"
        SELECT er.title, er.total_amount, er.currency, er.employee_id, u.email, u.full_name
        FROM expense_reports er
        JOIN users u ON er.employee_id = u.id
        WHERE er.id = ?
        "#,
    )
    .bind(&expense_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    if let Some(exp) = expense {
        if let Ok(email_service) = crate::notifications::EmailService::from_env() {
            let requester_email: String = exp.try_get("email").unwrap_or_default();
            let requester_name: String = exp.try_get("full_name").unwrap_or_default();
            let title: String = exp.try_get("title").unwrap_or_default();
            let amount: f64 = exp.try_get("total_amount").unwrap_or(0.0);
            let _currency: String = exp.try_get("currency").unwrap_or_else(|_| "USD".to_string());

            email_service
                .send_approval_notification(
                    &requester_email,
                    &requester_name,
                    "Expense Report",
                    &user.email,
                    &format!("{} - Approved", title),
                    Some(amount),
                )
                .await
                .ok();
        }
    }

    Ok(())
}

#[tauri::command]
pub async fn reject_expense(
    expense_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE expense_reports 
        SET status = 'rejected', approved_by = ?, approved_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&user.id)
    .bind(&now)
    .bind(&expense_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    // ✅ RELEASE BUDGET HOLD (rejection frees up budget)
    // Find the hold by reference
    let hold_id = sqlx::query_scalar::<_, String>(
        "SELECT id FROM budget_holds WHERE reference_type = 'expense_report' AND reference_id = ? AND status = 'held'"
    )
    .bind(&expense_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    if let Some(hold_id) = hold_id {
        crate::budget_controls::release_budget_hold(&hold_id, &db.pool)
            .await
            .map_err(|e| e.to_string())?;
    }

    // 📧 Send email notification to requester
    let expense = sqlx::query(
        r#"
        SELECT er.title, er.total_amount, er.currency, er.employee_id, u.email, u.full_name
        FROM expense_reports er
        JOIN users u ON er.employee_id = u.id
        WHERE er.id = ?
        "#,
    )
    .bind(&expense_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    if let Some(exp) = expense {
        if let Ok(email_service) = crate::notifications::EmailService::from_env() {
            let requester_email: String = exp.try_get("email").unwrap_or_default();
            let requester_name: String = exp.try_get("full_name").unwrap_or_default();
            let title: String = exp.try_get("title").unwrap_or_default();

            let subject = "Expense Report Rejected";
            let html_body = format!(
                r#"
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background-color: #dc2626; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }}
        .content {{ background-color: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }}
        .info-box {{ background-color: white; border: 1px solid #e5e7eb; padding: 15px; margin: 15px 0; border-radius: 6px; }}
        .footer {{ text-align: center; color: #6b7280; font-size: 12px; margin-top: 30px; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>❌ Expense Report Rejected</h1>
        </div>
        <div class="content">
            <p>Hello {},</p>
            
            <p>Your expense report has been rejected.</p>
            
            <div class="info-box">
                <p><strong>Expense:</strong> {}</p>
                <p><strong>Rejected By:</strong> {}</p>
                <p><strong>Date:</strong> {}</p>
            </div>
            
            <p>Please contact your manager for more details.</p>
        </div>
        <div class="footer">
            <p>This is an automated message from UOP Platform.</p>
        </div>
    </div>
</body>
</html>
"#,
                requester_name,
                title,
                user.email,
                chrono::Utc::now().format("%B %d, %Y at %H:%M UTC")
            );

            email_service
                .send_email(&requester_email, Some(&requester_name), subject, &html_body, None)
                .await
                .ok();
        }
    }

    Ok(())
}

// ============================================
// BUDGETS
// ============================================

#[tauri::command]
pub async fn create_budget(
    department_id: Option<String>,
    category: String,
    fiscal_year: String,
    allocated_amount: f64,
    currency: String,
    notes: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Budget, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO budgets (
            id, department_id, category, fiscal_year, allocated_amount, 
            spent_amount, currency, notes, created_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&department_id)
    .bind(&category)
    .bind(&fiscal_year)
    .bind(allocated_amount)
    .bind(&currency)
    .bind(&notes)
    .bind(&user.id)
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(Budget {
        id,
        department_id,
        department_name: None,
        category,
        fiscal_year,
        allocated_amount,
        spent_amount: 0.0,
        currency,
        notes,
        created_by: user.id,
        created_at: now.clone(),
        updated_at: now,
    })
}

#[tauri::command]
pub async fn get_budgets(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<Budget>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT b.*, d.name as department_name
        FROM budgets b
        LEFT JOIN departments d ON b.department_id = d.id
        ORDER BY b.fiscal_year DESC, b.category
        "#,
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    let budgets = rows
        .into_iter()
        .map(|row| Budget {
            id: row.try_get("id").unwrap(),
            department_id: row.try_get("department_id").ok(),
            department_name: row.try_get("department_name").ok(),
            category: row.try_get("category").unwrap(),
            fiscal_year: row.try_get("fiscal_year").unwrap(),
            allocated_amount: row.try_get("allocated_amount").unwrap(),
            spent_amount: row.try_get("spent_amount").unwrap(),
            currency: row.try_get("currency").unwrap(),
            notes: row.try_get("notes").ok(),
            created_by: row.try_get("created_by").unwrap(),
            created_at: row.try_get("created_at").unwrap(),
            updated_at: row.try_get("updated_at").unwrap(),
        })
        .collect();

    Ok(budgets)
}

// ============================================
// INVOICES
// ============================================

#[tauri::command]
pub async fn create_invoice(
    invoice_number: String,
    vendor_name: String,
    amount: f64,
    currency: String,
    due_date: String,
    description: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Invoice, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO invoices (
            id, invoice_number, vendor_name, amount, currency, 
            due_date, status, description, created_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&invoice_number)
    .bind(&vendor_name)
    .bind(amount)
    .bind(&currency)
    .bind(&due_date)
    .bind(&description)
    .bind(&user.id)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(Invoice {
        id,
        invoice_number,
        vendor_name,
        amount,
        currency,
        due_date,
        status: "pending".to_string(),
        description,
        created_by: user.id,
        paid_at: None,
        created_at: now,
    })
}

#[tauri::command]
pub async fn get_invoices(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<Invoice>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query("SELECT * FROM invoices ORDER BY due_date DESC")
        .fetch_all(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let invoices = rows
        .into_iter()
        .map(|row| Invoice {
            id: row.try_get("id").unwrap(),
            invoice_number: row.try_get("invoice_number").unwrap(),
            vendor_name: row.try_get("vendor_name").unwrap(),
            amount: row.try_get("amount").unwrap(),
            currency: row.try_get("currency").unwrap(),
            due_date: row.try_get("due_date").unwrap(),
            status: row.try_get("status").unwrap(),
            description: row.try_get("description").ok(),
            created_by: row.try_get("created_by").unwrap(),
            paid_at: row.try_get("paid_at").ok(),
            created_at: row.try_get("created_at").unwrap(),
        })
        .collect();

    Ok(invoices)
}

#[tauri::command]
pub async fn mark_invoice_paid(
    invoice_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE invoices 
        SET status = 'paid', paid_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&now)
    .bind(&invoice_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

// ============================================
// FUND REQUESTS
// ============================================

#[derive(Serialize, Deserialize, Debug)]
pub struct FundRequest {
    pub id: String,
    pub request_number: String,
    pub requested_by: String,
    pub department_id: Option<String>,
    pub amount: f64,
    pub currency: String,
    pub purpose: String,
    pub justification: Option<String>,
    pub budget_id: Option<String>,
    pub status: String,
    pub approved_by_manager: Option<String>,
    pub approved_by_finance: Option<String>,
    pub rejected_by: Option<String>,
    pub rejection_reason: Option<String>,
    pub disbursed_at: Option<String>,
    pub created_at: String,
}

#[tauri::command]
pub async fn create_fund_request(
    department_id: Option<String>,
    amount: f64,
    currency: Option<String>,
    purpose: String,
    justification: Option<String>,
    budget_id: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<FundRequest, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let id = Uuid::new_v4().to_string();
    let request_number = format!("FR-{}", chrono::Utc::now().format("%Y%m%d-%H%M%S"));
    let now = chrono::Utc::now().to_rfc3339();
    let currency = currency.unwrap_or_else(|| "USD".to_string());

    sqlx::query(
        r#"
        INSERT INTO fund_requests (
            id, request_number, requested_by, department_id, amount,
            currency, purpose, justification, budget_id, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
        "#,
    )
    .bind(&id)
    .bind(&request_number)
    .bind(&user.id)
    .bind(&department_id)
    .bind(amount)
    .bind(&currency)
    .bind(&purpose)
    .bind(&justification)
    .bind(&budget_id)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(FundRequest {
        id,
        request_number,
        requested_by: user.id,
        department_id,
        amount,
        currency,
        purpose,
        justification,
        budget_id,
        status: "pending".to_string(),
        approved_by_manager: None,
        approved_by_finance: None,
        rejected_by: None,
        rejection_reason: None,
        disbursed_at: None,
        created_at: now,
    })
}

#[tauri::command]
pub async fn get_fund_requests(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<FundRequest>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query("SELECT * FROM fund_requests ORDER BY created_at DESC")
        .fetch_all(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let requests = rows
        .into_iter()
        .map(|row| FundRequest {
            id: row.try_get("id").unwrap(),
            request_number: row.try_get("request_number").unwrap(),
            requested_by: row.try_get("requested_by").unwrap(),
            department_id: row.try_get("department_id").ok(),
            amount: row.try_get("amount").unwrap(),
            currency: row.try_get("currency").unwrap_or_else(|_| "USD".to_string()),
            purpose: row.try_get("purpose").unwrap(),
            justification: row.try_get("justification").ok(),
            budget_id: row.try_get("budget_id").ok(),
            status: row.try_get("status").unwrap(),
            approved_by_manager: row.try_get("approved_by_manager").ok(),
            approved_by_finance: row.try_get("approved_by_finance").ok(),
            rejected_by: row.try_get("rejected_by").ok(),
            rejection_reason: row.try_get("rejection_reason").ok(),
            disbursed_at: row.try_get("disbursed_at").ok(),
            created_at: row.try_get("created_at").unwrap(),
        })
        .collect();

    Ok(requests)
}

#[tauri::command]
pub async fn approve_fund_request_manager(
    request_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    sqlx::query(
        r#"
        UPDATE fund_requests 
        SET status = 'manager_approved', approved_by_manager = ?
        WHERE id = ?
        "#,
    )
    .bind(&user.id)
    .bind(&request_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn approve_fund_request_finance(
    request_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    sqlx::query(
        r#"
        UPDATE fund_requests 
        SET status = 'approved', approved_by_finance = ?
        WHERE id = ?
        "#,
    )
    .bind(&user.id)
    .bind(&request_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    // ✅ CONVERT BUDGET HOLD TO SPENT
    crate::budget_controls::convert_hold_to_spent(
        "fund_request",
        &request_id,
        &db.pool
    )
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn reject_fund_request(
    request_id: String,
    reason: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    sqlx::query(
        r#"
        UPDATE fund_requests 
        SET status = 'rejected', rejected_by = ?, rejection_reason = ?
        WHERE id = ?
        "#,
    )
    .bind(&user.id)
    .bind(&reason)
    .bind(&request_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    // ✅ RELEASE BUDGET HOLD (rejection frees up budget)
    let hold_id = sqlx::query_scalar::<_, String>(
        "SELECT id FROM budget_holds WHERE reference_type = 'fund_request' AND reference_id = ? AND status = 'held'"
    )
    .bind(&request_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    if let Some(hold_id) = hold_id {
        crate::budget_controls::release_budget_hold(&hold_id, &db.pool)
            .await
            .map_err(|e| e.to_string())?;
    }

    Ok(())
}

// ============================================
// PAYMENTS
// ============================================

#[derive(Serialize, Deserialize, Debug)]
pub struct Payment {
    pub id: String,
    pub payment_number: String,
    pub payment_type: String,
    pub reference_id: Option<String>,
    pub payee_name: String,
    pub amount: f64,
    pub currency: String,
    pub payment_method: String,
    pub bank_account: Option<String>,
    pub status: String,
    pub approved_by: Option<String>,
    pub processed_by: Option<String>,
    pub transaction_id: Option<String>,
    pub scheduled_date: Option<String>,
    pub completed_at: Option<String>,
    pub created_at: String,
}

#[tauri::command]
pub async fn create_payment(
    payment_type: String,
    reference_id: Option<String>,
    payee_name: String,
    amount: f64,
    currency: Option<String>,
    payment_method: String,
    bank_account: Option<String>,
    scheduled_date: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Payment, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let id = Uuid::new_v4().to_string();
    let payment_number = format!("PAY-{}", chrono::Utc::now().format("%Y%m%d-%H%M%S"));
    let now = chrono::Utc::now().to_rfc3339();
    let currency = currency.unwrap_or_else(|| "USD".to_string());

    sqlx::query(
        r#"
        INSERT INTO payments (
            id, payment_number, payment_type, reference_id, payee_name,
            amount, currency, payment_method, bank_account, status,
            scheduled_date, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&payment_number)
    .bind(&payment_type)
    .bind(&reference_id)
    .bind(&payee_name)
    .bind(amount)
    .bind(&currency)
    .bind(&payment_method)
    .bind(&bank_account)
    .bind(&scheduled_date)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(Payment {
        id,
        payment_number,
        payment_type,
        reference_id,
        payee_name,
        amount,
        currency,
        payment_method,
        bank_account,
        status: "pending".to_string(),
        approved_by: None,
        processed_by: None,
        transaction_id: None,
        scheduled_date,
        completed_at: None,
        created_at: now,
    })
}

#[tauri::command]
pub async fn get_payments(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<Payment>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query("SELECT * FROM payments ORDER BY created_at DESC")
        .fetch_all(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let payments = rows
        .into_iter()
        .map(|row| Payment {
            id: row.try_get("id").unwrap(),
            payment_number: row.try_get("payment_number").unwrap(),
            payment_type: row.try_get("payment_type").unwrap(),
            reference_id: row.try_get("reference_id").ok(),
            payee_name: row.try_get("payee_name").unwrap(),
            amount: row.try_get("amount").unwrap(),
            currency: row.try_get("currency").unwrap_or_else(|_| "USD".to_string()),
            payment_method: row.try_get("payment_method").unwrap(),
            bank_account: row.try_get("bank_account").ok(),
            status: row.try_get("status").unwrap(),
            approved_by: row.try_get("approved_by").ok(),
            processed_by: row.try_get("processed_by").ok(),
            transaction_id: row.try_get("transaction_id").ok(),
            scheduled_date: row.try_get("scheduled_date").ok(),
            completed_at: row.try_get("completed_at").ok(),
            created_at: row.try_get("created_at").unwrap(),
        })
        .collect();

    Ok(payments)
}

#[tauri::command]
pub async fn approve_payment(
    payment_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // ✅ SOD CHECK: Prevent self-approval
    let context = serde_json::json!({
        "reference_id": payment_id.clone(),
        "reference_type": "payment"
    });
    
    if let Some(violation) = crate::sod::check_sod_violation(
        &user.id,
        "approve_payment",
        &context,
        &db.pool
    ).await.map_err(|e| e.to_string())? {
        return Err(format!("Segregation of Duties Violation: {}", violation.description));
    }

    sqlx::query(
        r#"
        UPDATE payments 
        SET status = 'approved', approved_by = ?
        WHERE id = ?
        "#,
    )
    .bind(&user.id)
    .bind(&payment_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn process_payment(
    payment_id: String,
    transaction_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // ✅ SOD CHECK: Prevent creator from processing own payment
    let context = serde_json::json!({
        "reference_id": payment_id.clone(),
        "reference_type": "payment"
    });
    
    if let Some(violation) = crate::sod::check_sod_violation(
        &user.id,
        "process_payment",
        &context,
        &db.pool
    ).await.map_err(|e| e.to_string())? {
        return Err(format!("Segregation of Duties Violation: {}", violation.description));
    }

    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE payments 
        SET status = 'completed', processed_by = ?, transaction_id = ?, completed_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&user.id)
    .bind(&transaction_id)
    .bind(&now)
    .bind(&payment_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

// ============================================
// BANK RECONCILIATION
// ============================================

#[derive(Serialize, Deserialize, Debug)]
pub struct BankReconciliation {
    pub id: String,
    pub bank_account: String,
    pub statement_date: String,
    pub statement_balance: f64,
    pub system_balance: f64,
    pub difference: f64,
    pub status: String,
    pub reconciled_by: Option<String>,
    pub reconciled_at: Option<String>,
    pub notes: Option<String>,
    pub created_at: String,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct BankTransaction {
    pub id: String,
    pub reconciliation_id: Option<String>,
    pub transaction_date: String,
    pub description: String,
    pub amount: f64,
    pub transaction_type: String,
    pub reference_number: Option<String>,
    pub matched_payment_id: Option<String>,
    pub reconciled: bool,
    pub created_at: String,
}

#[tauri::command]
pub async fn create_bank_reconciliation(
    bank_account: String,
    statement_date: String,
    statement_balance: f64,
    system_balance: f64,
    notes: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<BankReconciliation, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();
    let difference = statement_balance - system_balance;

    sqlx::query(
        r#"
        INSERT INTO bank_reconciliations (
            id, bank_account, statement_date, statement_balance,
            system_balance, difference, status, notes, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&bank_account)
    .bind(&statement_date)
    .bind(statement_balance)
    .bind(system_balance)
    .bind(difference)
    .bind(&notes)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(BankReconciliation {
        id,
        bank_account,
        statement_date,
        statement_balance,
        system_balance,
        difference,
        status: "pending".to_string(),
        reconciled_by: None,
        reconciled_at: None,
        notes,
        created_at: now,
    })
}

#[tauri::command]
pub async fn get_bank_reconciliations(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<BankReconciliation>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query("SELECT * FROM bank_reconciliations ORDER BY statement_date DESC")
        .fetch_all(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let reconciliations = rows
        .into_iter()
        .map(|row| BankReconciliation {
            id: row.try_get("id").unwrap(),
            bank_account: row.try_get("bank_account").unwrap(),
            statement_date: row.try_get("statement_date").unwrap(),
            statement_balance: row.try_get("statement_balance").unwrap(),
            system_balance: row.try_get("system_balance").unwrap(),
            difference: row.try_get("difference").unwrap(),
            status: row.try_get("status").unwrap(),
            reconciled_by: row.try_get("reconciled_by").ok(),
            reconciled_at: row.try_get("reconciled_at").ok(),
            notes: row.try_get("notes").ok(),
            created_at: row.try_get("created_at").unwrap(),
        })
        .collect();

    Ok(reconciliations)
}

#[tauri::command]
pub async fn add_bank_transaction(
    reconciliation_id: Option<String>,
    transaction_date: String,
    description: String,
    amount: f64,
    transaction_type: String,
    reference_number: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<BankTransaction, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO bank_transactions (
            id, reconciliation_id, transaction_date, description,
            amount, transaction_type, reference_number, reconciled, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
        "#,
    )
    .bind(&id)
    .bind(&reconciliation_id)
    .bind(&transaction_date)
    .bind(&description)
    .bind(amount)
    .bind(&transaction_type)
    .bind(&reference_number)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(BankTransaction {
        id,
        reconciliation_id,
        transaction_date,
        description,
        amount,
        transaction_type,
        reference_number,
        matched_payment_id: None,
        reconciled: false,
        created_at: now,
    })
}

#[tauri::command]
pub async fn match_bank_transaction(
    transaction_id: String,
    payment_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    sqlx::query(
        r#"
        UPDATE bank_transactions 
        SET matched_payment_id = ?, reconciled = 1
        WHERE id = ?
        "#,
    )
    .bind(&payment_id)
    .bind(&transaction_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn complete_bank_reconciliation(
    reconciliation_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE bank_reconciliations 
        SET status = 'reconciled', reconciled_by = ?, reconciled_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&user.id)
    .bind(&now)
    .bind(&reconciliation_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}
