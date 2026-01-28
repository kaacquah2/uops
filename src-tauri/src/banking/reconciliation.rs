// Bank Reconciliation Module
// Compares internal payment records with bank statements
// Identifies mismatches, missing transactions, and discrepancies

use super::*;
use serde::{Deserialize, Serialize};
use sqlx::{Pool, Row, Sqlite};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ReconciliationReport {
    pub report_id: String,
    pub account_id: String,
    pub period_start: String,
    pub period_end: String,
    pub internal_balance: f64,
    pub bank_balance: f64,
    pub difference: f64,
    pub matched_transactions: i64,
    pub unmatched_internal: Vec<UnmatchedTransaction>,
    pub unmatched_bank: Vec<UnmatchedTransaction>,
    pub status: ReconciliationStatus,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum ReconciliationStatus {
    Matched,      // Everything matches
    Discrepancy,  // Some differences found
    Critical,     // Significant differences
}

impl ReconciliationStatus {
    pub fn as_str(&self) -> &str {
        match self {
            ReconciliationStatus::Matched => "matched",
            ReconciliationStatus::Discrepancy => "discrepancy",
            ReconciliationStatus::Critical => "critical",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UnmatchedTransaction {
    pub transaction_id: String,
    pub reference: String,
    pub amount: f64,
    pub date: String,
    pub description: Option<String>,
    pub source: String, // "internal" or "bank"
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ReconciliationRule {
    pub rule_id: String,
    pub rule_name: String,
    pub pattern: String,
    pub action: String,
    pub active: bool,
}

/// Reconciliation Service
pub struct ReconciliationService {
    pool: Pool<Sqlite>,
}

impl ReconciliationService {
    pub fn new(pool: Pool<Sqlite>) -> Self {
        Self { pool }
    }

    /// Perform reconciliation for an account
    pub async fn reconcile(
        &self,
        banking_service: &BankingService,
        account_id: &str,
        start_date: &str,
        end_date: &str,
    ) -> Result<ReconciliationReport, String> {
        let report_id = uuid::Uuid::new_v4().to_string();
        let now = chrono::Utc::now().to_rfc3339();

        // Get bank statement
        let bank_statement = banking_service
            .get_statement(account_id, start_date, end_date)
            .await?;

        // Get internal payment records for the period
        let internal_payments = self
            .get_internal_payments(account_id, start_date, end_date)
            .await?;

        // Get internal balance
        let internal_balance = self.calculate_internal_balance(account_id).await?;

        // Match transactions
        let (matched_count, unmatched_internal, unmatched_bank) =
            self.match_transactions(&internal_payments, &bank_statement.transactions);

        // Calculate difference
        let difference = internal_balance - bank_statement.closing_balance;

        // Determine status
        let status = if difference.abs() < 0.01 && unmatched_internal.is_empty() && unmatched_bank.is_empty() {
            ReconciliationStatus::Matched
        } else if difference.abs() > 1000.0 || unmatched_internal.len() > 10 || unmatched_bank.len() > 10 {
            ReconciliationStatus::Critical
        } else {
            ReconciliationStatus::Discrepancy
        };

        // Save reconciliation report
        sqlx::query(
            r#"
            INSERT INTO bank_reconciliations (
                report_id, account_id, period_start, period_end,
                internal_balance, bank_balance, difference,
                matched_transactions, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            "#,
        )
        .bind(&report_id)
        .bind(account_id)
        .bind(start_date)
        .bind(end_date)
        .bind(internal_balance)
        .bind(bank_statement.closing_balance)
        .bind(difference)
        .bind(matched_count as i64)
        .bind(status.as_str())
        .bind(&now)
        .execute(&self.pool)
        .await
        .map_err(|e| e.to_string())?;

        // Save unmatched transactions
        for unmatched in &unmatched_internal {
            self.save_unmatched_transaction(&report_id, unmatched).await?;
        }
        for unmatched in &unmatched_bank {
            self.save_unmatched_transaction(&report_id, unmatched).await?;
        }

        Ok(ReconciliationReport {
            report_id,
            account_id: account_id.to_string(),
            period_start: start_date.to_string(),
            period_end: end_date.to_string(),
            internal_balance,
            bank_balance: bank_statement.closing_balance,
            difference,
            matched_transactions: matched_count as i64,
            unmatched_internal,
            unmatched_bank,
            status,
            created_at: now,
        })
    }

    /// Get internal payment records for a period
    async fn get_internal_payments(
        &self,
        account_id: &str,
        start_date: &str,
        end_date: &str,
    ) -> Result<Vec<InternalPayment>, String> {
        let rows = sqlx::query(
            r#"
            SELECT 
                p.id as payment_id,
                p.amount,
                p.payment_reference,
                p.payment_date,
                i.invoice_number,
                i.description
            FROM payments p
            LEFT JOIN invoices i ON p.invoice_id = i.id
            WHERE p.bank_account_id = ?
            AND p.payment_date BETWEEN ? AND ?
            AND p.status = 'completed'
            ORDER BY p.payment_date
            "#,
        )
        .bind(account_id)
        .bind(start_date)
        .bind(end_date)
        .fetch_all(&self.pool)
        .await
        .map_err(|e| e.to_string())?;

        let mut payments = Vec::new();
        for row in rows {
            payments.push(InternalPayment {
                payment_id: row.try_get("payment_id").unwrap(),
                amount: row.try_get("amount").unwrap(),
                reference: row.try_get("payment_reference").unwrap_or_default(),
                date: row.try_get("payment_date").unwrap(),
                description: row.try_get("description").ok(),
            });
        }

        Ok(payments)
    }

    /// Calculate internal balance for an account
    async fn calculate_internal_balance(&self, account_id: &str) -> Result<f64, String> {
        // Sum all completed payments for this account
        let total_payments: f64 = sqlx::query_scalar(
            r#"
            SELECT COALESCE(SUM(amount), 0) 
            FROM payments 
            WHERE bank_account_id = ? 
            AND status = 'completed'
            "#,
        )
        .bind(account_id)
        .fetch_one(&self.pool)
        .await
        .map_err(|e| e.to_string())?;

        // Get initial account balance (if stored)
        let initial_balance: f64 = sqlx::query_scalar(
            "SELECT COALESCE(initial_balance, 0) FROM bank_accounts_registry WHERE account_id = ?",
        )
        .bind(account_id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|e| e.to_string())?
        .unwrap_or(0.0);

        Ok(initial_balance + total_payments)
    }

    /// Match internal payments with bank transactions
    fn match_transactions(
        &self,
        internal_payments: &[InternalPayment],
        bank_transactions: &[BankTransaction],
    ) -> (usize, Vec<UnmatchedTransaction>, Vec<UnmatchedTransaction>) {
        let mut matched_count = 0;
        let mut unmatched_internal = Vec::new();
        let mut unmatched_bank = Vec::new();

        let mut matched_bank_txns = std::collections::HashSet::new();

        // Match internal payments to bank transactions
        for payment in internal_payments {
            let mut found_match = false;

            for (idx, bank_txn) in bank_transactions.iter().enumerate() {
                if matched_bank_txns.contains(&idx) {
                    continue;
                }

                // Match by reference or amount+date
                let reference_match = bank_txn
                    .reference
                    .as_ref()
                    .map(|r| r == &payment.reference)
                    .unwrap_or(false);

                let amount_date_match = (bank_txn.amount - payment.amount).abs() < 0.01
                    && bank_txn.initiated_at.starts_with(&payment.date);

                if reference_match || amount_date_match {
                    matched_count += 1;
                    matched_bank_txns.insert(idx);
                    found_match = true;
                    break;
                }
            }

            if !found_match {
                unmatched_internal.push(UnmatchedTransaction {
                    transaction_id: payment.payment_id.clone(),
                    reference: payment.reference.clone(),
                    amount: payment.amount,
                    date: payment.date.clone(),
                    description: payment.description.clone(),
                    source: "internal".to_string(),
                });
            }
        }

        // Find unmatched bank transactions
        for (idx, bank_txn) in bank_transactions.iter().enumerate() {
            if !matched_bank_txns.contains(&idx) {
                // Only include completed transactions as unmatched
                if bank_txn.status == TransactionStatus::Completed {
                    unmatched_bank.push(UnmatchedTransaction {
                        transaction_id: bank_txn.transaction_id.clone(),
                        reference: bank_txn.reference.clone().unwrap_or_default(),
                        amount: bank_txn.amount,
                        date: bank_txn.initiated_at.clone(),
                        description: bank_txn.description.clone(),
                        source: "bank".to_string(),
                    });
                }
            }
        }

        (matched_count, unmatched_internal, unmatched_bank)
    }

    /// Save unmatched transaction
    async fn save_unmatched_transaction(
        &self,
        report_id: &str,
        unmatched: &UnmatchedTransaction,
    ) -> Result<(), String> {
        sqlx::query(
            r#"
            INSERT INTO unmatched_transactions (
                id, report_id, transaction_id, reference, amount,
                transaction_date, description, source, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            "#,
        )
        .bind(uuid::Uuid::new_v4().to_string())
        .bind(report_id)
        .bind(&unmatched.transaction_id)
        .bind(&unmatched.reference)
        .bind(unmatched.amount)
        .bind(&unmatched.date)
        .bind(&unmatched.description)
        .bind(&unmatched.source)
        .bind(chrono::Utc::now().to_rfc3339())
        .execute(&self.pool)
        .await
        .map_err(|e| e.to_string())?;

        Ok(())
    }

    /// Get reconciliation report by ID
    pub async fn get_report(&self, report_id: &str) -> Result<ReconciliationReport, String> {
        let row = sqlx::query(
            "SELECT * FROM bank_reconciliations WHERE report_id = ?",
        )
        .bind(report_id)
        .fetch_one(&self.pool)
        .await
        .map_err(|e| format!("Report not found: {}", e))?;

        // Get unmatched transactions
        let unmatched_rows = sqlx::query(
            "SELECT * FROM unmatched_transactions WHERE report_id = ?",
        )
        .bind(report_id)
        .fetch_all(&self.pool)
        .await
        .map_err(|e| e.to_string())?;

        let mut unmatched_internal = Vec::new();
        let mut unmatched_bank = Vec::new();

        for row in unmatched_rows {
            let source: String = row.try_get("source").unwrap();
            let unmatched = UnmatchedTransaction {
                transaction_id: row.try_get("transaction_id").unwrap(),
                reference: row.try_get("reference").unwrap(),
                amount: row.try_get("amount").unwrap(),
                date: row.try_get("transaction_date").unwrap(),
                description: row.try_get("description").ok(),
                source: source.clone(),
            };

            if source == "internal" {
                unmatched_internal.push(unmatched);
            } else {
                unmatched_bank.push(unmatched);
            }
        }

        let status_str: String = row.try_get("status").unwrap();
        let status = match status_str.as_str() {
            "matched" => ReconciliationStatus::Matched,
            "discrepancy" => ReconciliationStatus::Discrepancy,
            "critical" => ReconciliationStatus::Critical,
            _ => ReconciliationStatus::Discrepancy,
        };

        Ok(ReconciliationReport {
            report_id: row.try_get("report_id").unwrap(),
            account_id: row.try_get("account_id").unwrap(),
            period_start: row.try_get("period_start").unwrap(),
            period_end: row.try_get("period_end").unwrap(),
            internal_balance: row.try_get("internal_balance").unwrap(),
            bank_balance: row.try_get("bank_balance").unwrap(),
            difference: row.try_get("difference").unwrap(),
            matched_transactions: row.try_get("matched_transactions").unwrap(),
            unmatched_internal,
            unmatched_bank,
            status,
            created_at: row.try_get("created_at").unwrap(),
        })
    }

    /// Get all reconciliation reports for an account
    pub async fn get_reports_for_account(
        &self,
        account_id: &str,
    ) -> Result<Vec<ReconciliationReport>, String> {
        let rows = sqlx::query(
            "SELECT * FROM bank_reconciliations WHERE account_id = ? ORDER BY created_at DESC",
        )
        .bind(account_id)
        .fetch_all(&self.pool)
        .await
        .map_err(|e| e.to_string())?;

        let mut reports = Vec::new();
        for row in rows {
            let report_id: String = row.try_get("report_id").unwrap();
            reports.push(self.get_report(&report_id).await?);
        }

        Ok(reports)
    }
}

// ============================================
// INTERNAL TYPES
// ============================================

#[derive(Debug, Clone)]
struct InternalPayment {
    payment_id: String,
    amount: f64,
    reference: String,
    date: String,
    description: Option<String>,
}
