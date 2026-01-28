// Mock Bank Implementation - Simulates Real Banking System
// This is a fully functional simulated bank for development/testing
// Can be replaced with real bank API without changing business logic

use super::*;
use async_trait::async_trait;
use sqlx::{Pool, Row, Sqlite};
use uuid::Uuid;

/// Mock Bank - Simulates a real banking system
/// Features:
/// - Account management
/// - Transfers with validation
/// - Transaction states (pending → completed/failed)
/// - Reversals
/// - Statements
/// - Audit trail
pub struct MockBank {
    pool: Pool<Sqlite>,
}

impl MockBank {
    pub fn new(pool: Pool<Sqlite>) -> Self {
        Self { pool }
    }

    /// Simulate processing delay (real banks aren't instant)
    async fn simulate_processing_delay(&self) {
        tokio::time::sleep(tokio::time::Duration::from_millis(100)).await;
    }

    /// Calculate available balance (balance - pending debits)
    async fn calculate_available_balance(&self, account_id: &str) -> Result<f64, String> {
        let balance: f64 = sqlx::query_scalar(
            "SELECT balance FROM mock_bank_accounts WHERE account_id = ?",
        )
        .bind(account_id)
        .fetch_one(&self.pool)
        .await
        .map_err(|e| e.to_string())?;

        let pending_debits: f64 = sqlx::query_scalar(
            r#"
            SELECT COALESCE(SUM(amount), 0) 
            FROM mock_bank_transactions 
            WHERE from_account = ? 
            AND status IN ('pending', 'processing')
            "#,
        )
        .bind(account_id)
        .fetch_one(&self.pool)
        .await
        .map_err(|e| e.to_string())?;

        Ok(balance - pending_debits)
    }
}

#[async_trait]
impl BankingProvider for MockBank {
    async fn create_account(
        &self,
        account_name: String,
        account_type: AccountType,
        currency: String,
    ) -> Result<BankAccount, String> {
        let account_id = Uuid::new_v4().to_string();
        let account_number = generate_account_number();
        let now = chrono::Utc::now().to_rfc3339();

        // Initial balance based on account type (for demo purposes)
        let initial_balance = match account_type {
            AccountType::Business => 100000.0, // $100k for business accounts
            AccountType::Checking => 10000.0,  // $10k for checking
            AccountType::Savings => 50000.0,   // $50k for savings
            AccountType::Escrow => 0.0,        // $0 for escrow
        };

        sqlx::query(
            r#"
            INSERT INTO mock_bank_accounts (
                account_id, account_number, account_name, account_type,
                currency, balance, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, 'active', ?)
            "#,
        )
        .bind(&account_id)
        .bind(&account_number)
        .bind(&account_name)
        .bind(account_type.as_str())
        .bind(&currency)
        .bind(initial_balance)
        .bind(&now)
        .execute(&self.pool)
        .await
        .map_err(|e| e.to_string())?;

        Ok(BankAccount {
            account_id,
            account_number,
            account_name,
            account_type,
            currency,
            balance: initial_balance,
            available_balance: initial_balance,
            status: AccountStatus::Active,
            created_at: now,
        })
    }

    async fn get_account(&self, account_id: &str) -> Result<BankAccount, String> {
        let row = sqlx::query(
            "SELECT * FROM mock_bank_accounts WHERE account_id = ? OR account_number = ?",
        )
        .bind(account_id)
        .bind(account_id)
        .fetch_one(&self.pool)
        .await
        .map_err(|e| format!("Account not found: {}", e))?;

        let balance: f64 = row.try_get("balance").unwrap();
        let available_balance = self
            .calculate_available_balance(row.try_get::<String, _>("account_id").unwrap().as_str())
            .await?;

        let account_type_str: String = row.try_get("account_type").unwrap();
        let account_type = match account_type_str.as_str() {
            "checking" => AccountType::Checking,
            "savings" => AccountType::Savings,
            "business" => AccountType::Business,
            "escrow" => AccountType::Escrow,
            _ => AccountType::Checking,
        };

        let status_str: String = row.try_get("status").unwrap();
        let status = match status_str.as_str() {
            "active" => AccountStatus::Active,
            "frozen" => AccountStatus::Frozen,
            "closed" => AccountStatus::Closed,
            _ => AccountStatus::Active,
        };

        Ok(BankAccount {
            account_id: row.try_get("account_id").unwrap(),
            account_number: row.try_get("account_number").unwrap(),
            account_name: row.try_get("account_name").unwrap(),
            account_type,
            currency: row.try_get("currency").unwrap(),
            balance,
            available_balance,
            status,
            created_at: row.try_get("created_at").unwrap(),
        })
    }

