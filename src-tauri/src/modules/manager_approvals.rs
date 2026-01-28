use serde::{Deserialize, Serialize};
use sqlx::{Pool, Row, Sqlite};
use tauri::State;
use uuid::Uuid;

use crate::middleware::validate_session;
use crate::AppState;

#[derive(Serialize, Deserialize, Clone)]
pub struct ManagerApproval {
    pub id: String,
    pub request_id: String,
    pub request_type: String,
    pub requester_id: String,
    pub requester_email: String,
    pub manager_id: String,
    pub status: String,
    pub comments: Option<String>,
    pub approved_at: Option<String>,
    pub created_at: String,
}

/// Get pending manager approvals for current user
#[tauri::command]
pub async fn get_my_manager_approvals(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<ManagerApproval>, String> {
    let db = state.db.lock().await;

    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT ma.id, ma.request_id, ma.request_type, ma.requester_id, u.email as requester_email,
               ma.manager_id, ma.status, ma.comments, ma.approved_at, ma.created_at
        FROM manager_approvals ma
        INNER JOIN users u ON ma.requester_id = u.id
        WHERE ma.manager_id = ? AND ma.status = 'pending'
        ORDER BY ma.created_at DESC
        "#,
    )
    .bind(&user.id)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch approvals: {}", e))?;

    let approvals = rows
        .iter()
        .map(|row| ManagerApproval {
            id: row.get("id"),
            request_id: row.get("request_id"),
            request_type: row.get("request_type"),
            requester_id: row.get("requester_id"),
            requester_email: row.get("requester_email"),
            manager_id: row.get("manager_id"),
            status: row.get("status"),
            comments: row.get("comments"),
            approved_at: row.get("approved_at"),
            created_at: row.get("created_at"),
        })
        .collect();

    Ok(approvals)
}

