// Background Jobs Module
// Handles scheduled tasks for leave management automation

pub mod leave_jobs;

use tokio::time::{interval, Duration};
use sqlx::{Pool, Sqlite};
use std::sync::Arc;

pub struct JobScheduler {
    db_pool: Arc<Pool<Sqlite>>,
}

impl JobScheduler {
    pub fn new(db_pool: Pool<Sqlite>) -> Self {
        Self {
            db_pool: Arc::new(db_pool),
        }
    }

    /// Start all scheduled jobs
    pub async fn start(&self) {
        let pool = self.db_pool.clone();
        
        // Job 1: Leave Activation (runs every hour)
        let activation_pool = pool.clone();
        tokio::spawn(async move {
            let mut interval = interval(Duration::from_secs(3600)); // 1 hour
            loop {
                interval.tick().await;
                if let Err(e) = leave_jobs::activate_scheduled_leave(&activation_pool).await {
                    eprintln!("Leave activation job failed: {}", e);
                }
            }
        });

        // Job 2: Leave Completion (runs every hour)
        let completion_pool = pool.clone();
        tokio::spawn(async move {
            let mut interval = interval(Duration::from_secs(3600)); // 1 hour
            loop {
                interval.tick().await;
                if let Err(e) = leave_jobs::complete_active_leave(&completion_pool).await {
                    eprintln!("Leave completion job failed: {}", e);
                }
            }
        });

        // Job 3: Balance Update (runs every 6 hours)
        let balance_pool = pool.clone();
        tokio::spawn(async move {
            let mut interval = interval(Duration::from_secs(21600)); // 6 hours
            loop {
                interval.tick().await;
                if let Err(e) = leave_jobs::update_pending_balances(&balance_pool).await {
                    eprintln!("Balance update job failed: {}", e);
                }
            }
        });

        // Job 4: Carryover Processing (runs daily at 2 AM - check if needed)
        let carryover_pool = pool.clone();
        tokio::spawn(async move {
            let mut interval = interval(Duration::from_secs(86400)); // 24 hours
            loop {
                interval.tick().await;
                if let Err(e) = leave_jobs::process_carryover(&carryover_pool).await {
                    eprintln!("Carryover processing job failed: {}", e);
                }
            }
        });

        // Job 5: Approval Escalation (runs every 12 hours)
        let escalation_pool = pool.clone();
        tokio::spawn(async move {
            let mut interval = interval(Duration::from_secs(43200)); // 12 hours
            loop {
                interval.tick().await;
                if let Err(e) = leave_jobs::escalate_overdue_approvals(&escalation_pool).await {
                    eprintln!("Escalation job failed: {}", e);
                }
            }
        });

        println!("✅ Background jobs started successfully");
    }
}