    async fn get_balance(&self, account_id: &str) -> Result<f64, String> {
        let balance: f64 = sqlx::query_scalar(
            "SELECT balance FROM mock_bank_accounts WHERE account_id = ? OR account_number = ?",
        )
        .bind(account_id)
        .bind(account_id)
        .fetch_one(&self.pool)
        .await
        .map_err(|e| format!("Account not found: {}", e))?;

        Ok(balance)
    }

    async fn transfer(&self, request: TransferRequest) -> Result<TransferResponse, String> {
        // Validate amount
        validate_amount(request.amount)?;

        // Validate accounts exist and are active
        let from_account = self.get_account(&request.from_account).await?;
        let to_account = self.get_account(&request.to_account).await?;

        if from_account.status != AccountStatus::Active {
            return Err("Source account is not active".to_string());
        }
        if to_account.status != AccountStatus::Active {
            return Err("Destination account is not active".to_string());
        }

        // Check sufficient balance
        if from_account.available_balance < request.amount {
            return Err(format!(
                "Insufficient funds. Available: {}, Requested: {}",
                from_account.available_balance, request.amount
            ));
        }

        // Create transaction record
        let transaction_id = Uuid::new_v4().to_string();
        let transaction_ref = request
            .reference
            .clone()
            .unwrap_or_else(|| generate_transaction_ref());
        let now = chrono::Utc::now().to_rfc3339();

        sqlx::query(
            r#"
            INSERT INTO mock_bank_transactions (
                transaction_id, from_account, to_account, amount, currency,
                transaction_type, status, reference, description, initiated_at
            ) VALUES (?, ?, ?, ?, ?, 'transfer', 'pending', ?, ?, ?)
            "#,
        )
        .bind(&transaction_id)
        .bind(&from_account.account_id)
        .bind(&to_account.account_id)
        .bind(request.amount)
        .bind(&request.currency)
        .bind(&transaction_ref)
        .bind(&request.description)
        .bind(&now)
        .execute(&self.pool)
        .await
        .map_err(|e| e.to_string())?;

        // Simulate processing (real banks take time)
        self.simulate_processing_delay().await;

        // Update transaction to processing
        sqlx::query(
            "UPDATE mock_bank_transactions SET status = 'processing' WHERE transaction_id = ?",
        )
        .bind(&transaction_id)
        .execute(&self.pool)
        .await
        .map_err(|e| e.to_string())?;

        // Perform the transfer (debit from source, credit to destination)
        let mut tx = self.pool.begin().await.map_err(|e| e.to_string())?;

        // Debit source account
        sqlx::query(
            "UPDATE mock_bank_accounts SET balance = balance - ? WHERE account_id = ?",
        )
        .bind(request.amount)
        .bind(&from_account.account_id)
        .execute(&mut *tx)
        .await
        .map_err(|e| e.to_string())?;

        // Credit destination account
        sqlx::query(
            "UPDATE mock_bank_accounts SET balance = balance + ? WHERE account_id = ?",
        )
        .bind(request.amount)
        .bind(&to_account.account_id)
        .execute(&mut *tx)
        .await
        .map_err(|e| e.to_string())?;

        // Update transaction to completed
        let completed_at = chrono::Utc::now().to_rfc3339();
        sqlx::query(
            "UPDATE mock_bank_transactions SET status = 'completed', completed_at = ? WHERE transaction_id = ?",
        )
        .bind(&completed_at)
        .bind(&transaction_id)
        .execute(&mut *tx)
        .await
        .map_err(|e| e.to_string())?;

        tx.commit().await.map_err(|e| e.to_string())?;

        Ok(TransferResponse {
            transaction_id,
            status: TransactionStatus::Completed,
            message: format!("Transfer of {} {} completed successfully", request.amount, request.currency),
        })
    }

