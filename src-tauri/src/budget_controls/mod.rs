// Budget Controls Module
// Enforces budget limits and prevents overspending

use serde::{Deserialize, Serialize};
use sqlx::{Pool, Row, Sqlite};
use uuid::Uuid;

use crate::error::{AppError, AppResult};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BudgetHold {
    pub id: String,
    pub department_id: String,
    pub category: String,
    pub amount: f64,
    pub reference_type: String,
    pub reference_id: String,
    pub status: String,
    pub created_at: String,
    pub released_at: Option<String>,
    pub notes: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct BudgetStatus {
    pub budget_id: String,
    pub department_id: String,
    pub category: String,
    pub fiscal_year: String,
    pub allocated_amount: f64,
    pub spent_amount: f64,
    pub encumbered_amount: f64,
    pub available_amount: f64,
    pub utilization_percentage: f64,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct BudgetAlert {
    pub id: String,
    pub budget_id: String,
    pub alert_type: String,
    pub threshold_percentage: f64,
    pub current_percentage: f64,
    pub triggered_at: String,
    pub acknowledged: bool,
}

// ============================================
// FISCAL YEAR HELPERS
// ============================================

/// Get current fiscal year
pub fn get_current_fiscal_year() -> String {
    chrono::Utc::now().format("%Y").to_string()
}

/// Get fiscal year from database config
pub async fn get_active_fiscal_year(pool: &Pool<Sqlite>) -> AppResult<String> {
    let fiscal_year = sqlx::query_scalar::<_, String>(
        "SELECT fiscal_year FROM fiscal_year_config WHERE is_current = 1 LIMIT 1"
    )
    .fetch_optional(pool)
    .await?;

    Ok(fiscal_year.unwrap_or_else(get_current_fiscal_year))
}

// ============================================
// BUDGET AVAILABILITY CHECKING
// ============================================

/// Check if budget is available for a transaction
pub async fn check_budget_availability(
    department_id: &str,
    category: &str,
    amount: f64,
    fiscal_year: Option<&str>,
    pool: &Pool<Sqlite>,
) -> AppResult<()> {
    // Get fiscal year
    let fiscal_year = match fiscal_year {
        Some(fy) if !fy.is_empty() => fy.to_string(),
        _ => get_active_fiscal_year(pool).await?,
    };

    // Get budget
    let row = sqlx::query(
        r#"
        SELECT 
            id,
            allocated_amount,
            spent_amount,
            encumbered_amount
        FROM budgets
        WHERE department_id = ? AND category = ? AND fiscal_year = ? AND status = 'active'
        "#,
    )
    .bind(department_id)
    .bind(category)
    .bind(&fiscal_year)
    .fetch_optional(pool)
    .await?;

    let budget = row.ok_or_else(|| {
        AppError::Validation(format!(
            "No active budget found for department {}, category {}, fiscal year {}",
            department_id, category, fiscal_year
        ))
    })?;

    let allocated: f64 = budget.get("allocated_amount");
    let spent: f64 = budget.get("spent_amount");
    let encumbered: f64 = budget.get("encumbered_amount");
    let available = allocated - spent - encumbered;

    if amount > available {
        return Err(AppError::Validation(format!(
            "Insufficient budget. Available: ${:.2}, Requested: ${:.2}, Shortfall: ${:.2}. \
             (Allocated: ${:.2}, Spent: ${:.2}, Encumbered: ${:.2})",
            available, amount, amount - available, allocated, spent, encumbered
        )));
    }

    Ok(())
}

/// Get budget status
pub async fn get_budget_status(
    department_id: &str,
    category: &str,
    fiscal_year: Option<&str>,
    pool: &Pool<Sqlite>,
) -> AppResult<BudgetStatus> {
    let fiscal_year = match fiscal_year {
        Some(fy) if !fy.is_empty() => fy.to_string(),
        _ => get_active_fiscal_year(pool).await?,
    };

    let row = sqlx::query(
        r#"
        SELECT * FROM v_budget_status
        WHERE department_id = ? AND category = ? AND fiscal_year = ?
        "#,
    )
    .bind(department_id)
    .bind(category)
    .bind(&fiscal_year)
    .fetch_optional(pool)
    .await?;

    let budget = row.ok_or_else(|| {
        AppError::NotFound(format!(
            "Budget not found for department {}, category {}, fiscal year {}",
            department_id, category, fiscal_year
        ))
    })?;

    Ok(BudgetStatus {
        budget_id: budget.get("id"),
        department_id: budget.get("department_id"),
        category: budget.get("category"),
        fiscal_year: budget.get("fiscal_year"),
        allocated_amount: budget.get("allocated_amount"),
        spent_amount: budget.get("spent_amount"),
        encumbered_amount: budget.get("encumbered_amount"),
        available_amount: budget.get("available_amount"),
        utilization_percentage: budget.get("utilization_percentage"),
    })
}

// ============================================
// BUDGET HOLDS (ENCUMBRANCES)
// ============================================

/// Create a budget hold
pub async fn create_budget_hold(
    department_id: &str,
    category: &str,
    amount: f64,
    reference_type: &str,
    reference_id: &str,
    notes: Option<&str>,
    pool: &Pool<Sqlite>,
) -> AppResult<String> {
    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();
    let fiscal_year = get_active_fiscal_year(pool).await?;

    // Create hold
    sqlx::query(
        r#"
        INSERT INTO budget_holds (
            id, department_id, category, amount,
            reference_type, reference_id, status, created_at, notes
        ) VALUES (?, ?, ?, ?, ?, ?, 'held', ?, ?)
        "#,
    )
    .bind(&id)
    .bind(department_id)
    .bind(category)
    .bind(amount)
    .bind(reference_type)
    .bind(reference_id)
    .bind(&now)
    .bind(notes)
    .execute(pool)
    .await?;

    // Update budget encumbered_amount
    sqlx::query(
        r#"
        UPDATE budgets
        SET encumbered_amount = encumbered_amount + ?,
            updated_at = ?
        WHERE department_id = ? AND category = ? AND fiscal_year = ?
        "#,
    )
    .bind(amount)
    .bind(&now)
    .bind(department_id)
    .bind(category)
    .bind(&fiscal_year)
    .execute(pool)
    .await?;

    // Log transaction
    log_budget_transaction(
        department_id,
        category,
        &fiscal_year,
        "hold",
        amount,
        Some(reference_type),
        Some(reference_id),
        "system",
        Some(&format!("Budget hold created for {} {}", reference_type, reference_id)),
        pool,
    )
    .await?;

    // Check for budget alerts
    check_and_trigger_budget_alerts(department_id, category, &fiscal_year, pool).await?;

    Ok(id)
}

/// Release a budget hold (cancel/reject request)
pub async fn release_budget_hold(
    hold_id: &str,
    pool: &Pool<Sqlite>,
) -> AppResult<()> {
    let now = chrono::Utc::now().to_rfc3339();
    let fiscal_year = get_active_fiscal_year(pool).await?;

    // Get hold details
    let row = sqlx::query(
        "SELECT department_id, category, amount, reference_type, reference_id FROM budget_holds WHERE id = ? AND status = 'held'"
    )
    .bind(hold_id)
    .fetch_optional(pool)
    .await?;

    let hold = row.ok_or_else(|| AppError::NotFound("Budget hold not found or already released".to_string()))?;

    let department_id: String = hold.get("department_id");
    let category: String = hold.get("category");
    let amount: f64 = hold.get("amount");
    let reference_type: String = hold.get("reference_type");
    let reference_id: String = hold.get("reference_id");

    // Mark hold as released
    sqlx::query(
        "UPDATE budget_holds SET status = 'released', released_at = ? WHERE id = ?"
    )
    .bind(&now)
    .bind(hold_id)
    .execute(pool)
    .await?;

    // Reduce budget encumbered_amount
    sqlx::query(
        r#"
        UPDATE budgets
        SET encumbered_amount = encumbered_amount - ?,
            updated_at = ?
        WHERE department_id = ? AND category = ? AND fiscal_year = ?
        "#,
    )
    .bind(amount)
    .bind(&now)
    .bind(&department_id)
    .bind(&category)
    .bind(&fiscal_year)
    .execute(pool)
    .await?;

    // Log transaction
    log_budget_transaction(
        &department_id,
        &category,
        &fiscal_year,
        "release",
        amount,
        Some(&reference_type),
        Some(&reference_id),
        "system",
        Some(&format!("Budget hold released for {} {}", reference_type, reference_id)),
        pool,
    )
    .await?;

    Ok(())
}

/// Convert budget hold to spent (approve request)
pub async fn convert_hold_to_spent(
    reference_type: &str,
    reference_id: &str,
    pool: &Pool<Sqlite>,
) -> AppResult<()> {
    let now = chrono::Utc::now().to_rfc3339();
    let fiscal_year = get_active_fiscal_year(pool).await?;

    // Get hold details
    let row = sqlx::query(
        r#"
        SELECT id, department_id, category, amount
        FROM budget_holds
        WHERE reference_type = ? AND reference_id = ? AND status = 'held'
        "#
    )
    .bind(reference_type)
    .bind(reference_id)
    .fetch_optional(pool)
    .await?;

    let hold = row.ok_or_else(|| AppError::NotFound(format!(
        "No active budget hold found for {} {}",
        reference_type, reference_id
    )))?;

    let hold_id: String = hold.get("id");
    let department_id: String = hold.get("department_id");
    let category: String = hold.get("category");
    let amount: f64 = hold.get("amount");

    // Mark hold as converted
    sqlx::query(
        "UPDATE budget_holds SET status = 'converted', released_at = ? WHERE id = ?"
    )
    .bind(&now)
    .bind(&hold_id)
    .execute(pool)
    .await?;

    // Update budget: decrease encumbered, increase spent
    sqlx::query(
        r#"
        UPDATE budgets
        SET encumbered_amount = encumbered_amount - ?,
            spent_amount = spent_amount + ?,
            updated_at = ?
        WHERE department_id = ? AND category = ? AND fiscal_year = ?
        "#,
    )
    .bind(amount)
    .bind(amount)
    .bind(&now)
    .bind(&department_id)
    .bind(&category)
    .bind(&fiscal_year)
    .execute(pool)
    .await?;

    // Log transaction
    log_budget_transaction(
        &department_id,
        &category,
        &fiscal_year,
        "spend",
        amount,
        Some(reference_type),
        Some(reference_id),
        "system",
        Some(&format!("Budget hold converted to spend for {} {}", reference_type, reference_id)),
        pool,
    )
    .await?;

    Ok(())
}

// ============================================
// BUDGET TRANSACTIONS LOG
// ============================================

async fn log_budget_transaction(
    department_id: &str,
    category: &str,
    fiscal_year: &str,
    transaction_type: &str,
    amount: f64,
    reference_type: Option<&str>,
    reference_id: Option<&str>,
    performed_by: &str,
    notes: Option<&str>,
    pool: &Pool<Sqlite>,
) -> AppResult<()> {
    // Get budget_id
    let budget_id = sqlx::query_scalar::<_, String>(
        "SELECT id FROM budgets WHERE department_id = ? AND category = ? AND fiscal_year = ?"
    )
    .bind(department_id)
    .bind(category)
    .bind(fiscal_year)
    .fetch_optional(pool)
    .await?
    .ok_or_else(|| AppError::NotFound("Budget not found".to_string()))?;

    // Get current balance
    let row = sqlx::query(
        "SELECT spent_amount, encumbered_amount FROM budgets WHERE id = ?"
    )
    .bind(&budget_id)
    .fetch_one(pool)
    .await?;

    let spent: f64 = row.get("spent_amount");
    let encumbered: f64 = row.get("encumbered_amount");
    let previous_balance = spent + encumbered;

    let new_balance = match transaction_type {
        "hold" => previous_balance + amount,
        "release" => previous_balance - amount,
        "spend" => previous_balance, // encumbered decreased, spent increased
        _ => previous_balance,
    };

    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO budget_transactions (
            id, budget_id, transaction_type, amount, reference_type, reference_id,
            previous_balance, new_balance, performed_by, notes, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&budget_id)
    .bind(transaction_type)
    .bind(amount)
    .bind(reference_type)
    .bind(reference_id)
    .bind(previous_balance)
    .bind(new_balance)
    .bind(performed_by)
    .bind(notes)
    .bind(&now)
    .execute(pool)
    .await?;

    Ok(())
}

// ============================================
// BUDGET ALERTS
// ============================================

async fn check_and_trigger_budget_alerts(
    department_id: &str,
    category: &str,
    fiscal_year: &str,
    pool: &Pool<Sqlite>,
) -> AppResult<()> {
    // Get budget utilization
    let row = sqlx::query(
        r#"
        SELECT 
            id,
            allocated_amount,
            spent_amount,
            encumbered_amount,
            alert_threshold_warning,
            alert_threshold_critical
        FROM budgets
        WHERE department_id = ? AND category = ? AND fiscal_year = ?
        "#
    )
    .bind(department_id)
    .bind(category)
    .bind(fiscal_year)
    .fetch_optional(pool)
    .await?;

    let budget = match row {
        Some(b) => b,
        None => return Ok(()), // No budget, no alerts
    };

    let budget_id: String = budget.get("id");
    let allocated: f64 = budget.get("allocated_amount");
    let spent: f64 = budget.get("spent_amount");
    let encumbered: f64 = budget.get("encumbered_amount");
    let warning_threshold: f64 = budget.get("alert_threshold_warning");
    let critical_threshold: f64 = budget.get("alert_threshold_critical");

    let utilization = (spent + encumbered) / allocated * 100.0;

    // Check thresholds and create alerts
    if utilization >= 100.0 {
        create_budget_alert(&budget_id, "exceeded", 100.0, utilization, pool).await?;
    } else if utilization >= critical_threshold {
        create_budget_alert(&budget_id, "critical", critical_threshold, utilization, pool).await?;
    } else if utilization >= warning_threshold {
        create_budget_alert(&budget_id, "warning", warning_threshold, utilization, pool).await?;
    }

    Ok(())
}

async fn create_budget_alert(
    budget_id: &str,
    alert_type: &str,
    threshold_percentage: f64,
    current_percentage: f64,
    pool: &Pool<Sqlite>,
) -> AppResult<()> {
    // Check if alert already exists for this threshold
    let exists = sqlx::query_scalar::<_, i64>(
        r#"
        SELECT COUNT(*) FROM budget_alerts
        WHERE budget_id = ? AND alert_type = ? AND acknowledged = 0
        "#
    )
    .bind(budget_id)
    .bind(alert_type)
    .fetch_one(pool)
    .await? > 0;

    if exists {
        return Ok(()); // Alert already triggered
    }

    let id = Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT INTO budget_alerts (
            id, budget_id, alert_type, threshold_percentage,
            current_percentage, triggered_at, acknowledged
        ) VALUES (?, ?, ?, ?, ?, ?, 0)
        "#,
    )
    .bind(&id)
    .bind(budget_id)
    .bind(alert_type)
    .bind(threshold_percentage)
    .bind(current_percentage)
    .bind(&now)
    .execute(pool)
    .await?;

    Ok(())
}

/// Acknowledge a budget alert
pub async fn acknowledge_budget_alert(
    alert_id: &str,
    user_id: &str,
    pool: &Pool<Sqlite>,
) -> AppResult<()> {
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        "UPDATE budget_alerts SET acknowledged = 1, acknowledged_by = ?, acknowledged_at = ? WHERE id = ?"
    )
    .bind(user_id)
    .bind(&now)
    .bind(alert_id)
    .execute(pool)
    .await?;

    Ok(())
}
