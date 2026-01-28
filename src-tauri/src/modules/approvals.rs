use serde::{Deserialize, Serialize};
use sqlx::{Pool, Row, Sqlite};
use tauri::State;
use uuid::Uuid;

use crate::middleware::validate_session;
use crate::permissions;
use crate::AppState;

// ============================================
// UNIFIED APPROVAL SYSTEM
// ============================================
// Connects all departments: HR, Finance, Legal, Operations, IT, Sales, Marketing

#[derive(Serialize, Deserialize, Debug)]
pub struct ApprovalRequest {
    pub id: String,
    pub request_type: String, // leave, expense, fund_request, contract, improvement, payment, etc.
    pub reference_id: String, // ID of the actual request (leave_id, expense_id, etc.)
    pub requester_id: String,
    pub department: String,
    pub amount: Option<f64>,
    pub description: String,
    pub current_approver: Option<String>,
    pub status: String, // pending, approved, rejected, escalated
    pub workflow_stage: String, // manager, hr, finance, executive, etc.
    pub approval_chain: String, // JSON array of approval steps
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct ApprovalHistory {
    pub id: String,
    pub approval_request_id: String,
    pub approver_id: String,
    pub approver_name: String,
    pub action: String, // approved, rejected, escalated, requested_changes
    pub comments: Option<String>,
    pub timestamp: String,
}

// Create approval request table (should be added to migration)
pub async fn init_approvals_table(pool: &Pool<Sqlite>) -> Result<(), String> {
    sqlx::query(
        r#"
        CREATE TABLE IF NOT EXISTS approval_requests (
            id TEXT PRIMARY KEY,
            request_type TEXT NOT NULL,
            reference_id TEXT NOT NULL,
            requester_id TEXT NOT NULL,
            department TEXT NOT NULL,
            amount REAL,
            description TEXT NOT NULL,
            current_approver TEXT,
            status TEXT DEFAULT 'pending',
            workflow_stage TEXT NOT NULL,
            approval_chain TEXT NOT NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (requester_id) REFERENCES users(id),
            FOREIGN KEY (current_approver) REFERENCES users(id)
        )
        "#,
    )
    .execute(pool)
    .await
    .map_err(|e| e.to_string())?;

    sqlx::query(
        r#"
        CREATE TABLE IF NOT EXISTS approval_history (
            id TEXT PRIMARY KEY,
            approval_request_id TEXT NOT NULL,
            approver_id TEXT NOT NULL,
            action TEXT NOT NULL,
            comments TEXT,
            timestamp TEXT NOT NULL,
            FOREIGN KEY (approval_request_id) REFERENCES approval_requests(id) ON DELETE CASCADE,
            FOREIGN KEY (approver_id) REFERENCES users(id)
        )
        "#,
    )
    .execute(pool)
    .await
    .map_err(|e| e.to_string())?;

    sqlx::query(
        r#"
        CREATE INDEX IF NOT EXISTS idx_approval_requests_status ON approval_requests(status);
        CREATE INDEX IF NOT EXISTS idx_approval_requests_approver ON approval_requests(current_approver);
        CREATE INDEX IF NOT EXISTS idx_approval_history_request ON approval_history(approval_request_id);
        "#,
    )
    .execute(pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

// ============================================
// APPROVER ASSIGNMENT LOGIC
// ============================================

/// Assign the next approver based on workflow stage
pub async fn assign_next_approver(
    workflow_stage: &str,
    department_id: &str,
    requester_id: &str,
    pool: &Pool<Sqlite>,
) -> Result<String, String> {
    match workflow_stage {
        "manager" => {
            // Look up requester's manager from employee_records
            let manager_id = sqlx::query_scalar::<_, String>(
                "SELECT manager_id FROM employee_records WHERE user_id = ?"
            )
            .bind(requester_id)
            .fetch_optional(pool)
            .await
            .map_err(|e| e.to_string())?;

            match manager_id {
                Some(id) if !id.is_empty() => Ok(id),
                _ => Err("Employee has no assigned manager. Please contact HR to assign a manager.".to_string()),
            }
        }
        "hr" => {
            // Get HR manager for department
            get_department_role_member(department_id, "hr_manager", pool).await
        }
        "finance" => {
            // Get finance manager (organization-wide)
            get_organization_role_member("finance_manager", pool).await
        }
        "executive" => {
            // Get executive approver
            get_organization_role_member("executive", pool).await
        }
        "legal" => {
            get_organization_role_member("legal_counsel", pool).await
        }
        "it_manager" => {
            get_organization_role_member("it_manager", pool).await
        }
        "marketing_manager" => {
            get_department_role_member(department_id, "marketing_manager", pool).await
        }
        "operations" => {
            get_organization_role_member("operations_manager", pool).await
        }
        _ => Err(format!("Unknown workflow stage: {}", workflow_stage)),
    }
}

/// Get a user with specific role in a department
async fn get_department_role_member(
    department_id: &str,
    role_id: &str,
    pool: &Pool<Sqlite>,
) -> Result<String, String> {
    // Try organization_role_holders first (new system)
    let user_id = sqlx::query_scalar::<_, String>(
        r#"
        SELECT user_id
        FROM organization_role_holders
        WHERE role_id = ? AND department_id = ? AND active = 1
        ORDER BY is_primary DESC
        LIMIT 1
        "#,
    )
    .bind(role_id)
    .bind(department_id)
    .fetch_optional(pool)
    .await
    .map_err(|e| e.to_string())?;

    if let Some(id) = user_id {
        return Ok(id);
    }

    // Fallback to user_roles table
    sqlx::query_scalar::<_, String>(
        r#"
        SELECT ur.user_id
        FROM user_roles ur
        INNER JOIN user_departments ud ON ur.user_id = ud.user_id
        WHERE ur.role_id = ? AND ud.department_id = ?
        LIMIT 1
        "#,
    )
    .bind(role_id)
    .bind(department_id)
    .fetch_optional(pool)
    .await
    .map_err(|e| e.to_string())?
    .ok_or(format!(
        "No {} found for department. Please contact admin to assign role holder.",
        role_id
    ))
}

/// Get a user with organization-wide role
async fn get_organization_role_member(
    role_id: &str,
    pool: &Pool<Sqlite>,
) -> Result<String, String> {
    // Try organization_role_holders first (new system)
    let user_id = sqlx::query_scalar::<_, String>(
        r#"
        SELECT user_id
        FROM organization_role_holders
        WHERE role_id = ? AND active = 1 AND department_id IS NULL
        ORDER BY is_primary DESC
        LIMIT 1
        "#,
    )
    .bind(role_id)
    .fetch_optional(pool)
    .await
    .map_err(|e| e.to_string())?;

    if let Some(id) = user_id {
        return Ok(id);
    }

    // Fallback to user_roles table
    sqlx::query_scalar::<_, String>(
        "SELECT user_id FROM user_roles WHERE role_id = ? LIMIT 1"
    )
    .bind(role_id)
    .fetch_optional(pool)
    .await
    .map_err(|e| e.to_string())?
    .ok_or(format!(
        "No {} found in organization. Please contact admin to assign role holder.",
        role_id
    ))
}

/// Check if user has the required role for a workflow stage
pub async fn user_has_stage_role(
    user_id: &str,
    workflow_stage: &str,
    pool: &Pool<Sqlite>,
) -> Result<bool, String> {
    // Get required role for this stage
    let required_role = match workflow_stage {
        "manager" => "manager",
        "hr" => "hr_manager",
        "finance" => "finance_manager",
        "executive" => "executive",
        "legal" => "legal_counsel",
        "it_manager" => "it_manager",
        "marketing_manager" => "marketing_manager",
        "operations" => "operations_manager",
        _ => return Ok(false),
    };

    // Check if user has the role
    permissions::has_role(user_id, required_role, pool).await.map_err(|e| e.to_string())
}

/// Log approver assignment for audit trail
async fn log_approver_assignment(
    approval_request_id: &str,
    workflow_stage: &str,
    assigned_approver_id: &str,
    assignment_reason: &str,
    assigned_by: Option<&str>,
    pool: &Pool<Sqlite>,
) -> Result<(), String> {
    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO approver_assignment_log (
            id, approval_request_id, workflow_stage, assigned_approver_id,
            assigned_by, assignment_reason, assigned_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(approval_request_id)
    .bind(workflow_stage)
    .bind(assigned_approver_id)
    .bind(assigned_by)
    .bind(assignment_reason)
    .bind(&now)
    .execute(pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

/// Queue notification for approval action
async fn queue_approval_notification(
    approval_request_id: &str,
    recipient_user_id: &str,
    notification_type: &str,
    pool: &Pool<Sqlite>,
) -> Result<(), String> {
    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO approval_notification_queue (
            id, approval_request_id, recipient_user_id, notification_type,
            sent, retry_count, created_at
        ) VALUES (?, ?, ?, ?, 0, 0, ?)
        "#,
    )
    .bind(&id)
    .bind(approval_request_id)
    .bind(recipient_user_id)
    .bind(notification_type)
    .bind(&now)
    .execute(pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}

// ============================================
// APPROVAL WORKFLOW LOGIC
// ============================================

/// Define approval chains for different request types
pub fn get_approval_chain(request_type: &str, is_paid: bool, amount: Option<f64>) -> Vec<String> {
    match request_type {
        "leave_request" => {
            if is_paid {
                vec![
                    "manager".to_string(),
                    "hr".to_string(),
                    "finance".to_string(),
                ]
            } else {
                vec!["manager".to_string(), "hr".to_string()]
            }
        }
        "expense_report" => {
            if let Some(amt) = amount {
                if amt > 1000.0 {
                    vec![
                        "manager".to_string(),
                        "finance".to_string(),
                        "executive".to_string(),
                    ]
                } else {
                    vec!["manager".to_string(), "finance".to_string()]
                }
            } else {
                vec!["manager".to_string(), "finance".to_string()]
            }
        }
        "fund_request" => {
            if let Some(amt) = amount {
                if amt > 10000.0 {
                    vec![
                        "manager".to_string(),
                        "finance".to_string(),
                        "executive".to_string(),
                    ]
                } else {
                    vec!["manager".to_string(), "finance".to_string()]
                }
            } else {
                vec!["manager".to_string(), "finance".to_string()]
            }
        }
        "contract" => vec![
            "legal".to_string(),
            "finance".to_string(),
            "executive".to_string(),
        ],
        "payment" => {
            if let Some(amt) = amount {
                if amt > 5000.0 {
                    vec!["finance".to_string(), "executive".to_string()]
                } else {
                    vec!["finance".to_string()]
                }
            } else {
                vec!["finance".to_string()]
            }
        }
        "process_improvement" => {
            vec!["manager".to_string(), "operations".to_string()]
        }
        "it_asset_purchase" => {
            if let Some(amt) = amount {
                if amt > 2000.0 {
                    vec![
                        "it_manager".to_string(),
                        "finance".to_string(),
                        "executive".to_string(),
                    ]
                } else {
                    vec!["it_manager".to_string(), "finance".to_string()]
                }
            } else {
                vec!["it_manager".to_string(), "finance".to_string()]
            }
        }
        "marketing_campaign" => {
            if let Some(amt) = amount {
                if amt > 10000.0 {
                    vec![
                        "marketing_manager".to_string(),
                        "finance".to_string(),
                        "executive".to_string(),
                    ]
                } else {
                    vec!["marketing_manager".to_string(), "finance".to_string()]
                }
            } else {
                vec!["marketing_manager".to_string()]
            }
        }
        _ => vec!["manager".to_string()],
    }
}

// ============================================
// APPROVAL COMMANDS
// ============================================

#[tauri::command]
pub async fn create_approval_request(
    request_type: String,
    reference_id: String,
    department: String,
    amount: Option<f64>,
    description: String,
    is_paid: bool,
    token: String,
    state: State<'_, AppState>,
) -> Result<ApprovalRequest, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Initialize table if not exists
    init_approvals_table(&db.pool).await?;

    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    // Get approval chain based on request type
    let chain = get_approval_chain(&request_type, is_paid, amount);
    let approval_chain_json = serde_json::to_string(&chain).unwrap();
    let workflow_stage = chain.first().cloned().unwrap_or_else(|| "manager".to_string());

    // ✅ ASSIGN CURRENT APPROVER based on workflow stage
    let current_approver = assign_next_approver(
        &workflow_stage,
        &department,
        &user.id,
        &db.pool
    ).await?;
    
    // Log the assignment
    log_approver_assignment(
        &id,
        &workflow_stage,
        &current_approver,
        "auto_workflow",
        None,
        &db.pool
    ).await?;

    sqlx::query(
        r#"
        INSERT INTO approval_requests (
            id, request_type, reference_id, requester_id, department,
            amount, description, current_approver, status, workflow_stage, approval_chain,
            created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&request_type)
    .bind(&reference_id)
    .bind(&user.id)
    .bind(&department)
    .bind(amount)
    .bind(&description)
    .bind(&current_approver)
    .bind(&workflow_stage)
    .bind(&approval_chain_json)
    .bind(&now)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    // ✅ SEND NOTIFICATION TO ASSIGNED APPROVER
    queue_approval_notification(
        &id,
        &current_approver,
        "assigned",
        &db.pool
    ).await?;

    Ok(ApprovalRequest {
        id,
        request_type,
        reference_id,
        requester_id: user.id,
        department,
        amount,
        description,
        current_approver: Some(current_approver),
        status: "pending".to_string(),
        workflow_stage,
        approval_chain: approval_chain_json,
        created_at: now.clone(),
        updated_at: now,
    })
}

#[tauri::command]
pub async fn get_pending_approvals(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<ApprovalRequest>, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // ✅ FILTER: Only show approvals assigned to this user
    let rows = sqlx::query(
        r#"
        SELECT ar.*
        FROM approval_requests ar
        WHERE ar.status = 'pending' 
          AND ar.current_approver = ?
        ORDER BY ar.created_at DESC
        "#,
    )
    .bind(&user.id)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    let requests = rows
        .into_iter()
        .map(|row| ApprovalRequest {
            id: row.try_get("id").unwrap(),
            request_type: row.try_get("request_type").unwrap(),
            reference_id: row.try_get("reference_id").unwrap(),
            requester_id: row.try_get("requester_id").unwrap(),
            department: row.try_get("department").unwrap(),
            amount: row.try_get("amount").ok(),
            description: row.try_get("description").unwrap(),
            current_approver: row.try_get("current_approver").ok(),
            status: row.try_get("status").unwrap(),
            workflow_stage: row.try_get("workflow_stage").unwrap(),
            approval_chain: row.try_get("approval_chain").unwrap(),
            created_at: row.try_get("created_at").unwrap(),
            updated_at: row.try_get("updated_at").unwrap(),
        })
        .collect();

    Ok(requests)
}

#[tauri::command]
pub async fn approve_request(
    approval_id: String,
    comments: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    // Get current approval request
    let row = sqlx::query("SELECT * FROM approval_requests WHERE id = ?")
        .bind(&approval_id)
        .fetch_one(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let current_approver: Option<String> = row.try_get("current_approver").ok();
    let requester_id: String = row.try_get("requester_id").unwrap();
    let department: String = row.try_get("department").unwrap();
    let _description: String = row.try_get("description").unwrap();
    let approval_chain_json: String = row.try_get("approval_chain").unwrap();
    let approval_chain: Vec<String> =
        serde_json::from_str(&approval_chain_json).unwrap_or_default();
    let workflow_stage: String = row.try_get("workflow_stage").unwrap();

    // ✅ VALIDATION 1: Is user the current approver?
    if current_approver != Some(user.id.clone()) {
        return Err(format!(
            "Authorization failed: You are not the assigned approver for this request. Current approver: {}",
            current_approver.unwrap_or_else(|| "None".to_string())
        ));
    }

    // ✅ VALIDATION 2: Does user have the correct role for this stage?
    if !user_has_stage_role(&user.id, &workflow_stage, &db.pool).await? {
        return Err(format!(
            "Role check failed: You don't have the required role to approve at the '{}' stage",
            workflow_stage
        ));
    }

    // Find current stage index
    let current_idx = approval_chain
        .iter()
        .position(|s| s == &workflow_stage)
        .unwrap_or(0);

    // Move to next stage or complete
    let (new_status, new_stage, next_approver) = if current_idx + 1 < approval_chain.len() {
        let next_stage = approval_chain[current_idx + 1].clone();
        
        // ✅ ASSIGN NEXT APPROVER
        let next_approver = assign_next_approver(
            &next_stage,
            &department,
            &requester_id,
            &db.pool
        ).await?;
        
        // Log the assignment
        log_approver_assignment(
            &approval_id,
            &next_stage,
            &next_approver,
            "auto_workflow",
            Some(&user.id),
            &db.pool
        ).await?;
        
        ("pending".to_string(), next_stage, Some(next_approver))
    } else {
        ("approved".to_string(), workflow_stage.clone(), None)
    };

    // Update approval request
    sqlx::query(
        r#"
        UPDATE approval_requests 
        SET status = ?, workflow_stage = ?, current_approver = ?, updated_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&new_status)
    .bind(&new_stage)
    .bind(&next_approver)
    .bind(&now)
    .bind(&approval_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    // Add to approval history
    let history_id = Uuid::new_v4().to_string();
    sqlx::query(
        r#"
        INSERT INTO approval_history (
            id, approval_request_id, approver_id, action, comments, timestamp
        ) VALUES (?, ?, ?, 'approved', ?, ?)
        "#,
    )
    .bind(&history_id)
    .bind(&approval_id)
    .bind(&user.id)
    .bind(&comments)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    // ✅ SEND NOTIFICATIONS
    if let Some(approver_id) = next_approver {
        // Notify next approver
        queue_approval_notification(
            &approval_id,
            &approver_id,
            "assigned",
            &db.pool
        ).await?;
    } else {
        // Final approval - notify requester
        queue_approval_notification(
            &approval_id,
            &requester_id,
            "approved",
            &db.pool
        ).await?;
    }

    Ok(())
}

#[tauri::command]
pub async fn reject_request(
    approval_id: String,
    reason: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    // Get current approval request for validation
    let row = sqlx::query("SELECT current_approver, requester_id, workflow_stage FROM approval_requests WHERE id = ?")
        .bind(&approval_id)
        .fetch_one(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let current_approver: Option<String> = row.try_get("current_approver").ok();
    let requester_id: String = row.try_get("requester_id").unwrap();
    let workflow_stage: String = row.try_get("workflow_stage").unwrap();

    // ✅ VALIDATION 1: Is user the current approver?
    if current_approver != Some(user.id.clone()) {
        return Err(format!(
            "Authorization failed: You are not the assigned approver for this request."
        ));
    }

    // ✅ VALIDATION 2: Does user have the correct role?
    if !user_has_stage_role(&user.id, &workflow_stage, &db.pool).await? {
        return Err(format!(
            "Role check failed: You don't have the required role to reject at the '{}' stage",
            workflow_stage
        ));
    }

    // Update approval request
    sqlx::query(
        r#"
        UPDATE approval_requests 
        SET status = 'rejected', updated_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&now)
    .bind(&approval_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    // Add to approval history
    let history_id = Uuid::new_v4().to_string();
    sqlx::query(
        r#"
        INSERT INTO approval_history (
            id, approval_request_id, approver_id, action, comments, timestamp
        ) VALUES (?, ?, ?, 'rejected', ?, ?)
        "#,
    )
    .bind(&history_id)
    .bind(&approval_id)
    .bind(&user.id)
    .bind(&reason)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    // ✅ NOTIFY REQUESTER of rejection
    queue_approval_notification(
        &approval_id,
        &requester_id,
        "rejected",
        &db.pool
    ).await?;

    Ok(())
}

#[tauri::command]
pub async fn get_approval_history(
    approval_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<ApprovalHistory>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT ah.*, u.email as approver_name
        FROM approval_history ah
        LEFT JOIN users u ON ah.approver_id = u.id
        WHERE ah.approval_request_id = ?
        ORDER BY ah.timestamp DESC
        "#,
    )
    .bind(&approval_id)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    let history = rows
        .into_iter()
        .map(|row| ApprovalHistory {
            id: row.try_get("id").unwrap(),
            approval_request_id: row.try_get("approval_request_id").unwrap(),
            approver_id: row.try_get("approver_id").unwrap(),
            approver_name: row.try_get("approver_name").unwrap_or_else(|_| "Unknown".to_string()),
            action: row.try_get("action").unwrap(),
            comments: row.try_get("comments").ok(),
            timestamp: row.try_get("timestamp").unwrap(),
        })
        .collect();

    Ok(history)
}

#[tauri::command]
pub async fn get_my_approval_requests(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<ApprovalRequest>, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query(
        r#"
        SELECT *
        FROM approval_requests
        WHERE requester_id = ?
        ORDER BY created_at DESC
        "#,
    )
    .bind(&user.id)
    .fetch_all(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    let requests = rows
        .into_iter()
        .map(|row| ApprovalRequest {
            id: row.try_get("id").unwrap(),
            request_type: row.try_get("request_type").unwrap(),
            reference_id: row.try_get("reference_id").unwrap(),
            requester_id: row.try_get("requester_id").unwrap(),
            department: row.try_get("department").unwrap(),
            amount: row.try_get("amount").ok(),
            description: row.try_get("description").unwrap(),
            current_approver: row.try_get("current_approver").ok(),
            status: row.try_get("status").unwrap(),
            workflow_stage: row.try_get("workflow_stage").unwrap(),
            approval_chain: row.try_get("approval_chain").unwrap(),
            created_at: row.try_get("created_at").unwrap(),
            updated_at: row.try_get("updated_at").unwrap(),
        })
        .collect();

    Ok(requests)
}