    async fn deposit(
        &self,
        account_id: &str,
        amount: f64,
        reference: Option<String>,
    ) -> Result<TransferResponse, String> {
        validate_amount(amount)?;

        let account = self.get_account(account_id).await?;
        if account.status != AccountStatus::Active {
            return Err("Account is not active".to_string());
        }

        let transaction_id = Uuid::new_v4().to_string();
        let transaction_ref = reference.unwrap_or_else(|| generate_transaction_ref());
        let now = chrono::Utc::now().to_rfc3339();

        // Create transaction
        sqlx::query(
            r#"
            INSERT INTO mock_bank_transactions (
                transaction_id, to_account, amount, currency,
                transaction_type, status, reference, initiated_at
            ) VALUES (?, ?, ?, ?, 'deposit', 'pending', ?, ?)
            "#,
        )
        .bind(&transaction_id)
        .bind(&account.account_id)
        .bind(amount)
        .bind(&account.currency)
        .bind(&transaction_ref)
        .bind(&now)
        .execute(&self.pool)
        .await
        .map_err(|e| e.to_string())?;

        // Process deposit
        self.simulate_processing_delay().await;

        let completed_at = chrono::Utc::now().to_rfc3339();
        let mut tx = self.pool.begin().await.map_err(|e| e.to_string())?;

        sqlx::query("UPDATE mock_bank_accounts SET balance = balance + ? WHERE account_id = ?")
            .bind(amount)
            .bind(&account.account_id)
            .execute(&mut *tx)
            .await
            .map_err(|e| e.to_string())?;

        sqlx::query(
            "UPDATE mock_bank_transactions SET status = 'completed', completed_at = ? WHERE transaction_id = ?",
        )
        .bind(&completed_at)
        .bind(&transaction_id)
        .execute(&mut *tx)
        .await
        .map_err(|e| e.to_string())?;

        tx.commit().await.map_err(|e| e.to_string())?;

        Ok(TransferResponse {
            transaction_id,
            status: TransactionStatus::Completed,
            message: format!("Deposit of {} {} completed successfully", amount, account.currency),
        })
    }

    async fn withdraw(
        &self,
        account_id: &str,
        amount: f64,
        reference: Option<String>,
    ) -> Result<TransferResponse, String> {
        validate_amount(amount)?;

        let account = self.get_account(account_id).await?;
        if account.status != AccountStatus::Active {
            return Err("Account is not active".to_string());
        }

        if account.available_balance < amount {
            return Err(format!(
                "Insufficient funds. Available: {}, Requested: {}",
                account.available_balance, amount
            ));
        }

        let transaction_id = Uuid::new_v4().to_string();
        let transaction_ref = reference.unwrap_or_else(|| generate_transaction_ref());
        let now = chrono::Utc::now().to_rfc3339();

        // Create transaction
        sqlx::query(
            r#"
            INSERT INTO mock_bank_transactions (
                transaction_id, from_account, amount, currency,
                transaction_type, status, reference, initiated_at
            ) VALUES (?, ?, ?, ?, 'withdrawal', 'pending', ?, ?)
            "#,
        )
        .bind(&transaction_id)
        .bind(&account.account_id)
        .bind(amount)
        .bind(&account.currency)
        .bind(&transaction_ref)
        .bind(&now)
        .execute(&self.pool)
        .await
        .map_err(|e| e.to_string())?;

        // Process withdrawal
        self.simulate_processing_delay().await;

        let completed_at = chrono::Utc::now().to_rfc3339();
        let mut tx = self.pool.begin().await.map_err(|e| e.to_string())?;

        sqlx::query("UPDATE mock_bank_accounts SET balance = balance - ? WHERE account_id = ?")
            .bind(amount)
            .bind(&account.account_id)
            .execute(&mut *tx)
            .await
            .map_err(|e| e.to_string())?;

        sqlx::query(
            "UPDATE mock_bank_transactions SET status = 'completed', completed_at = ? WHERE transaction_id = ?",
        )
        .bind(&completed_at)
        .bind(&transaction_id)
        .execute(&mut *tx)
        .await
        .map_err(|e| e.to_string())?;

        tx.commit().await.map_err(|e| e.to_string())?;

        Ok(TransferResponse {
            transaction_id,
            status: TransactionStatus::Completed,
            message: format!("Withdrawal of {} {} completed successfully", amount, account.currency),
        })
    }

