// Leave Management Background Jobs

use sqlx::{Pool, Sqlite, Row};
use chrono::{Utc, Duration};
use crate::notifications::NotificationService;

/// Job 1: Activate scheduled leave that starts today
pub async fn activate_scheduled_leave(pool: &Pool<Sqlite>) -> Result<(), String> {
    let today = Utc::now().format("%Y-%m-%d").to_string();
    
    // Find all scheduled leave requests that should start today
    let rows = sqlx::query(
        r#"
        SELECT id, employee_id, leave_type, start_date, end_date, days_count
        FROM leave_requests
        WHERE status = 'scheduled'
          AND DATE(start_date) <= DATE(?)
          AND activated_at IS NULL
        "#,
    )
    .bind(&today)
    .fetch_all(pool)
    .await
    .map_err(|e| e.to_string())?;

    let now = Utc::now().to_rfc3339();
    let mut activated_count = 0;

    for row in rows {
        let leave_id: String = row.get("id");
        let employee_id: String = row.get("employee_id");
        let leave_type: String = row.get("leave_type");
        let start_date: String = row.get("start_date");
        let end_date: String = row.get("end_date");

        // Update status to active
        sqlx::query(
            r#"
            UPDATE leave_requests
            SET status = 'active', activated_at = ?
            WHERE id = ?
            "#,
        )
        .bind(&now)
        .bind(&leave_id)
        .execute(pool)
        .await
        .map_err(|e| e.to_string())?;

        // Notify employee
        let message = format!(
            "Your {} leave has started today and will continue until {}.",
            leave_type, end_date
        );
        
        NotificationService::create_notification(
            &employee_id,
            "leave_activated",
            "Leave Started",
            &message,
            Some("/hr/leave".to_string()),
            pool,
        )
        .await
        .ok();

        activated_count += 1;
        println!("✅ Activated leave request {} for employee {} (started: {})", 
            leave_id, employee_id, start_date);
    }

    if activated_count > 0 {
        println!("📅 Leave activation job: {} requests activated", activated_count);
    }

    Ok(())
}

/// Job 2: Complete active leave that ends today
pub async fn complete_active_leave(pool: &Pool<Sqlite>) -> Result<(), String> {
    let today = Utc::now().format("%Y-%m-%d").to_string();
    
    // Find all active leave requests that should end today
    let rows = sqlx::query(
        r#"
        SELECT lr.id, lr.employee_id, lr.leave_type_id, lr.leave_type, 
               lr.start_date, lr.end_date, lr.days_count, lr.balance_deducted
        FROM leave_requests lr
        WHERE lr.status = 'active'
          AND DATE(lr.end_date) <= DATE(?)
          AND lr.completed_at IS NULL
        "#,
    )
    .bind(&today)
    .fetch_all(pool)
    .await
    .map_err(|e| e.to_string())?;

    let now = Utc::now().to_rfc3339();
    let mut completed_count = 0;

    for row in rows {
        let leave_id: String = row.get("id");
        let employee_id: String = row.get("employee_id");
        let leave_type_id: String = row.get("leave_type_id");
        let leave_type: String = row.get("leave_type");
        let days_count: f64 = row.get("days_count");
        let balance_deducted: bool = row.try_get::<i32, _>("balance_deducted").unwrap_or(0) == 1;

        // Update status to completed
        sqlx::query(
            r#"
            UPDATE leave_requests
            SET status = 'completed', completed_at = ?
            WHERE id = ?
            "#,
        )
        .bind(&now)
        .bind(&leave_id)
        .execute(pool)
        .await
        .map_err(|e| e.to_string())?;

        // Deduct from balance if not already done
        if !balance_deducted {
            sqlx::query(
                r#"
                UPDATE leave_balances
                SET used_days = used_days + ?,
                    pending_days = pending_days - ?,
                    available_days = available_days + ?,
                    updated_at = ?
                WHERE employee_id = ? AND leave_type_id = ?
                  AND DATE(period_end_date) >= DATE('now')
                "#,
            )
            .bind(days_count)
            .bind(days_count)
            .bind(days_count) // Return pending days to available
            .bind(&now)
            .bind(&employee_id)
            .bind(&leave_type_id)
            .execute(pool)
            .await
            .ok();

            // Mark balance as deducted
            sqlx::query(
                "UPDATE leave_requests SET balance_deducted = 1 WHERE id = ?",
            )
            .bind(&leave_id)
            .execute(pool)
            .await
            .ok();
        }

        // Notify employee
        let message = format!(
            "Your {} leave has ended. Welcome back! {} days have been deducted from your balance.",
            leave_type, days_count
        );
        
        NotificationService::create_notification(
            &employee_id,
            "leave_completed",
            "Leave Completed",
            &message,
            Some("/hr/leave/balances".to_string()),
            pool,
        )
        .await
        .ok();

        completed_count += 1;
        println!("✅ Completed leave request {} for employee {}", leave_id, employee_id);
    }

    if completed_count > 0 {
        println!("📅 Leave completion job: {} requests completed", completed_count);
    }

    Ok(())
}

