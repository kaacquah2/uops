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
pub struct JobPosting {
    pub id: String,
    pub title: String,
    pub description: String,
    pub department_id: Option<String>,
    pub requirements: Option<String>,
    pub salary_range: Option<String>,
    pub location: Option<String>,
    pub employment_type: String,
    pub status: String,
    pub posted_by: String,
    pub posted_at: String,
    pub closed_at: Option<String>,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct JobApplication {
    pub id: String,
    pub job_posting_id: String,
    pub applicant_name: String,
    pub applicant_email: String,
    pub applicant_phone: Option<String>,
    pub resume_url: Option<String>,
    pub cover_letter: Option<String>,
    pub status: String,
    pub applied_at: String,
    pub reviewed_by: Option<String>,
    pub notes: Option<String>,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct EmployeeRecord {
    pub id: String,
    pub user_id: String,
    pub employee_id: Option<String>,
    pub hire_date: String,
    pub position: String,
    pub salary: Option<f64>,
    pub manager_id: Option<String>,
    pub emergency_contact: Option<String>,
    pub emergency_phone: Option<String>,
    pub status: String,
    pub termination_date: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct PerformanceReview {
    pub id: String,
    pub employee_id: String,
    pub reviewer_id: String,
    pub review_period: String,
    pub rating: Option<i32>,
    pub strengths: Option<String>,
    pub improvements: Option<String>,
    pub goals: Option<String>,
    pub comments: Option<String>,
    pub status: String,
    pub created_at: String,
    pub submitted_at: Option<String>,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct LeaveRequest {
    pub id: String,
    pub employee_id: String,
    pub leave_type: String,
    pub start_date: String,
    pub end_date: String,
    pub days_count: f64,
    pub reason: Option<String>,
    pub is_paid: bool,
    pub status: String,
    pub approved_by_manager: Option<String>,
    pub manager_approved_at: Option<String>,
    pub approved_by_hr: Option<String>,
    pub hr_approved_at: Option<String>,
    pub approved_by_finance: Option<String>,
    pub finance_approved_at: Option<String>,
    pub rejected_by: Option<String>,
    pub rejection_reason: Option<String>,
    pub created_at: String,
}

// ============================================
// JOB POSTINGS
// ============================================

#[tauri::command]
pub async fn create_job_posting(
    title: String,
    description: String,
    department_id: Option<String>,
    requirements: Option<String>,
    salary_range: Option<String>,
    location: Option<String>,
    employment_type: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<JobPosting, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO job_postings (
            id, title, description, department_id, requirements, 
            salary_range, location, employment_type, status, posted_by, posted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&title)
    .bind(&description)
    .bind(&department_id)
    .bind(&requirements)
    .bind(&salary_range)
    .bind(&location)
    .bind(&employment_type)
    .bind(&user.id)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(JobPosting {
        id,
        title,
        description,
        department_id,
        requirements,
        salary_range,
        location,
        employment_type,
        status: "open".to_string(),
        posted_by: user.id,
        posted_at: now,
        closed_at: None,
    })
}

#[tauri::command]
pub async fn get_job_postings(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<JobPosting>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query("SELECT * FROM job_postings ORDER BY posted_at DESC")
        .fetch_all(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let postings = rows
        .into_iter()
        .map(|row| JobPosting {
            id: row.try_get("id").unwrap(),
            title: row.try_get("title").unwrap(),
            description: row.try_get("description").unwrap(),
            department_id: row.try_get("department_id").ok(),
            requirements: row.try_get("requirements").ok(),
            salary_range: row.try_get("salary_range").ok(),
            location: row.try_get("location").ok(),
            employment_type: row.try_get("employment_type").unwrap(),
            status: row.try_get("status").unwrap(),
            posted_by: row.try_get("posted_by").unwrap(),
            posted_at: row.try_get("posted_at").unwrap(),
            closed_at: row.try_get("closed_at").ok(),
        })
        .collect();

    Ok(postings)
}

// ============================================
// LEAVE REQUESTS
// ============================================

#[tauri::command]
pub async fn create_leave_request(
    leave_type: String,
    start_date: String,
    end_date: String,
    days_count: f64,
    reason: Option<String>,
    is_paid: Option<bool>,
    token: String,
    state: State<'_, AppState>,
) -> Result<LeaveRequest, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();
    let is_paid = is_paid.unwrap_or(true);

    sqlx::query(
        r#"
        INSERT INTO leave_requests (
            id, employee_id, leave_type, start_date, end_date, 
            days_count, reason, is_paid, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
        "#,
    )
    .bind(&id)
    .bind(&user.id)
    .bind(&leave_type)
    .bind(&start_date)
    .bind(&end_date)
    .bind(days_count)
    .bind(&reason)
    .bind(is_paid as i32)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(LeaveRequest {
        id,
        employee_id: user.id,
        leave_type,
        start_date,
        end_date,
        days_count,
        reason,
        is_paid,
        status: "pending".to_string(),
        approved_by_manager: None,
        manager_approved_at: None,
        approved_by_hr: None,
        hr_approved_at: None,
        approved_by_finance: None,
        finance_approved_at: None,
        rejected_by: None,
        rejection_reason: None,
        created_at: now,
    })
}

#[tauri::command]
pub async fn get_leave_requests(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<LeaveRequest>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query("SELECT * FROM leave_requests ORDER BY created_at DESC")
        .fetch_all(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let requests = rows
        .into_iter()
        .map(|row| LeaveRequest {
            id: row.try_get("id").unwrap(),
            employee_id: row.try_get("employee_id").unwrap(),
            leave_type: row.try_get("leave_type").unwrap(),
            start_date: row.try_get("start_date").unwrap(),
            end_date: row.try_get("end_date").unwrap(),
            days_count: row.try_get("days_count").unwrap(),
            reason: row.try_get("reason").ok(),
            is_paid: row.try_get::<i32, _>("is_paid").unwrap_or(1) == 1,
            status: row.try_get("status").unwrap(),
            approved_by_manager: row.try_get("approved_by_manager").ok(),
            manager_approved_at: row.try_get("manager_approved_at").ok(),
            approved_by_hr: row.try_get("approved_by_hr").ok(),
            hr_approved_at: row.try_get("hr_approved_at").ok(),
            approved_by_finance: row.try_get("approved_by_finance").ok(),
            finance_approved_at: row.try_get("finance_approved_at").ok(),
            rejected_by: row.try_get("rejected_by").ok(),
            rejection_reason: row.try_get("rejection_reason").ok(),
            created_at: row.try_get("created_at").unwrap(),
        })
        .collect();

    Ok(requests)
}

// Multi-step approval workflow: Manager → HR → Finance (for paid leave)

#[tauri::command]
pub async fn approve_leave_by_manager(
    leave_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // ✅ SOD CHECK: Prevent self-approval
    let context = serde_json::json!({
        "reference_id": leave_id.clone(),
        "reference_type": "leave_request"
    });
    
    if let Some(violation) = crate::sod::check_sod_violation(
        &user.id,
        "approve_leave_by_manager",
        &context,
        &db.pool
    ).await.map_err(|e| e.to_string())? {
        return Err(format!("Segregation of Duties Violation: {}", violation.description));
    }

    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE leave_requests 
        SET status = 'manager_approved', approved_by_manager = ?, manager_approved_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&user.id)
    .bind(&now)
    .bind(&leave_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn approve_leave_by_hr(
    leave_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // ✅ SOD CHECK: Prevent self-approval
    let context = serde_json::json!({
        "reference_id": leave_id.clone(),
        "reference_type": "leave_request"
    });
    
    if let Some(violation) = crate::sod::check_sod_violation(
        &user.id,
        "approve_leave_by_hr",
        &context,
        &db.pool
    ).await.map_err(|e| e.to_string())? {
        return Err(format!("Segregation of Duties Violation: {}", violation.description));
    }

    let now = chrono::Utc::now().to_rfc3339();

    // Check if it's paid leave
    let row = sqlx::query("SELECT is_paid FROM leave_requests WHERE id = ?")
        .bind(&leave_id)
        .fetch_one(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let is_paid = row.try_get::<i32, _>("is_paid").unwrap_or(1) == 1;

    // If paid leave, move to finance approval; otherwise, approve directly
    let new_status = if is_paid {
        "hr_approved"
    } else {
        "approved"
    };

    sqlx::query(
        r#"
        UPDATE leave_requests 
        SET status = ?, approved_by_hr = ?, hr_approved_at = ?
        WHERE id = ?
        "#,
    )
    .bind(new_status)
    .bind(&user.id)
    .bind(&now)
    .bind(&leave_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn approve_leave_by_finance(
    leave_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // ✅ SOD CHECK: Prevent self-approval
    let context = serde_json::json!({
        "reference_id": leave_id.clone(),
        "reference_type": "leave_request"
    });
    
    if let Some(violation) = crate::sod::check_sod_violation(
        &user.id,
        "approve_leave_by_finance",
        &context,
        &db.pool
    ).await.map_err(|e| e.to_string())? {
        return Err(format!("Segregation of Duties Violation: {}", violation.description));
    }

    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE leave_requests 
        SET status = 'approved', approved_by_finance = ?, finance_approved_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&user.id)
    .bind(&now)
    .bind(&leave_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    // 📧 Send email notification to requester (Final approval - Finance)
    let leave_req = sqlx::query(
        r#"
        SELECT lr.start_date, lr.end_date, lr.days_count, lr.leave_type, lr.employee_id,
               u.email, u.full_name
        FROM leave_requests lr
        JOIN users u ON lr.employee_id = u.id
        WHERE lr.id = ?
        "#,
    )
    .bind(&leave_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    if let Some(req) = leave_req {
        if let Ok(email_service) = crate::notifications::EmailService::from_env() {
            let requester_email: String = req.try_get("email").unwrap_or_default();
            let requester_name: String = req.try_get("full_name").unwrap_or_default();
            let leave_type: String = req.try_get("leave_type").unwrap_or_default();
            let start_date: String = req.try_get("start_date").unwrap_or_default();
            let end_date: String = req.try_get("end_date").unwrap_or_default();
            let days_count: i32 = req.try_get("days_count").unwrap_or(0);

            let subject = "Leave Request Approved";
            let html_body = format!(
                r#"
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background-color: #059669; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }}
        .content {{ background-color: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }}
        .info-box {{ background-color: white; border: 1px solid #e5e7eb; padding: 15px; margin: 15px 0; border-radius: 6px; }}
        .success {{ background-color: #d1fae5; border-left: 4px solid #059669; padding: 12px; margin: 20px 0; }}
        .footer {{ text-align: center; color: #6b7280; font-size: 12px; margin-top: 30px; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>✅ Leave Request Approved</h1>
        </div>
        <div class="content">
            <p>Hello {},</p>
            
            <p>Your leave request has been fully approved!</p>
            
            <div class="info-box">
                <p><strong>Leave Type:</strong> {}</p>
                <p><strong>Start Date:</strong> {}</p>
                <p><strong>End Date:</strong> {}</p>
                <p><strong>Duration:</strong> {} day(s)</p>
                <p><strong>Final Approval By:</strong> Finance Department</p>
            </div>
            
            <div class="success">
                ✅ Your leave has been approved. Enjoy your time off!
            </div>
        </div>
        <div class="footer">
            <p>This is an automated message from UOP Platform.</p>
        </div>
    </div>
</body>
</html>
"#,
                requester_name,
                leave_type,
                start_date,
                end_date,
                days_count
            );

            email_service
                .send_email(&requester_email, Some(&requester_name), subject, &html_body, None)
                .await
                .ok();
        }
    }

    Ok(())
}

#[tauri::command]
pub async fn reject_leave_request(
    leave_id: String,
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
        UPDATE leave_requests 
        SET status = 'rejected', rejected_by = ?, rejection_reason = ?
        WHERE id = ?
        "#,
    )
    .bind(&user.id)
    .bind(&reason)
    .bind(&leave_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    // 📧 Send email notification to requester
    let leave_req = sqlx::query(
        r#"
        SELECT lr.start_date, lr.end_date, lr.days_count, lr.leave_type, lr.employee_id,
               u.email, u.full_name
        FROM leave_requests lr
        JOIN users u ON lr.employee_id = u.id
        WHERE lr.id = ?
        "#,
    )
    .bind(&leave_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    if let Some(req) = leave_req {
        if let Ok(email_service) = crate::notifications::EmailService::from_env() {
            let requester_email: String = req.try_get("email").unwrap_or_default();
            let requester_name: String = req.try_get("full_name").unwrap_or_default();
            let leave_type: String = req.try_get("leave_type").unwrap_or_default();
            let start_date: String = req.try_get("start_date").unwrap_or_default();
            let end_date: String = req.try_get("end_date").unwrap_or_default();

            let subject = "Leave Request Rejected";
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
        .warning {{ background-color: #fee2e2; border-left: 4px solid #dc2626; padding: 12px; margin: 20px 0; }}
        .footer {{ text-align: center; color: #6b7280; font-size: 12px; margin-top: 30px; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>❌ Leave Request Rejected</h1>
        </div>
        <div class="content">
            <p>Hello {},</p>
            
            <p>Your leave request has been rejected.</p>
            
            <div class="info-box">
                <p><strong>Leave Type:</strong> {}</p>
                <p><strong>Requested Period:</strong> {} to {}</p>
                <p><strong>Rejected By:</strong> {}</p>
                <p><strong>Reason:</strong></p>
                <p>{}</p>
            </div>
            
            <div class="warning">
                Please contact your manager or HR if you need clarification.
            </div>
        </div>
        <div class="footer">
            <p>This is an automated message from UOP Platform.</p>
        </div>
    </div>
</body>
</html>
"#,
                requester_name,
                leave_type,
                start_date,
                end_date,
                user.email,
                reason
            );

            email_service
                .send_email(&requester_email, Some(&requester_name), subject, &html_body, None)
                .await
                .ok();
        }
    }

    Ok(())
}

// Legacy compatibility - keep old approve function but map to manager approval
#[tauri::command]
pub async fn approve_leave_request(
    leave_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    approve_leave_by_manager(leave_id, token, state).await
}