    async fn get_transaction(&self, transaction_id: &str) -> Result<BankTransaction, String> {
        let row = sqlx::query(
            "SELECT * FROM mock_bank_transactions WHERE transaction_id = ?",
        )
        .bind(transaction_id)
        .fetch_one(&self.pool)
        .await
        .map_err(|e| format!("Transaction not found: {}", e))?;

        let transaction_type_str: String = row.try_get("transaction_type").unwrap();
        let transaction_type = match transaction_type_str.as_str() {
            "transfer" => TransactionType::Transfer,
            "deposit" => TransactionType::Deposit,
            "withdrawal" => TransactionType::Withdrawal,
            "fee" => TransactionType::Fee,
            "interest" => TransactionType::Interest,
            "reversal" => TransactionType::Reversal,
            _ => TransactionType::Transfer,
        };

        let status_str: String = row.try_get("status").unwrap();
        let status = match status_str.as_str() {
            "pending" => TransactionStatus::Pending,
            "processing" => TransactionStatus::Processing,
            "completed" => TransactionStatus::Completed,
            "failed" => TransactionStatus::Failed,
            "reversed" => TransactionStatus::Reversed,
            _ => TransactionStatus::Pending,
        };

        Ok(BankTransaction {
            transaction_id: row.try_get("transaction_id").unwrap(),
            from_account: row.try_get("from_account").ok(),
            to_account: row.try_get("to_account").ok(),
            amount: row.try_get("amount").unwrap(),
            currency: row.try_get("currency").unwrap(),
            transaction_type,
            status,
            reference: row.try_get("reference").ok(),
            description: row.try_get("description").ok(),
            initiated_at: row.try_get("initiated_at").unwrap(),
            completed_at: row.try_get("completed_at").ok(),
            failed_at: row.try_get("failed_at").ok(),
            failure_reason: row.try_get("failure_reason").ok(),
        })
    }