/// Job 3: Update pending balances for approved but not yet active leave
pub async fn update_pending_balances(pool: &Pool<Sqlite>) -> Result<(), String> {
    // This job ensures consistency between pending_days and actual pending requests
    
    // Get all pending leave requests
    let rows = sqlx::query(
        r#"
        SELECT employee_id, leave_type_id, SUM(days_count) as total_pending
        FROM leave_requests
        WHERE status IN ('pending', 'manager_approved', 'hr_approved', 'finance_approved', 'scheduled')
          AND activated_at IS NULL
        GROUP BY employee_id, leave_type_id
        "#,
    )
    .fetch_all(pool)
    .await
    .map_err(|e| e.to_string())?;

    let now = Utc::now().to_rfc3339();
    let mut updated_count = 0;

    for row in rows {
        let employee_id: String = row.get("employee_id");
        let leave_type_id: String = row.get("leave_type_id");
        let total_pending: f64 = row.get("total_pending");

        // Update the balance
        sqlx::query(
            r#"
            UPDATE leave_balances
            SET pending_days = ?,
                updated_at = ?
            WHERE employee_id = ? AND leave_type_id = ?
              AND DATE(period_end_date) >= DATE('now')
            "#,
        )
        .bind(total_pending)
        .bind(&now)
        .bind(&employee_id)
        .bind(&leave_type_id)
        .execute(pool)
        .await
        .ok();

        updated_count += 1;
    }

    if updated_count > 0 {
        println!("📊 Balance update job: {} balances synchronized", updated_count);
    }

    Ok(())
}

/// Job 4: Process carryover at end of period
pub async fn process_carryover(pool: &Pool<Sqlite>) -> Result<(), String> {
    let today = Utc::now().format("%Y-%m-%d").to_string();
    
    // Find balances that are expiring today
    let rows = sqlx::query(
        r#"
        SELECT lb.id, lb.employee_id, lb.leave_type_id, lb.available_days, 
               lb.period_start_date, lb.period_end_date, lt.carryover_max_days
        FROM leave_balances lb
        JOIN leave_types lt ON lb.leave_type_id = lt.id
        WHERE DATE(lb.period_end_date) = DATE(?)
          AND lb.available_days > 0
        "#,
    )
    .bind(&today)
    .fetch_all(pool)
    .await
    .map_err(|e| e.to_string())?;

    let now = Utc::now().to_rfc3339();
    let mut carryover_count = 0;

    for row in rows {
        let employee_id: String = row.get("employee_id");
        let leave_type_id: String = row.get("leave_type_id");
        let available_days: f64 = row.get("available_days");
        let period_start: String = row.get("period_start_date");
        let carryover_max: f64 = row.get("carryover_max_days");

        // Calculate carryover days (min of available and max allowed)
        let carryover_days = available_days.min(carryover_max);
        let expired_days = available_days - carryover_days;

        if carryover_days > 0.0 || expired_days > 0.0 {
            // Create carryover history record
            let history_id = uuid::Uuid::new_v4().to_string();
            sqlx::query(
                r#"
                INSERT INTO leave_carryover_history 
                (id, employee_id, leave_type_id, from_period_start, to_period_start, 
                 days_carried_over, days_used, days_expired, created_at)
                VALUES (?, ?, ?, ?, DATE(?, '+1 year'), ?, 0, ?, ?)
                "#,
            )
            .bind(&history_id)
            .bind(&employee_id)
            .bind(&leave_type_id)
            .bind(&period_start)
            .bind(&period_start)
            .bind(carryover_days)
            .bind(expired_days)
            .bind(&now)
            .execute(pool)
            .await
            .ok();

            // Create new balance for next period
            let new_balance_id = uuid::Uuid::new_v4().to_string();
            let new_period_start = format!("DATE('{}', '+1 year')", period_start);
            let new_period_end = format!("DATE('{}', '+2 years')", period_start);

            // Get entitled days from leave type
            let entitled_row = sqlx::query(
                "SELECT max_days_per_year FROM leave_types WHERE id = ?",
            )
            .bind(&leave_type_id)
            .fetch_optional(pool)
            .await
            .map_err(|e| e.to_string())?;

            let total_entitled = if let Some(r) = entitled_row {
                r.try_get::<f64, _>("max_days_per_year").unwrap_or(0.0)
            } else {
                0.0
            };

            sqlx::query(
                r#"
                INSERT INTO leave_balances 
                (id, employee_id, leave_type_id, period_start_date, period_end_date,
                 total_entitled_days, used_days, carried_over_days, pending_days, 
                 available_days, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, 0, ?, 0, ?, ?, ?)
                "#,
            )
            .bind(&new_balance_id)
            .bind(&employee_id)
            .bind(&leave_type_id)
            .bind(&new_period_start)
            .bind(&new_period_end)
            .bind(total_entitled)
            .bind(carryover_days)
            .bind(total_entitled + carryover_days)
            .bind(&now)
            .bind(&now)
            .execute(pool)
            .await
            .ok();

            // Notify employee
            let message = if expired_days > 0.0 {
                format!(
                    "Your leave period ended. {} days carried over, {} days expired.",
                    carryover_days, expired_days
                )
            } else {
                format!(
                    "Your leave period ended. {} days carried over to next period.",
                    carryover_days
                )
            };

            NotificationService::create_notification(
                &employee_id,
                "carryover_processed",
                "Leave Carryover Processed",
                &message,
                Some("/hr/leave/balances".to_string()),
                pool,
            )
            .await
            .ok();

            carryover_count += 1;
            println!("✅ Processed carryover for employee {}: {} days carried over, {} days expired", 
                employee_id, carryover_days, expired_days);
        }
    }

    if carryover_count > 0 {
        println!("📦 Carryover job: {} balances processed", carryover_count);
    }

    Ok(())
}