/// Manager approves a request
#[tauri::command]
pub async fn manager_approve_request(
    token: String,
    approval_id: String,
    comments: Option<String>,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;

    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    // Update manager approval
    sqlx::query(
        r#"
        UPDATE manager_approvals
        SET status = 'approved', comments = ?, approved_at = ?
        WHERE id = ? AND manager_id = ?
        "#,
    )
    .bind(&comments)
    .bind(&now)
    .bind(&approval_id)
    .bind(&user.id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to approve: {}", e))?;

    // Get requester details for email notification
    let requester = sqlx::query(
        r#"
        SELECT u.email, u.full_name, ma.request_type, ma.request_description
        FROM manager_approvals ma
        JOIN users u ON ma.requester_id = u.id
        WHERE ma.id = ?
        "#,
    )
    .bind(&approval_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch requester: {}", e))?;

    // Check if escalation is needed
    let escalation = determine_escalation(&approval_id, &db.pool).await?;
    
    let (final_status, next_step_message) = if let Some((next_approver_id, next_approver_role)) = escalation {
        // Create escalated approval
        create_escalated_approval(&approval_id, &next_approver_id, &next_approver_role, &db.pool).await?;
        ("escalated", format!("Escalated to {} for approval", next_approver_role))
    } else {
        ("approved", "Request has been approved and is now being processed".to_string())
    };

    // Send email notification to requester
    if let Some(req) = requester {
        if let Ok(email_service) = crate::notifications::EmailService::from_env() {
            let requester_email: String = req.try_get("email").unwrap_or_default();
            let requester_name: String = req.try_get("full_name").unwrap_or_default();
            let request_type: String = req.try_get("request_type").unwrap_or_default();
            let request_desc: String = req.try_get("request_description").unwrap_or_default();

            let (header_color, header_icon, header_text) = if final_status == "escalated" {
                ("#f59e0b", "⏫", "Request Approved - Escalated")
            } else {
                ("#059669", "✅", "Request Approved")
            };

            let subject = if final_status == "escalated" {
                format!("Request Approved (Pending Next Level): {}", request_type)
            } else {
                format!("Request Approved: {}", request_type)
            };

            let html_body = format!(
                r#"
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background-color: {}; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }}
        .content {{ background-color: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }}
        .info-box {{ background-color: white; border: 1px solid #e5e7eb; padding: 15px; margin: 15px 0; border-radius: 6px; }}
        .success {{ background-color: #d1fae5; border-left: 4px solid #059669; padding: 12px; margin: 20px 0; }}
        .escalation {{ background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px; margin: 20px 0; }}
        .footer {{ text-align: center; color: #6b7280; font-size: 12px; margin-top: 30px; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>{} {}</h1>
        </div>
        <div class="content">
            <p>Hello {},</p>
            
            <p>Your request has been approved by your manager.</p>
            
            <div class="info-box">
                <p><strong>Request Type:</strong> {}</p>
                <p><strong>Description:</strong> {}</p>
                <p><strong>Manager Comments:</strong> {}</p>
                <p><strong>Approved At:</strong> {}</p>
            </div>
            
            <div class="{}">
                {}
            </div>
        </div>
        <div class="footer">
            <p>This is an automated message from UOP Platform.</p>
        </div>
    </div>
</body>
</html>
"#,
                header_color,
                header_icon,
                header_text,
                requester_name,
                request_type,
                request_desc,
                comments.as_ref().unwrap_or(&"None".to_string()),
                chrono::Utc::now().format("%B %d, %Y at %H:%M UTC"),
                if final_status == "escalated" { "escalation" } else { "success" },
                next_step_message
            );

            email_service
                .send_email(&requester_email, Some(&requester_name), &subject, &html_body, None)
                .await
                .ok(); // Don't fail approval if email fails
        }
    }

    Ok(())
}

/// Manager rejects a request
#[tauri::command]
pub async fn manager_reject_request(
    token: String,
    approval_id: String,
    comments: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;

    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    // Update manager approval
    sqlx::query(
        r#"
        UPDATE manager_approvals
        SET status = 'rejected', comments = ?, approved_at = ?
        WHERE id = ? AND manager_id = ?
        "#,
    )
    .bind(&comments)
    .bind(&now)
    .bind(&approval_id)
    .bind(&user.id)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to reject: {}", e))?;

    // Get requester details for email notification
    let requester = sqlx::query(
        r#"
        SELECT u.email, u.full_name, ma.request_type, ma.request_description
        FROM manager_approvals ma
        JOIN users u ON ma.requester_id = u.id
        WHERE ma.id = ?
        "#,
    )
    .bind(&approval_id)
    .fetch_optional(&db.pool)
    .await
    .map_err(|e| format!("Failed to fetch requester: {}", e))?;

    // Send email notification to requester
    if let Some(req) = requester {
        if let Ok(email_service) = crate::notifications::EmailService::from_env() {
            let requester_email: String = req.try_get("email").unwrap_or_default();
            let requester_name: String = req.try_get("full_name").unwrap_or_default();
            let request_type: String = req.try_get("request_type").unwrap_or_default();
            let request_desc: String = req.try_get("request_description").unwrap_or_default();

            let subject = format!("Request Rejected: {}", request_type);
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
            <h1>❌ Request Rejected</h1>
        </div>
        <div class="content">
            <p>Hello {},</p>
            
            <p>Your request has been rejected by your manager.</p>
            
            <div class="info-box">
                <p><strong>Request Type:</strong> {}</p>
                <p><strong>Description:</strong> {}</p>
                <p><strong>Manager Comments:</strong> {}</p>
                <p><strong>Rejected At:</strong> {}</p>
            </div>
            
            <div class="warning">
                Please review the manager's comments and contact them if you have questions.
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
                request_type,
                request_desc,
                comments,
                chrono::Utc::now().format("%B %d, %Y at %H:%M UTC")
            );

            email_service
                .send_email(&requester_email, Some(&requester_name), &subject, &html_body, None)
                .await
                .ok(); // Don't fail rejection if email fails
        }
    }

    Ok(())
}

/// Assign manager to user
#[tauri::command]
pub async fn assign_manager_to_user(
    admin_token: String,
    user_id: String,
    manager_id: String,
    effective_from: Option<String>,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;

    crate::middleware::require_admin(&admin_token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let effective = effective_from.unwrap_or_else(|| chrono::Utc::now().to_rfc3339());
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO user_managers (user_id, manager_id, effective_from, created_at)
        VALUES (?, ?, ?, ?)
        "#,
    )
    .bind(&user_id)
    .bind(&manager_id)
    .bind(&effective)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| format!("Failed to assign manager: {}", e))?;

    Ok(())
}

/// Get user's current manager
pub async fn get_user_manager(
    user_id: &str,
    pool: &Pool<Sqlite>,
) -> Result<Option<String>, String> {
    let row = sqlx::query(
        r#"
        SELECT manager_id
        FROM user_managers
        WHERE user_id = ? AND effective_from <= datetime('now') AND (effective_to IS NULL OR effective_to > datetime('now'))
        ORDER BY effective_from DESC
        LIMIT 1
        "#,
    )
    .bind(user_id)
    .fetch_optional(pool)
    .await
    .map_err(|e| format!("Database error: {}", e))?;

    Ok(row.map(|r| r.get("manager_id")))
}

// ============================================
// MULTI-STAGE APPROVAL & ESCALATION LOGIC
// ============================================

/// Get organizational role holder (CFO, CEO, HR Manager, etc.)
async fn get_role_holder(
    role_id: &str,
    pool: &Pool<Sqlite>,
) -> Result<Option<String>, String> {
    let row = sqlx::query(
        r#"
        SELECT user_id
        FROM organization_role_holders
        WHERE role_id = ? AND active = 1 AND is_primary = 1
        ORDER BY assigned_at DESC
        LIMIT 1
        "#,
    )
    .bind(role_id)
    .fetch_optional(pool)
    .await
    .map_err(|e| format!("Database error: {}", e))?;

    Ok(row.map(|r| r.get("user_id")))
}

/// Determine if approval needs escalation and to whom
async fn determine_escalation(
    approval_id: &str,
    pool: &Pool<Sqlite>,
) -> Result<Option<(String, String)>, String> {
    // Get approval details
    let row = sqlx::query(
        r#"
        SELECT request_type, request_description, ma.request_amount
        FROM manager_approvals ma
        WHERE ma.id = ?
        "#,
    )
    .bind(approval_id)
    .fetch_optional(pool)
    .await
    .map_err(|e| format!("Failed to fetch approval: {}", e))?
    .ok_or_else(|| "Approval not found".to_string())?;

    let request_type: String = row.get("request_type");
    let request_amount: Option<f64> = row.try_get("request_amount").ok();

    // Determine next approver based on type and amount
    match request_type.as_str() {
        "expense" | "fund_request" | "payment" => {
            if let Some(amount) = request_amount {
                if amount > 100000.0 {
                    // Over $100K → needs CEO approval
                    if let Some(ceo_id) = get_role_holder("ceo", pool).await? {
                        return Ok(Some((ceo_id, "CEO".to_string())));
                    }
                } else if amount > 50000.0 {
                    // Over $50K → needs CFO approval
                    if let Some(cfo_id) = get_role_holder("cfo", pool).await? {
                        return Ok(Some((cfo_id, "CFO".to_string())));
                    }
                }
            }
            Ok(None) // No escalation needed
        }
        "leave" => {
            // Leave requests need HR Manager approval after manager
            if let Some(hr_manager_id) = get_role_holder("hr_manager", pool).await? {
                return Ok(Some((hr_manager_id, "HR Manager".to_string())));
            }
            Ok(None)
        }
        "contract" | "legal_review" => {
            // Legal matters need Legal Counsel approval
            if let Some(legal_id) = get_role_holder("legal_counsel", pool).await? {
                return Ok(Some((legal_id, "Legal Counsel".to_string())));
            }
            Ok(None)
        }
        "process_improvement" | "operational_change" => {
            // Operations needs Operations Manager approval
            if let Some(ops_manager_id) = get_role_holder("operations_manager", pool).await? {
                return Ok(Some((ops_manager_id, "Operations Manager".to_string())));
            }
            Ok(None)
        }
        "marketing_campaign" => {
            if let Some(amount) = request_amount {
                if amount > 10000.0 {
                    // Marketing campaigns > $10K need Marketing Manager approval
                    if let Some(marketing_manager_id) = get_role_holder("marketing_manager", pool).await? {
                        return Ok(Some((marketing_manager_id, "Marketing Manager".to_string())));
                    }
                }
            }
            Ok(None)
        }
        _ => Ok(None), // No escalation for other types
    }
}

/// Create escalated approval request
async fn create_escalated_approval(
    original_approval_id: &str,
    next_approver_id: &str,
    next_approver_role: &str,
    pool: &Pool<Sqlite>,
) -> Result<String, String> {
    // Get original approval details
    let row = sqlx::query(
        r#"
        SELECT request_id, request_type, requester_id, request_description, request_amount
        FROM manager_approvals
        WHERE id = ?
        "#,
    )
    .bind(original_approval_id)
    .fetch_one(pool)
    .await
    .map_err(|e| format!("Failed to fetch approval: {}", e))?;

    let request_id: String = row.get("request_id");
    let request_type: String = row.get("request_type");
    let requester_id: String = row.get("requester_id");
    let request_description: String = row.get("request_description");
    let request_amount: Option<f64> = row.try_get("request_amount").ok();

    // Create new approval for next level
    let new_approval_id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO manager_approvals (
            id, request_id, request_type, requester_id, 
            manager_id, request_description, request_amount, 
            status, created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)
        "#,
    )
    .bind(&new_approval_id)
    .bind(&request_id)
    .bind(&format!("{} ({})", request_type, next_approver_role))
    .bind(&requester_id)
    .bind(next_approver_id)
    .bind(&request_description)
    .bind(request_amount)
    .bind(&now)
    .execute(pool)
    .await
    .map_err(|e| format!("Failed to create escalated approval: {}", e))?;

    // Send notification to next approver
    if let Ok(email_service) = crate::notifications::EmailService::from_env() {
        // Get next approver details
        let approver = sqlx::query(
            "SELECT email, full_name FROM users WHERE id = ?"
        )
        .bind(next_approver_id)
        .fetch_optional(pool)
        .await
        .ok()
        .flatten();

        // Get requester details
        let requester = sqlx::query(
            "SELECT email, full_name FROM users WHERE id = ?"
        )
        .bind(&requester_id)
        .fetch_optional(pool)
        .await
        .ok()
        .flatten();

        if let (Some(approver_row), Some(requester_row)) = (approver, requester) {
            let approver_email: String = approver_row.get("email");
            let approver_name: String = approver_row.get("full_name");
            let requester_name: String = requester_row.get("full_name");

            let amount_str = if let Some(amt) = request_amount {
                format!(" (${:.2})", amt)
            } else {
                String::new()
            };

            let subject = format!("{} Approval Required: {}", next_approver_role, request_type);
            let html_body = format!(
                r#"
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background-color: #f59e0b; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }}
        .content {{ background-color: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }}
        .info-box {{ background-color: white; border: 1px solid #e5e7eb; padding: 15px; margin: 15px 0; border-radius: 6px; }}
        .highlight {{ background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px; margin: 20px 0; }}
        .footer {{ text-align: center; color: #6b7280; font-size: 12px; margin-top: 30px; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🔔 Escalated Approval Required</h1>
        </div>
        <div class="content">
            <p>Hello {},</p>
            
            <p>A request has been approved by the manager and escalated to you for {} approval.</p>
            
            <div class="info-box">
                <p><strong>Request Type:</strong> {}{}</p>
                <p><strong>Requested By:</strong> {}</p>
                <p><strong>Description:</strong> {}</p>
                <p><strong>Previous Level:</strong> Manager (Approved)</p>
                <p><strong>Your Action Required:</strong> {} Approval</p>
            </div>
            
            <div class="highlight">
                ⚠️ This request requires your approval due to its type or amount. Please open the UOP Platform desktop application to review and approve/reject.
            </div>
            
            <p><strong>To review:</strong></p>
            <ol>
                <li>Open UOP Platform desktop app</li>
                <li>Navigate to <strong>My Tasks</strong> or <strong>Approvals</strong></li>
                <li>Review the request details</li>
                <li>Approve or reject with comments</li>
            </ol>
        </div>
        <div class="footer">
            <p>This is an automated message from UOP Platform.</p>
        </div>
    </div>
</body>
</html>
"#,
                approver_name,
                next_approver_role,
                request_type,
                amount_str,
                requester_name,
                request_description,
                next_approver_role
            );

            email_service
                .send_email(&approver_email, Some(&approver_name), &subject, &html_body, None)
                .await
                .ok();
        }
    }

    Ok(new_approval_id)
}
