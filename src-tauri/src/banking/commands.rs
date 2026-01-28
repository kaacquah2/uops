// Banking Tauri Commands
// Exposes banking functionality to the frontend

use super::*;
use tauri::State;
use crate::middleware::validate_session;
use crate::AppState;
use sqlx::Row;

// ============================================
// ACCOUNT MANAGEMENT COMMANDS
// ============================================

#[tauri::command]
pub async fn banking_create_account(
    account_name: String,
    account_type: String,
    currency: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<BankAccount, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool).await?;
    
    // Check permission - requires finance:banking:write
    use crate::permissions::{check_permission, Permission};
    let required_perm = Permission::new("finance", "banking", "write");
    if !check_permission(&user.id, &required_perm, &db.pool).await? {
        return Err("Permission denied: finance:banking:write required".to_string());
    }
    
    let account_type = match account_type.as_str() {
        "checking" => AccountType::Checking,
        "savings" => AccountType::Savings,
        "business" => AccountType::Business,
        "escrow" => AccountType::Escrow,
        _ => return Err("Invalid account type".to_string()),
    };
    
    drop(db);
    let banking = state.banking_service.lock().await;
    let account = banking.create_account(account_name, account_type, currency).await?;
    
    Ok(account)
}

#[tauri::command]
pub async fn banking_get_account(
    account_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<BankAccount, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool).await?;
    
    // Check permission - requires finance:banking:read
    use crate::permissions::{check_permission, Permission};
    let required_perm = Permission::new("finance", "banking", "read");
    if !check_permission(&user.id, &required_perm, &db.pool).await? {
        return Err("Permission denied: finance:banking:read required".to_string());
    }
    
    drop(db);
    let banking = state.banking_service.lock().await;
    banking.get_account(&account_id).await
}

#[tauri::command]
pub async fn banking_get_all_accounts(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<BankAccount>, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool).await?;
    
    // Check permission - requires finance:banking:read
    use crate::permissions::{check_permission, Permission};
    let required_perm = Permission::new("finance", "banking", "read");
    if !check_permission(&user.id, &required_perm, &db.pool).await? {
        return Err("Permission denied: finance:banking:read required".to_string());
    }
    
    // Get all registered bank accounts
    let rows = sqlx::query(
        r#"
        SELECT bar.account_id 
        FROM bank_accounts_registry bar
        WHERE bar.is_active = 1
        ORDER BY bar.is_primary DESC, bar.created_at
        "#
    )
    .fetch_all(&db.pool)
    .await
    .map_err(|e| e.to_string())?;
    
    drop(db);
    let banking = state.banking_service.lock().await;
    
    let mut accounts = Vec::new();
    for row in rows {
        let account_id: String = row.try_get("account_id").unwrap();
        if let Ok(account) = banking.get_account(&account_id).await {
            accounts.push(account);
        }
    }
    
    Ok(accounts)
}

#[tauri::command]
pub async fn banking_get_balance(
    account_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<f64, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool).await?;
    
    // Check permission - requires finance:banking:read
    use crate::permissions::{check_permission, Permission};
    let required_perm = Permission::new("finance", "banking", "read");
    if !check_permission(&user.id, &required_perm, &db.pool).await? {
        return Err("Permission denied: finance:banking:read required".to_string());
    }
    
    drop(db);
    let banking = state.banking_service.lock().await;
    banking.get_balance(&account_id).await
}

// ============================================
// TRANSACTION COMMANDS
// ============================================

#[tauri::command]
pub async fn banking_transfer(
    from_account: String,
    to_account: String,
    amount: f64,
    currency: String,
    reference: Option<String>,
    description: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<TransferResponse, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool).await?;
    
    // Check permission - requires finance:banking:write
    use crate::permissions::{check_permission, Permission};
    let required_perm = Permission::new("finance", "banking", "write");
    if !check_permission(&user.id, &required_perm, &db.pool).await? {
        return Err("Permission denied: finance:banking:write required".to_string());
    }
    
    // Check approval required for large amounts
    if amount > 10000.0 {
        return Err("Transfers over $10,000 require approval workflow".to_string());
    }
    
    let request = TransferRequest {
        from_account,
        to_account,
        amount,
        currency,
        reference,
        description,
    };
    
    drop(db);
    let banking = state.banking_service.lock().await;
    let response = banking.transfer(request).await?;
    
    Ok(response)
}

#[tauri::command]
pub async fn banking_get_transactions(
    account_id: String,
    limit: Option<i64>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<BankTransaction>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool).await?;
    
    // Permission check - requires finance:banking:read
    // TODO: Implement with proper Permission struct
    
    drop(db);
    let banking = state.banking_service.lock().await;
    
    // Get transactions from the provider
    let transactions = banking.get_statement(&account_id, "2020-01-01", "2099-12-31").await?;
    
    let limit = limit.unwrap_or(100).min(1000);
    Ok(transactions.transactions.into_iter().take(limit as usize).collect())
}

#[tauri::command]
pub async fn banking_get_statement(
    account_id: String,
    start_date: String,
    end_date: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<BankStatement, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool).await?;
    
    // Permission check - requires finance:banking:read
    // TODO: Implement with proper Permission struct
    
    drop(db);
    let banking = state.banking_service.lock().await;
    banking.get_statement(&account_id, &start_date, &end_date).await
}

#[tauri::command]
pub async fn banking_reverse_transaction(
    transaction_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<TransferResponse, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool).await?;
    
    // Permission check - requires finance:banking:reverse
    // TODO: Implement with proper Permission struct
    
    drop(db);
    let banking = state.banking_service.lock().await;
    banking.reverse_transaction(&transaction_id).await
}

// ============================================
// RECONCILIATION COMMANDS
// ============================================

#[tauri::command]
pub async fn reconciliation_run(
    account_id: String,
    start_date: String,
    end_date: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<reconciliation::ReconciliationReport, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool).await?;
    
    // Permission check - requires finance:reconciliation:run
    // TODO: Implement with proper Permission struct
    
    drop(db);
    let banking = state.banking_service.lock().await;
    let reconciliation = state.reconciliation_service.lock().await;
    
    let report = reconciliation.reconcile(&banking, &account_id, &start_date, &end_date).await?;
    
    Ok(report)
}

#[tauri::command]
pub async fn reconciliation_get_report(
    report_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<reconciliation::ReconciliationReport, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool).await?;
    
    // Permission check - requires finance:reconciliation:read
    // TODO: Implement with proper Permission struct
    
    drop(db);
    let reconciliation = state.reconciliation_service.lock().await;
    reconciliation.get_report(&report_id).await
}

#[tauri::command]
pub async fn reconciliation_get_reports_for_account(
    account_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<reconciliation::ReconciliationReport>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool).await?;
    
    // Permission check - requires finance:reconciliation:read
    // TODO: Implement with proper Permission struct
    
    drop(db);
    let reconciliation = state.reconciliation_service.lock().await;
    reconciliation.get_reports_for_account(&account_id).await
}