/// Job 5: Escalate overdue approval requests
pub async fn escalate_overdue_approvals(pool: &Pool<Sqlite>) -> Result<(), String> {
    let threshold_date = (Utc::now() - Duration::days(7)).format("%Y-%m-%d").to_string();
    
    // Find requests pending for more than 7 days at each stage
    let rows = sqlx::query(
        r#"
        SELECT id, employee_id, leave_type, current_approval_stage, created_at
        FROM leave_requests
        WHERE status IN ('pending', 'manager_approved', 'hr_approved', 'finance_approved')
          AND DATE(created_at) <= DATE(?)
        "#,
    )
    .bind(&threshold_date)
    .fetch_all(pool)
    .await
    .map_err(|e| e.to_string())?;

    let mut escalated_count = 0;

    for row in rows {
        let leave_id: String = row.get("id");
        let employee_id: String = row.get("employee_id");
        let _leave_type: String = row.get("leave_type");
        let stage: String = row.get("current_approval_stage");

        // Send escalation notification to approvers
        let notification_message = format!(
            "ESCALATION: Leave request {} from employee {} has been pending at {} stage for over 7 days. Please review urgently.",
            leave_id, employee_id, stage
        );

        // Get approver permission for this stage
        let permission = match stage.as_str() {
            "MANAGER" => "hr:leave:approve",
            "HR" => "hr:leave:approve",
            "FINANCE" => "finance:*:approve",
            "OPERATIONS" => "operations:leave:approve",
            _ => "hr:leave:approve",
        };

        // Notify all users with appropriate permission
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
        .bind(permission)
        .fetch_all(pool)
        .await
        .map_err(|e| e.to_string())?;

        for approver in approvers {
            let approver_id: String = approver.get("id");
            NotificationService::create_notification(
                &approver_id,
                "leave_escalation",
                "Overdue Leave Approval - URGENT",
                &notification_message,
                Some("/hr/leave/approvals".to_string()),
                pool,
            )
            .await
            .ok();
        }

        escalated_count += 1;
        println!("⚠️  Escalated leave request {} at {} stage", leave_id, stage);
    }

    if escalated_count > 0 {
        println!("⏰ Escalation job: {} overdue requests escalated", escalated_count);
    }

    Ok(())
}