    async fn reverse_transaction(&self, transaction_id: &str) -> Result<TransferResponse, String> {
        let original_txn = self.get_transaction(transaction_id).await?;

        // Can only reverse completed transactions
        if original_txn.status != TransactionStatus::Completed {
            return Err("Can only reverse completed transactions".to_string());
        }

        // Check if already reversed
        let already_reversed: bool = sqlx::query_scalar(
            "SELECT COUNT(*) > 0 FROM mock_bank_transactions WHERE reference = ? AND transaction_type = 'reversal'",
        )
        .bind(transaction_id)
        .fetch_one(&self.pool)
        .await
        .map_err(|e| e.to_string())?;

        if already_reversed {
            return Err("Transaction has already been reversed".to_string());
        }

        // Create reversal transaction (opposite direction)
        let reversal_id = Uuid::new_v4().to_string();
        let now = chrono::Utc::now().to_rfc3339();

        let mut tx = self.pool.begin().await.map_err(|e| e.to_string())?;

        // Create reversal record
        sqlx::query(
            r#"
            INSERT INTO mock_bank_transactions (
                transaction_id, from_account, to_account, amount, currency,
                transaction_type, status, reference, description, initiated_at, completed_at
            ) VALUES (?, ?, ?, ?, ?, 'reversal', 'completed', ?, ?, ?, ?)
            "#,
        )
        .bind(&reversal_id)
        .bind(&original_txn.to_account) // Swap direction
        .bind(&original_txn.from_account)
        .bind(original_txn.amount)
        .bind(&original_txn.currency)
        .bind(transaction_id) // Reference original transaction
        .bind(format!("Reversal of {}", transaction_id))
        .bind(&now)
        .bind(&now)
        .execute(&mut *tx)
        .await
        .map_err(|e| e.to_string())?;

        // Reverse the balances
        if let Some(from_account) = &original_txn.from_account {
            sqlx::query("UPDATE mock_bank_accounts SET balance = balance + ? WHERE account_id = ?")
                .bind(original_txn.amount)
                .bind(from_account)
                .execute(&mut *tx)
                .await
                .map_err(|e| e.to_string())?;
        }

        if let Some(to_account) = &original_txn.to_account {
            sqlx::query("UPDATE mock_bank_accounts SET balance = balance - ? WHERE account_id = ?")
                .bind(original_txn.amount)
                .bind(to_account)
                .execute(&mut *tx)
                .await
                .map_err(|e| e.to_string())?;
        }

        // Mark original transaction as reversed
        sqlx::query("UPDATE mock_bank_transactions SET status = 'reversed' WHERE transaction_id = ?")
            .bind(transaction_id)
            .execute(&mut *tx)
            .await
            .map_err(|e| e.to_string())?;

        tx.commit().await.map_err(|e| e.to_string())?;

        Ok(TransferResponse {
            transaction_id: reversal_id,
            status: TransactionStatus::Completed,
            message: format!("Transaction {} reversed successfully", transaction_id),
        })
    }

    async fn get_statement(
        &self,
        account_id: &str,
        start_date: &str,
        end_date: &str,
    ) -> Result<BankStatement, String> {
        let account = self.get_account(account_id).await?;

        // Get transactions in period
        let rows = sqlx::query(
            r#"
            SELECT * FROM mock_bank_transactions 
            WHERE (from_account = ? OR to_account = ?)
            AND initiated_at BETWEEN ? AND ?
            ORDER BY initiated_at DESC
            "#,
        )
        .bind(&account.account_id)
        .bind(&account.account_id)
        .bind(start_date)
        .bind(end_date)
        .fetch_all(&self.pool)
        .await
        .map_err(|e| e.to_string())?;

        let mut transactions = Vec::new();
        let mut total_credits = 0.0;
        let mut total_debits = 0.0;

        for row in rows {
            let amount: f64 = row.try_get("amount").unwrap();
            let to_account: Option<String> = row.try_get("to_account").ok();
            let from_account: Option<String> = row.try_get("from_account").ok();

            // Determine if this is a credit or debit for this account
            if to_account.as_ref() == Some(&account.account_id) {
                total_credits += amount;
            }
            if from_account.as_ref() == Some(&account.account_id) {
                total_debits += amount;
            }

            let transaction_type_str: String = row.try_get("transaction_type").unwrap();
            let transaction_type = match transaction_type_str.as_str() {
                "transfer" => TransactionType::Transfer,
                "deposit" => TransactionType::Deposit,
                "withdrawal" => TransactionType::Withdrawal,
                "fee" => TransactionType::Fee,
                "interest" => TransactionType::Interest,
                "reversal" => TransactionType::Reversal,
                _ => TransactionType::Transfer,
            };

            let status_str: String = row.try_get("status").unwrap();
            let status = match status_str.as_str() {
                "pending" => TransactionStatus::Pending,
                "processing" => TransactionStatus::Processing,
                "completed" => TransactionStatus::Completed,
                "failed" => TransactionStatus::Failed,
                "reversed" => TransactionStatus::Reversed,
                _ => TransactionStatus::Pending,
            };

            transactions.push(BankTransaction {
                transaction_id: row.try_get("transaction_id").unwrap(),
                from_account,
                to_account,
                amount,
                currency: row.try_get("currency").unwrap(),
                transaction_type,
                status,
                reference: row.try_get("reference").ok(),
                description: row.try_get("description").ok(),
                initiated_at: row.try_get("initiated_at").unwrap(),
                completed_at: row.try_get("completed_at").ok(),
                failed_at: row.try_get("failed_at").ok(),
                failure_reason: row.try_get("failure_reason").ok(),
            });
        }

        let opening_balance = account.balance - total_credits + total_debits;
        let closing_balance = account.balance;

        Ok(BankStatement {
            statement_id: Uuid::new_v4().to_string(),
            account_id: account.account_id,
            period_start: start_date.to_string(),
            period_end: end_date.to_string(),
            opening_balance,
            closing_balance,
            total_credits,
            total_debits,
            transactions,
        })
    }

