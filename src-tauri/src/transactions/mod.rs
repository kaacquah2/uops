// Database Transactions Module
// Ensures atomic operations and data integrity

use sqlx::{Pool, Sqlite, Transaction};
use crate::error::{AppError, AppResult};

// ============================================
// TRANSACTION HELPERS
// ============================================

/// Execute a closure within a database transaction
/// Automatically commits on success, rolls back on error
pub async fn execute_in_transaction<F, T>(
    pool: &Pool<Sqlite>,
    operation: F,
) -> AppResult<T>
where
    F: for<'a> FnOnce(&'a mut Transaction<'_, Sqlite>) -> std::pin::Pin<Box<dyn std::future::Future<Output = AppResult<T>> + Send + 'a>>,
{
    let mut tx = pool.begin().await?;
    
    match operation(&mut tx).await {
        Ok(result) => {
            tx.commit().await?;
            Ok(result)
        }
        Err(e) => {
            // Rollback happens automatically on drop
            Err(e)
        }
    }
}

/// Begin a transaction
pub async fn begin_transaction(pool: &Pool<Sqlite>) -> AppResult<Transaction<'_, Sqlite>> {
    Ok(pool.begin().await?)
}

/// Commit a transaction
pub async fn commit_transaction(tx: Transaction<'_, Sqlite>) -> AppResult<()> {
    tx.commit().await?;
    Ok(())
}

/// Rollback a transaction explicitly
pub async fn rollback_transaction(tx: Transaction<'_, Sqlite>) -> AppResult<()> {
    tx.rollback().await?;
    Ok(())
}

// ============================================
// TRANSACTION WRAPPER MACRO
// ============================================

/// Macro to wrap multi-step operations in a transaction
/// Usage:
/// ```rust
/// transact!(pool, tx => {
///     sqlx::query("UPDATE ...").execute(&mut *tx).await?;
///     sqlx::query("INSERT ...").execute(&mut *tx).await?;
///     Ok(result)
/// })
/// ```
#[macro_export]
macro_rules! transact {
    ($pool:expr, $tx:ident => $body:block) => {{
        let mut $tx = $pool.begin().await.map_err(|e| AppError::Database(e.to_string()))?;
        
        let result: Result<_, AppError> = async {
            $body
        }.await;
        
        match result {
            Ok(value) => {
                $tx.commit().await.map_err(|e| AppError::Database(e.to_string()))?;
                Ok(value)
            }
            Err(e) => {
                // Rollback happens automatically on drop
                Err(e)
            }
        }
    }};
}

// ============================================
// IDEMPOTENCY HELPERS
// ============================================

use std::collections::HashMap;
use std::sync::Arc;
use dashmap::DashMap;

lazy_static::lazy_static! {
    /// Track processed operations for idempotency
    static ref PROCESSED_OPERATIONS: Arc<DashMap<String, String>> = Arc::new(DashMap::new());
}

/// Check if an operation has already been processed (idempotency check)
pub fn is_operation_processed(operation_id: &str) -> bool {
    PROCESSED_OPERATIONS.contains_key(operation_id)
}

/// Mark an operation as processed
pub fn mark_operation_processed(operation_id: &str, result: &str) {
    PROCESSED_OPERATIONS.insert(operation_id.to_string(), result.to_string());
    
    // Keep only last 10,000 operations
    if PROCESSED_OPERATIONS.len() > 10000 {
        // Remove oldest 1000
        let mut keys_to_remove = Vec::new();
        for entry in PROCESSED_OPERATIONS.iter().take(1000) {
            keys_to_remove.push(entry.key().clone());
        }
        for key in keys_to_remove {
            PROCESSED_OPERATIONS.remove(&key);
        }
    }
}

/// Get the result of a previously processed operation
pub fn get_processed_operation_result(operation_id: &str) -> Option<String> {
    PROCESSED_OPERATIONS.get(operation_id).map(|v| v.clone())
}

// ============================================
// DEADLOCK DETECTION & RETRY
// ============================================

use std::time::Duration;
use tokio::time::sleep;

/// Retry a transaction operation with exponential backoff on deadlock
pub async fn retry_on_deadlock<F, T>(
    max_retries: u32,
    operation: F,
) -> AppResult<T>
where
    F: Fn() -> std::pin::Pin<Box<dyn std::future::Future<Output = AppResult<T>> + Send>>,
{
    let mut attempts = 0;
    let mut delay = Duration::from_millis(100);
    
    loop {
        match operation().await {
            Ok(result) => return Ok(result),
            Err(e) => {
                attempts += 1;
                
                // Check if it's a deadlock error
                let is_deadlock = match &e {
                    AppError::Database(db_err) => {
                        let err_msg = db_err.to_string().to_lowercase();
                        err_msg.contains("deadlock") || 
                        err_msg.contains("locked") ||
                        err_msg.contains("sqlite_busy")
                    }
                    _ => false,
                };
                
                if !is_deadlock || attempts >= max_retries {
                    return Err(e);
                }
                
                // Exponential backoff
                sleep(delay).await;
                delay = delay * 2;
                if delay > Duration::from_secs(5) {
                    delay = Duration::from_secs(5);
                }
            }
        }
    }
}

