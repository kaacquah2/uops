// Integration Tests for Approval Workflows
// Tests end-to-end approval chains

#[cfg(test)]
mod approval_workflow_tests {
    use sqlx::{Pool, Sqlite};
    use uuid::Uuid;

    // Helper function to setup test database
    async fn setup_test_db() -> Pool<Sqlite> {
        let pool = Pool::<Sqlite>::connect(":memory:").await.unwrap();
        
        // Run migrations
        sqlx::migrate!("./migrations")
            .run(&pool)
            .await
            .unwrap();
        
        pool
    }

    // Helper to create test user
    async fn create_test_user(pool: &Pool<Sqlite>, email: &str, role: &str) -> String {
        let user_id = Uuid::new_v4().to_string();
        let now = chrono::Utc::now().to_rfc3339();
        
        sqlx::query(
            r#"
            INSERT INTO users (id, email, full_name, password_hash, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
            "#,
        )
        .bind(&user_id)
        .bind(email)
        .bind("Test User")
        .bind("$2a$10$test_hash")
        .bind(&now)
        .bind(&now)
        .execute(pool)
        .await
        .unwrap();
        
        // Assign role
        sqlx::query(
            r#"
            INSERT INTO user_roles (user_id, role_id, assigned_at)
            VALUES (?, ?, ?)
            "#,
        )
        .bind(&user_id)
        .bind(role)
        .bind(&now)
        .execute(pool)
        .await
        .unwrap();
        
        user_id
    }

    #[tokio::test]
    async fn test_leave_approval_workflow() {
        let pool = setup_test_db().await;
        
        // Create test users
        let employee_id = create_test_user(&pool, "employee@test.com", "contributor").await;
        let manager_id = create_test_user(&pool, "manager@test.com", "manager").await;
        let hr_id = create_test_user(&pool, "hr@test.com", "hr_manager").await;
        let finance_id = create_test_user(&pool, "finance@test.com", "finance_manager").await;
        let operations_id = create_test_user(&pool, "ops@test.com", "operations_manager").await;
        
        // Create leave type
        let leave_type_id = Uuid::new_v4().to_string();
        sqlx::query(
            r#"
            INSERT INTO leave_types (id, name, code, is_paid, requires_documents, 
                                     max_days_per_year, carryover_max_days, 
                                     approval_flow_json, active, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            "#,
        )
        .bind(&leave_type_id)
        .bind("Annual Leave")
        .bind("ANNUAL")
        .bind(true)
        .bind(false)
        .bind(20.0)
        .bind(5.0)
        .bind(r#"["MANAGER","HR","FINANCE","OPERATIONS"]"#)
        .bind(true)
        .bind(chrono::Utc::now().to_rfc3339())
        .bind(chrono::Utc::now().to_rfc3339())
        .execute(&pool)
        .await
        .unwrap();
        
        // Step 1: Employee creates leave request
        let leave_id = Uuid::new_v4().to_string();
        sqlx::query(
            r#"
            INSERT INTO leave_requests (id, employee_id, leave_type_id, leave_type, 
                                        start_date, end_date, days_count, reason, 
                                        is_paid, status, current_approval_stage, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            "#,
        )
        .bind(&leave_id)
        .bind(&employee_id)
        .bind(&leave_type_id)
        .bind("Annual Leave")
        .bind("2026-03-01")
        .bind("2026-03-05")
        .bind(5.0)
        .bind("Family vacation")
        .bind(true)
        .bind("pending")
        .bind("MANAGER")
        .bind(chrono::Utc::now().to_rfc3339())
        .execute(&pool)
        .await
        .unwrap();
        
        // Verify initial state
        let status: String = sqlx::query_scalar("SELECT status FROM leave_requests WHERE id = ?")
            .bind(&leave_id)
            .fetch_one(&pool)
            .await
            .unwrap();
        assert_eq!(status, "pending");
        
        // Step 2: Manager approves
        sqlx::query(
            r#"
            UPDATE leave_requests 
            SET status = 'manager_approved', approved_by_manager = ?, 
                manager_approved_at = ?, current_approval_stage = 'HR'
            WHERE id = ?
            "#,
        )
        .bind(&manager_id)
        .bind(chrono::Utc::now().to_rfc3339())
        .bind(&leave_id)
        .execute(&pool)
        .await
        .unwrap();
        
        let status: String = sqlx::query_scalar("SELECT status FROM leave_requests WHERE id = ?")
            .bind(&leave_id)
            .fetch_one(&pool)
            .await
            .unwrap();
        assert_eq!(status, "manager_approved");
        
        // Step 3: HR approves
        sqlx::query(
            r#"
            UPDATE leave_requests 
            SET status = 'hr_approved', approved_by_hr = ?, 
                hr_approved_at = ?, current_approval_stage = 'FINANCE'
            WHERE id = ?
            "#,
        )
        .bind(&hr_id)
        .bind(chrono::Utc::now().to_rfc3339())
        .bind(&leave_id)
        .execute(&pool)
        .await
        .unwrap();
        
        let status: String = sqlx::query_scalar("SELECT status FROM leave_requests WHERE id = ?")
            .bind(&leave_id)
            .fetch_one(&pool)
            .await
            .unwrap();
        assert_eq!(status, "hr_approved");
        
        // Step 4: Finance approves
        sqlx::query(
            r#"
            UPDATE leave_requests 
            SET status = 'finance_approved', approved_by_finance = ?, 
                finance_approved_at = ?, current_approval_stage = 'OPERATIONS'
            WHERE id = ?
            "#,
        )
        .bind(&finance_id)
        .bind(chrono::Utc::now().to_rfc3339())
        .bind(&leave_id)
        .execute(&pool)
        .await
        .unwrap();
        
        // Step 5: Operations final approval
        sqlx::query(
            r#"
            UPDATE leave_requests 
            SET status = 'scheduled', approved_by_operations = ?, 
                operations_approved_at = ?, current_approval_stage = 'COMPLETED',
                scheduled_at = ?
            WHERE id = ?
            "#,
        )
        .bind(&operations_id)
        .bind(chrono::Utc::now().to_rfc3339())
        .bind(chrono::Utc::now().to_rfc3339())
        .bind(&leave_id)
        .execute(&pool)
        .await
        .unwrap();
        
        // Verify final state
        let status: String = sqlx::query_scalar("SELECT status FROM leave_requests WHERE id = ?")
            .bind(&leave_id)
            .fetch_one(&pool)
            .await
            .unwrap();
        assert_eq!(status, "scheduled");
        
        let stage: String = sqlx::query_scalar("SELECT current_approval_stage FROM leave_requests WHERE id = ?")
            .bind(&leave_id)
            .fetch_one(&pool)
            .await
            .unwrap();
        assert_eq!(stage, "COMPLETED");
    }

    #[tokio::test]
    async fn test_leave_rejection() {
        let pool = setup_test_db().await;
        
        let employee_id = create_test_user(&pool, "employee2@test.com", "contributor").await;
        let manager_id = create_test_user(&pool, "manager2@test.com", "manager").await;
        
        // Create leave request
        let leave_id = Uuid::new_v4().to_string();
        sqlx::query(
            r#"
            INSERT INTO leave_requests (id, employee_id, leave_type, start_date, end_date, 
                                        days_count, status, current_approval_stage, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            "#,
        )
        .bind(&leave_id)
        .bind(&employee_id)
        .bind("Annual Leave")
        .bind("2026-04-01")
        .bind("2026-04-05")
        .bind(5.0)
        .bind("pending")
        .bind("MANAGER")
        .bind(chrono::Utc::now().to_rfc3339())
        .execute(&pool)
        .await
        .unwrap();
        
        // Manager rejects
        sqlx::query(
            r#"
            UPDATE leave_requests 
            SET status = 'rejected', rejected_by = ?, rejection_reason = ?
            WHERE id = ?
            "#,
        )
        .bind(&manager_id)
        .bind("Team is understaffed during this period")
        .bind(&leave_id)
        .execute(&pool)
        .await
        .unwrap();
        
        // Verify rejection
        let status: String = sqlx::query_scalar("SELECT status FROM leave_requests WHERE id = ?")
            .bind(&leave_id)
            .fetch_one(&pool)
            .await
            .unwrap();
        assert_eq!(status, "rejected");
        
        let reason: String = sqlx::query_scalar("SELECT rejection_reason FROM leave_requests WHERE id = ?")
            .bind(&leave_id)
            .fetch_one(&pool)
            .await
            .unwrap();
        assert_eq!(reason, "Team is understaffed during this period");
    }

    #[tokio::test]
    async fn test_expense_approval_with_budget_check() {
        let pool = setup_test_db().await;
        
        let employee_id = create_test_user(&pool, "employee3@test.com", "contributor").await;
        let finance_id = create_test_user(&pool, "finance3@test.com", "finance_manager").await;
        
        // Create department and budget
        let dept_id = Uuid::new_v4().to_string();
        sqlx::query(
            r#"
            INSERT INTO departments (id, name, created_at, updated_at)
            VALUES (?, ?, ?, ?)
            "#,
        )
        .bind(&dept_id)
        .bind("Sales")
        .bind(chrono::Utc::now().to_rfc3339())
        .bind(chrono::Utc::now().to_rfc3339())
        .execute(&pool)
        .await
        .unwrap();
        
        let budget_id = Uuid::new_v4().to_string();
        sqlx::query(
            r#"
            INSERT INTO budgets (id, department_id, category, fiscal_year, 
                                 allocated_amount, spent_amount, currency, 
                                 created_by, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            "#,
        )
        .bind(&budget_id)
        .bind(&dept_id)
        .bind("Travel")
        .bind("2026")
        .bind(10000.0)
        .bind(0.0)
        .bind("USD")
        .bind(&finance_id)
        .bind(chrono::Utc::now().to_rfc3339())
        .bind(chrono::Utc::now().to_rfc3339())
        .execute(&pool)
        .await
        .unwrap();
        
        // Create expense report
        let expense_id = Uuid::new_v4().to_string();
        sqlx::query(
            r#"
            INSERT INTO expense_reports (id, employee_id, title, total_amount, currency, 
                                         category, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            "#,
        )
        .bind(&expense_id)
        .bind(&employee_id)
        .bind("Client visit to NYC")
        .bind(500.0)
        .bind("USD")
        .bind("Travel")
        .bind("draft")
        .bind(chrono::Utc::now().to_rfc3339())
        .execute(&pool)
        .await
        .unwrap();
        
        // Submit for approval
        sqlx::query("UPDATE expense_reports SET status = 'submitted', submitted_at = ? WHERE id = ?")
            .bind(chrono::Utc::now().to_rfc3339())
            .bind(&expense_id)
            .execute(&pool)
            .await
            .unwrap();
        
        // Finance approves
        sqlx::query(
            r#"
            UPDATE expense_reports 
            SET status = 'approved', approved_by = ?, approved_at = ?
            WHERE id = ?
            "#,
        )
        .bind(&finance_id)
        .bind(chrono::Utc::now().to_rfc3339())
        .bind(&expense_id)
        .execute(&pool)
        .await
        .unwrap();
        
        // Update budget spent amount
        sqlx::query(
            r#"
            UPDATE budgets 
            SET spent_amount = spent_amount + ?
            WHERE id = ?
            "#,
        )
        .bind(500.0)
        .bind(&budget_id)
        .execute(&pool)
        .await
        .unwrap();
        
        // Verify
        let status: String = sqlx::query_scalar("SELECT status FROM expense_reports WHERE id = ?")
            .bind(&expense_id)
            .fetch_one(&pool)
            .await
            .unwrap();
        assert_eq!(status, "approved");
        
        let spent: f64 = sqlx::query_scalar("SELECT spent_amount FROM budgets WHERE id = ?")
            .bind(&budget_id)
            .fetch_one(&pool)
            .await
            .unwrap();
        assert_eq!(spent, 500.0);
    }
}