    async fn validate_account(&self, account_id: &str) -> Result<bool, String> {
        let exists: bool = sqlx::query_scalar(
            "SELECT COUNT(*) > 0 FROM mock_bank_accounts WHERE account_id = ? OR account_number = ?",
        )
        .bind(account_id)
        .bind(account_id)
        .fetch_one(&self.pool)
        .await
        .map_err(|e| e.to_string())?;

        Ok(exists)
    }

    async fn get_transactions(
        &self,
        account_id: &str,
        limit: Option<i64>,
    ) -> Result<Vec<BankTransaction>, String> {
        let limit = limit.unwrap_or(100).min(1000);

        let rows = sqlx::query(
            r#"
            SELECT * FROM mock_bank_transactions 
            WHERE (from_account = ? OR to_account = ?)
            ORDER BY initiated_at DESC
            LIMIT ?
            "#,
        )
        .bind(account_id)
        .bind(account_id)
        .bind(limit)
        .fetch_all(&self.pool)
        .await
        .map_err(|e| e.to_string())?;

        let mut transactions = Vec::new();
        for row in rows {
            let transaction_type_str: String = row.try_get("transaction_type").unwrap();
            let transaction_type = match transaction_type_str.as_str() {
                "transfer" => TransactionType::Transfer,
                "deposit" => TransactionType::Deposit,
                "withdrawal" => TransactionType::Withdrawal,
                "fee" => TransactionType::Fee,
                "interest" => TransactionType::Interest,
                "reversal" => TransactionType::Reversal,
                _ => TransactionType::Transfer,
            };

            let status_str: String = row.try_get("status").unwrap();
            let status = match status_str.as_str() {
                "pending" => TransactionStatus::Pending,
                "processing" => TransactionStatus::Processing,
                "completed" => TransactionStatus::Completed,
                "failed" => TransactionStatus::Failed,
                "reversed" => TransactionStatus::Reversed,
                _ => TransactionStatus::Pending,
            };

            transactions.push(BankTransaction {
                transaction_id: row.try_get("transaction_id").unwrap(),
                from_account: row.try_get("from_account").ok(),
                to_account: row.try_get("to_account").ok(),
                amount: row.try_get("amount").unwrap(),
                currency: row.try_get("currency").unwrap(),
                transaction_type,
                status,
                reference: row.try_get("reference").ok(),
                description: row.try_get("description").ok(),
                initiated_at: row.try_get("initiated_at").unwrap(),
                completed_at: row.try_get("completed_at").ok(),
                failed_at: row.try_get("failed_at").ok(),
                failure_reason: row.try_get("failure_reason").ok(),
            });
        }

        Ok(transactions)
    }
}