// ============================================
// SAVEPOINTS
// ============================================

/// Create a savepoint within a transaction
pub async fn create_savepoint(tx: &mut Transaction<'_, Sqlite>, name: &str) -> AppResult<()> {
    sqlx::query(&format!("SAVEPOINT {}", name))
        .execute(&mut **tx)
        .await?;
    Ok(())
}

/// Rollback to a savepoint
pub async fn rollback_to_savepoint(tx: &mut Transaction<'_, Sqlite>, name: &str) -> AppResult<()> {
    sqlx::query(&format!("ROLLBACK TO SAVEPOINT {}", name))
        .execute(&mut **tx)
        .await?;
    Ok(())
}

/// Release a savepoint
pub async fn release_savepoint(tx: &mut Transaction<'_, Sqlite>, name: &str) -> AppResult<()> {
    sqlx::query(&format!("RELEASE SAVEPOINT {}", name))
        .execute(&mut **tx)
        .await?;
    Ok(())
}

// ============================================
// TRANSACTION STATISTICS
// ============================================

use std::sync::atomic::{AtomicU64, Ordering};

lazy_static::lazy_static! {
    static ref TRANSACTION_STATS: TransactionStats = TransactionStats::new();
}

pub struct TransactionStats {
    pub total_transactions: AtomicU64,
    pub successful_transactions: AtomicU64,
    pub failed_transactions: AtomicU64,
    pub rollbacks: AtomicU64,
}

impl TransactionStats {
    fn new() -> Self {
        Self {
            total_transactions: AtomicU64::new(0),
            successful_transactions: AtomicU64::new(0),
            failed_transactions: AtomicU64::new(0),
            rollbacks: AtomicU64::new(0),
        }
    }
    
    pub fn increment_total(&self) {
        self.total_transactions.fetch_add(1, Ordering::Relaxed);
    }
    
    pub fn increment_successful(&self) {
        self.successful_transactions.fetch_add(1, Ordering::Relaxed);
    }
    
    pub fn increment_failed(&self) {
        self.failed_transactions.fetch_add(1, Ordering::Relaxed);
    }
    
    pub fn increment_rollbacks(&self) {
        self.rollbacks.fetch_add(1, Ordering::Relaxed);
    }
    
    pub fn get_stats(&self) -> HashMap<String, u64> {
        let mut stats = HashMap::new();
        stats.insert("total".to_string(), self.total_transactions.load(Ordering::Relaxed));
        stats.insert("successful".to_string(), self.successful_transactions.load(Ordering::Relaxed));
        stats.insert("failed".to_string(), self.failed_transactions.load(Ordering::Relaxed));
        stats.insert("rollbacks".to_string(), self.rollbacks.load(Ordering::Relaxed));
        stats
    }
}

pub fn get_transaction_stats() -> HashMap<String, u64> {
    TRANSACTION_STATS.get_stats()
}

// ============================================
// TRANSACTIONAL WRAPPERS FOR COMMON OPERATIONS
// ============================================

/// Execute multiple SQL queries in a transaction
pub async fn execute_queries_in_transaction(
    pool: &Pool<Sqlite>,
    queries: Vec<(&str, Vec<String>)>,
) -> AppResult<()> {
    TRANSACTION_STATS.increment_total();
    
    let mut tx = pool.begin().await?;
    
    for (query, params) in queries {
        let mut q = sqlx::query(query);
        for param in params {
            q = q.bind(param);
        }
        q.execute(&mut *tx).await?;
    }
    
    tx.commit().await?;
    TRANSACTION_STATS.increment_successful();
    
    Ok(())
}

// ============================================
// TRANSACTION ISOLATION LEVELS
// ============================================

pub enum IsolationLevel {
    ReadUncommitted,
    ReadCommitted,
    RepeatableRead,
    Serializable,
}

/// Set transaction isolation level (SQLite supports limited isolation)
pub async fn set_isolation_level(tx: &mut Transaction<'_, Sqlite>, level: IsolationLevel) -> AppResult<()> {
    let pragma = match level {
        IsolationLevel::ReadUncommitted => "PRAGMA read_uncommitted = 1",
        IsolationLevel::ReadCommitted => "PRAGMA read_uncommitted = 0",
        IsolationLevel::RepeatableRead => "PRAGMA read_uncommitted = 0", // SQLite default
        IsolationLevel::Serializable => "PRAGMA read_uncommitted = 0",
    };
    
    sqlx::query(pragma)
        .execute(&mut **tx)
        .await?;
    
    Ok(())
}

// ============================================
// TRANSACTION TIMEOUT
// ============================================

use tokio::time::timeout;

/// Execute a transaction with a timeout
pub async fn execute_with_timeout<F, T>(
    pool: &Pool<Sqlite>,
    duration: Duration,
    operation: F,
) -> AppResult<T>
where
    F: for<'a> FnOnce(&'a mut Transaction<'_, Sqlite>) -> std::pin::Pin<Box<dyn std::future::Future<Output = AppResult<T>> + Send + 'a>>,
{
    timeout(duration, execute_in_transaction(pool, operation))
        .await
        .map_err(|_| AppError::Timeout("Transaction timeout".to_string()))?
}
