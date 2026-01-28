// Banking Module - Abstraction Layer for Bank Operations
// This module provides a trait-based interface that can be implemented by:
// 1. MockBank (for development/testing)
// 2. RealBank (future production integration)

use async_trait::async_trait;
use serde::{Deserialize, Serialize};
use sqlx::{Pool, Sqlite};

pub mod mock_bank;
pub mod reconciliation;
pub mod commands;

// ============================================
// BANKING TYPES
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BankAccount {
    pub account_id: String,
    pub account_number: String,
    pub account_name: String,
    pub account_type: AccountType,
    pub currency: String,
    pub balance: f64,
    pub available_balance: f64,
    pub status: AccountStatus,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum AccountType {
    Checking,
    Savings,
    Business,
    Escrow,
}

impl AccountType {
    pub fn as_str(&self) -> &str {
        match self {
            AccountType::Checking => "checking",
            AccountType::Savings => "savings",
            AccountType::Business => "business",
            AccountType::Escrow => "escrow",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum AccountStatus {
    Active,
    Frozen,
    Closed,
}

impl AccountStatus {
    pub fn as_str(&self) -> &str {
        match self {
            AccountStatus::Active => "active",
            AccountStatus::Frozen => "frozen",
            AccountStatus::Closed => "closed",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BankTransaction {
    pub transaction_id: String,
    pub from_account: Option<String>,
    pub to_account: Option<String>,
    pub amount: f64,
    pub currency: String,
    pub transaction_type: TransactionType,
    pub status: TransactionStatus,
    pub reference: Option<String>,
    pub description: Option<String>,
    pub initiated_at: String,
    pub completed_at: Option<String>,
    pub failed_at: Option<String>,
    pub failure_reason: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum TransactionType {
    Transfer,
    Deposit,
    Withdrawal,
    Fee,
    Interest,
    Reversal,
}

impl TransactionType {
    pub fn as_str(&self) -> &str {
        match self {
            TransactionType::Transfer => "transfer",
            TransactionType::Deposit => "deposit",
            TransactionType::Withdrawal => "withdrawal",
            TransactionType::Fee => "fee",
            TransactionType::Interest => "interest",
            TransactionType::Reversal => "reversal",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum TransactionStatus {
    Pending,
    Processing,
    Completed,
    Failed,
    Reversed,
}

impl TransactionStatus {
    pub fn as_str(&self) -> &str {
        match self {
            TransactionStatus::Pending => "pending",
            TransactionStatus::Processing => "processing",
            TransactionStatus::Completed => "completed",
            TransactionStatus::Failed => "failed",
            TransactionStatus::Reversed => "reversed",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BankStatement {
    pub statement_id: String,
    pub account_id: String,
    pub period_start: String,
    pub period_end: String,
    pub opening_balance: f64,
    pub closing_balance: f64,
    pub total_credits: f64,
    pub total_debits: f64,
    pub transactions: Vec<BankTransaction>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TransferRequest {
    pub from_account: String,
    pub to_account: String,
    pub amount: f64,
    pub currency: String,
    pub reference: Option<String>,
    pub description: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TransferResponse {
    pub transaction_id: String,
    pub status: TransactionStatus,
    pub message: String,
}

// ============================================
// BANKING PROVIDER TRAIT
// ============================================

/// Generic banking interface that can be implemented by:
/// - MockBank (development/testing)
/// - PlaidBank (real Plaid API)
/// - StripeBank (Stripe Connect)
/// - YodleeBank (Yodlee API)
/// - Custom bank integration
#[async_trait]
pub trait BankingProvider: Send + Sync {
    /// Create a new bank account
    async fn create_account(
        &self,
        account_name: String,
        account_type: AccountType,
        currency: String,
    ) -> Result<BankAccount, String>;

    /// Get account details
    async fn get_account(&self, account_id: &str) -> Result<BankAccount, String>;

    /// Get account balance
    async fn get_balance(&self, account_id: &str) -> Result<f64, String>;

    /// Transfer funds between accounts
    async fn transfer(&self, request: TransferRequest) -> Result<TransferResponse, String>;

    /// Deposit funds into account
    async fn deposit(
        &self,
        account_id: &str,
        amount: f64,
        reference: Option<String>,
    ) -> Result<TransferResponse, String>;

    /// Withdraw funds from account
    async fn withdraw(
        &self,
        account_id: &str,
        amount: f64,
        reference: Option<String>,
    ) -> Result<TransferResponse, String>;

    /// Get transaction details
    async fn get_transaction(&self, transaction_id: &str) -> Result<BankTransaction, String>;

    /// Reverse a transaction (if possible)
    async fn reverse_transaction(&self, transaction_id: &str) -> Result<TransferResponse, String>;

    /// Get account statement for a period
    async fn get_statement(
        &self,
        account_id: &str,
        start_date: &str,
        end_date: &str,
    ) -> Result<BankStatement, String>;

    /// Validate account details (routing number, account number, etc.)
    async fn validate_account(&self, account_id: &str) -> Result<bool, String>;

    /// Get all transactions for an account
    async fn get_transactions(
        &self,
        account_id: &str,
        limit: Option<i64>,
    ) -> Result<Vec<BankTransaction>, String>;
}

// ============================================
// BANKING SERVICE
// ============================================

/// Main banking service that uses the configured provider
pub struct BankingService {
    provider: Box<dyn BankingProvider>,
    pool: Pool<Sqlite>,
}

impl BankingService {
    /// Create a new banking service with the mock provider (default)
    pub async fn new_with_mock(pool: Pool<Sqlite>) -> Self {
        let provider = mock_bank::MockBank::new(pool.clone());
        Self {
            provider: Box::new(provider),
            pool,
        }
    }

    /// Create a banking service with a custom provider (for future real bank integration)
    pub fn new_with_provider(provider: Box<dyn BankingProvider>, pool: Pool<Sqlite>) -> Self {
        Self { provider, pool }
    }

    /// Create account
    pub async fn create_account(
        &self,
        account_name: String,
        account_type: AccountType,
        currency: String,
    ) -> Result<BankAccount, String> {
        let account = self
            .provider
            .create_account(account_name, account_type, currency)
            .await?;

        // Log to audit trail
        self.log_banking_action(
            "create_account",
            &account.account_id,
            serde_json::json!({ "account": &account }),
        )
        .await?;

        Ok(account)
    }

    /// Get account
    pub async fn get_account(&self, account_id: &str) -> Result<BankAccount, String> {
        self.provider.get_account(account_id).await
    }

    /// Get balance
    pub async fn get_balance(&self, account_id: &str) -> Result<f64, String> {
        self.provider.get_balance(account_id).await
    }

    /// Transfer funds
    pub async fn transfer(&self, request: TransferRequest) -> Result<TransferResponse, String> {
        let response = self.provider.transfer(request.clone()).await?;

        // Log to audit trail
        self.log_banking_action(
            "transfer",
            &response.transaction_id,
            serde_json::json!({ "request": &request, "response": &response }),
        )
        .await?;

        Ok(response)
    }

    /// Get statement
    pub async fn get_statement(
        &self,
        account_id: &str,
        start_date: &str,
        end_date: &str,
    ) -> Result<BankStatement, String> {
        self.provider
            .get_statement(account_id, start_date, end_date)
            .await
    }

    /// Reverse transaction
    pub async fn reverse_transaction(
        &self,
        transaction_id: &str,
    ) -> Result<TransferResponse, String> {
        let response = self.provider.reverse_transaction(transaction_id).await?;

        // Log to audit trail
        self.log_banking_action(
            "reverse_transaction",
            transaction_id,
            serde_json::json!({ "response": &response }),
        )
        .await?;

        Ok(response)
    }

    /// Log banking action to audit trail
    async fn log_banking_action(
        &self,
        action: &str,
        entity_id: &str,
        details: serde_json::Value,
    ) -> Result<(), String> {
        let now = chrono::Utc::now().to_rfc3339();

        sqlx::query(
            r#"
            INSERT INTO banking_audit_log (
                id, action, entity_id, details, created_at
            ) VALUES (?, ?, ?, ?, ?)
            "#,
        )
        .bind(uuid::Uuid::new_v4().to_string())
        .bind(action)
        .bind(entity_id)
        .bind(details.to_string())
        .bind(&now)
        .execute(&self.pool)
        .await
        .map_err(|e| e.to_string())?;

        Ok(())
    }
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/// Generate a unique transaction reference
pub fn generate_transaction_ref() -> String {
    format!("TXN{}", uuid::Uuid::new_v4().to_string().replace("-", "").to_uppercase()[..16].to_string())
}

/// Generate a unique account number
pub fn generate_account_number() -> String {
    format!("ACC{}", uuid::Uuid::new_v4().to_string().replace("-", "")[..10].to_uppercase())
}

/// Validate transaction amount
pub fn validate_amount(amount: f64) -> Result<(), String> {
    if amount <= 0.0 {
        return Err("Amount must be greater than zero".to_string());
    }
    if amount > 1_000_000_000.0 {
        return Err("Amount exceeds maximum limit".to_string());
    }
    Ok(())
}
