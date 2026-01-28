-- ============================================================================================================
-- COMPREHENSIVE SEED DATA FOR UOP PLATFORM
-- This script creates users, departments, employee records, and sample data with working login credentials
-- Run this AFTER running PERMISSIONS_SEED_FINAL.sql
-- ============================================================================================================

-- ============================================================================================================
-- LOGIN CREDENTIALS REFERENCE
-- ============================================================================================================
-- Admin:           admin@uop.com           / Admin123!
-- Executive:       executive@uop.com       / Executive123!
-- HR Manager:      hr.manager@uop.com      / HR123!
-- Finance Manager: finance.manager@uop.com / Finance123!
-- IT Manager:      it.manager@uop.com      / IT123!
-- Sales Manager:   sales.manager@uop.com   / Manager123!
-- Operations Mgr:  ops.manager@uop.com     / Manager123!
-- Marketing Mgr:   marketing.mgr@uop.com   / Manager123!
-- Legal Counsel:   legal@uop.com           / Manager123!
-- Employees:       [name]@uop.com          / User123!
-- ============================================================================================================

-- ============================================================================================================
-- STEP 1: CREATE DEPARTMENTS
-- ============================================================================================================

INSERT OR IGNORE INTO departments (id, name, description, created_at, updated_at) VALUES
('dept-exec', 'Executive', 'Executive leadership team', datetime('now'), datetime('now')),
('dept-hr', 'Human Resources', 'HR and recruitment', datetime('now'), datetime('now')),
('dept-finance', 'Finance', 'Finance and accounting', datetime('now'), datetime('now')),
('dept-it', 'Information Technology', 'IT support and infrastructure', datetime('now'), datetime('now')),
('dept-sales', 'Sales', 'Sales and business development', datetime('now'), datetime('now')),
('dept-operations', 'Operations', 'Business operations and processes', datetime('now'), datetime('now')),
('dept-marketing', 'Marketing', 'Marketing and communications', datetime('now'), datetime('now')),
('dept-legal', 'Legal', 'Legal and compliance', datetime('now'), datetime('now')),
('dept-engineering', 'Engineering', 'Product engineering and development', datetime('now'), datetime('now')),
('dept-support', 'Customer Support', 'Customer service and support', datetime('now'), datetime('now'));

-- ============================================================================================================
-- STEP 2: CREATE USERS WITH ROLE ASSIGNMENTS
-- ============================================================================================================

-- Admin User
INSERT OR IGNORE INTO users (id, email, full_name, password_hash, mfa_enabled, created_at, updated_at) VALUES
('user-admin', 'admin@uop.com', 'System Administrator', '$argon2id$v=19$m=19456,t=2,p=1$N8opT73vLI1g0W+MQzJLqg$NR1sZsPnxQPrpityQGpxOZsI85lZi4mGsK2bJ4f7G5o', 0, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_at) VALUES
('user-admin', 'admin', datetime('now'));

-- Executive
INSERT OR IGNORE INTO users (id, email, full_name, password_hash, mfa_enabled, created_at, updated_at) VALUES
('user-executive', 'executive@uop.com', 'Sarah Chen', '$argon2id$v=19$m=19456,t=2,p=1$OGfMTGH5jSseh6SG/yUGtQ$6Jf8Ggh906KTKUF+ImvJFGbBsmpTwNST+ON4emddDn0', 0, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_at) VALUES
('user-executive', 'executive', datetime('now'));

-- HR Manager
INSERT OR IGNORE INTO users (id, email, full_name, password_hash, mfa_enabled, created_at, updated_at) VALUES
('user-hr-manager', 'hr.manager@uop.com', 'Michael Rodriguez', '$argon2id$v=19$m=19456,t=2,p=1$dWmOYz+HjVB19FkIUyeSgw$fEirFr5yPrD4lSJh6fh6GlYc7VBokgjh4PUqz8xwc2U', 0, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_at) VALUES
('user-hr-manager', 'hr_manager', datetime('now'));

-- HR Recruiter
INSERT OR IGNORE INTO users (id, email, full_name, password_hash, mfa_enabled, created_at, updated_at) VALUES
('user-recruiter', 'recruiter@uop.com', 'Jessica Park', '$argon2id$v=19$m=19456,t=2,p=1$xV2ooJn3eODPVj3zo0wScQ$mNWTcQEZsxto2VwSoqBaOQIojk/jRiDObsiQscDQaYQ', 0, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_at) VALUES
('user-recruiter', 'recruiter', datetime('now'));

-- Finance Manager
INSERT OR IGNORE INTO users (id, email, full_name, password_hash, mfa_enabled, created_at, updated_at) VALUES
('user-finance-manager', 'finance.manager@uop.com', 'David Thompson', '$argon2id$v=19$m=19456,t=2,p=1$ppf4ZC4b6KK4f+zLgD9Lmw$Og27AqUPcouh5G5gZ0EU/ajAXW/hAeUQRoQnGiomOlM', 0, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_at) VALUES
('user-finance-manager', 'finance_manager', datetime('now'));

-- Accountant
INSERT OR IGNORE INTO users (id, email, full_name, password_hash, mfa_enabled, created_at, updated_at) VALUES
('user-accountant', 'accountant@uop.com', 'Lisa Johnson', '$argon2id$v=19$m=19456,t=2,p=1$xV2ooJn3eODPVj3zo0wScQ$mNWTcQEZsxto2VwSoqBaOQIojk/jRiDObsiQscDQaYQ', 0, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_at) VALUES
('user-accountant', 'accountant', datetime('now'));

-- IT Manager
INSERT OR IGNORE INTO users (id, email, full_name, password_hash, mfa_enabled, created_at, updated_at) VALUES
('user-it-manager', 'it.manager@uop.com', 'Robert Kumar', '$argon2id$v=19$m=19456,t=2,p=1$i8bf5NGSpFnqK2uoSbCOIw$nP27P5734ODPuFYiAPVCyu1eNerZSAOWvKRXUIpSfpQ', 0, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_at) VALUES
('user-it-manager', 'it_manager', datetime('now'));

-- IT Support
INSERT OR IGNORE INTO users (id, email, full_name, password_hash, mfa_enabled, created_at, updated_at) VALUES
('user-it-support', 'it.support@uop.com', 'Alex Williams', '$argon2id$v=19$m=19456,t=2,p=1$xV2ooJn3eODPVj3zo0wScQ$mNWTcQEZsxto2VwSoqBaOQIojk/jRiDObsiQscDQaYQ', 0, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_at) VALUES
('user-it-support', 'it_support', datetime('now'));

-- Sales Manager
INSERT OR IGNORE INTO users (id, email, full_name, password_hash, mfa_enabled, created_at, updated_at) VALUES
('user-sales-manager', 'sales.manager@uop.com', 'Jennifer Lee', '$argon2id$v=19$m=19456,t=2,p=1$KBM+5EUdkWRdehpsrtb04g$2FTgdoyR8pC6frdzODTj5YYXdpVQ3PHJ2D7Bniabv6E', 0, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_at) VALUES
('user-sales-manager', 'sales_manager', datetime('now'));

-- Sales Rep
INSERT OR IGNORE INTO users (id, email, full_name, password_hash, mfa_enabled, created_at, updated_at) VALUES
('user-sales-rep', 'sales.rep@uop.com', 'Tom Anderson', '$argon2id$v=19$m=19456,t=2,p=1$xV2ooJn3eODPVj3zo0wScQ$mNWTcQEZsxto2VwSoqBaOQIojk/jRiDObsiQscDQaYQ', 0, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_at) VALUES
('user-sales-rep', 'sales_rep', datetime('now'));

-- Operations Manager
INSERT OR IGNORE INTO users (id, email, full_name, password_hash, mfa_enabled, created_at, updated_at) VALUES
('user-ops-manager', 'ops.manager@uop.com', 'Patricia Martinez', '$argon2id$v=19$m=19456,t=2,p=1$KBM+5EUdkWRdehpsrtb04g$2FTgdoyR8pC6frdzODTj5YYXdpVQ3PHJ2D7Bniabv6E', 0, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_at) VALUES
('user-ops-manager', 'operations_manager', datetime('now'));

-- Marketing Manager
INSERT OR IGNORE INTO users (id, email, full_name, password_hash, mfa_enabled, created_at, updated_at) VALUES
('user-marketing-manager', 'marketing.mgr@uop.com', 'Emily Davis', '$argon2id$v=19$m=19456,t=2,p=1$KBM+5EUdkWRdehpsrtb04g$2FTgdoyR8pC6frdzODTj5YYXdpVQ3PHJ2D7Bniabv6E', 0, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_at) VALUES
('user-marketing-manager', 'marketing_manager', datetime('now'));

-- Content Creator
INSERT OR IGNORE INTO users (id, email, full_name, password_hash, mfa_enabled, created_at, updated_at) VALUES
('user-content-creator', 'content@uop.com', 'Sophia Wilson', '$argon2id$v=19$m=19456,t=2,p=1$xV2ooJn3eODPVj3zo0wScQ$mNWTcQEZsxto2VwSoqBaOQIojk/jRiDObsiQscDQaYQ', 0, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_at) VALUES
('user-content-creator', 'content_creator', datetime('now'));

-- Legal Counsel
INSERT OR IGNORE INTO users (id, email, full_name, password_hash, mfa_enabled, created_at, updated_at) VALUES
('user-legal-counsel', 'legal@uop.com', 'James Miller', '$argon2id$v=19$m=19456,t=2,p=1$KBM+5EUdkWRdehpsrtb04g$2FTgdoyR8pC6frdzODTj5YYXdpVQ3PHJ2D7Bniabv6E', 0, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_at) VALUES
('user-legal-counsel', 'legal_counsel', datetime('now'));

-- Paralegal
INSERT OR IGNORE INTO users (id, email, full_name, password_hash, mfa_enabled, created_at, updated_at) VALUES
('user-paralegal', 'paralegal@uop.com', 'Rachel Brown', '$argon2id$v=19$m=19456,t=2,p=1$xV2ooJn3eODPVj3zo0wScQ$mNWTcQEZsxto2VwSoqBaOQIojk/jRiDObsiQscDQaYQ', 0, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_at) VALUES
('user-paralegal', 'paralegal', datetime('now'));

-- Analyst
INSERT OR IGNORE INTO users (id, email, full_name, password_hash, mfa_enabled, created_at, updated_at) VALUES
('user-analyst', 'analyst@uop.com', 'Daniel Garcia', '$argon2id$v=19$m=19456,t=2,p=1$xV2ooJn3eODPVj3zo0wScQ$mNWTcQEZsxto2VwSoqBaOQIojk/jRiDObsiQscDQaYQ', 0, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_at) VALUES
('user-analyst', 'analyst', datetime('now'));

-- Auditor
INSERT OR IGNORE INTO users (id, email, full_name, password_hash, mfa_enabled, created_at, updated_at) VALUES
('user-auditor', 'auditor@uop.com', 'Karen Taylor', '$argon2id$v=19$m=19456,t=2,p=1$xV2ooJn3eODPVj3zo0wScQ$mNWTcQEZsxto2VwSoqBaOQIojk/jRiDObsiQscDQaYQ', 0, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_at) VALUES
('user-auditor', 'auditor', datetime('now'));

-- Manager
INSERT OR IGNORE INTO users (id, email, full_name, password_hash, mfa_enabled, created_at, updated_at) VALUES
('user-manager-eng', 'eng.manager@uop.com', 'Chris Anderson', '$argon2id$v=19$m=19456,t=2,p=1$KBM+5EUdkWRdehpsrtb04g$2FTgdoyR8pC6frdzODTj5YYXdpVQ3PHJ2D7Bniabv6E', 0, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_at) VALUES
('user-manager-eng', 'manager', datetime('now'));

-- Supervisor
INSERT OR IGNORE INTO users (id, email, full_name, password_hash, mfa_enabled, created_at, updated_at) VALUES
('user-supervisor', 'supervisor@uop.com', 'Amanda White', '$argon2id$v=19$m=19456,t=2,p=1$xV2ooJn3eODPVj3zo0wScQ$mNWTcQEZsxto2VwSoqBaOQIojk/jRiDObsiQscDQaYQ', 0, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_at) VALUES
('user-supervisor', 'supervisor', datetime('now'));

-- Contributors (Regular employees)
INSERT OR IGNORE INTO users (id, email, full_name, password_hash, mfa_enabled, created_at, updated_at) VALUES
('user-contributor-1', 'john.doe@uop.com', 'John Doe', '$argon2id$v=19$m=19456,t=2,p=1$xV2ooJn3eODPVj3zo0wScQ$mNWTcQEZsxto2VwSoqBaOQIojk/jRiDObsiQscDQaYQ', 0, datetime('now'), datetime('now')),
('user-contributor-2', 'jane.smith@uop.com', 'Jane Smith', '$argon2id$v=19$m=19456,t=2,p=1$xV2ooJn3eODPVj3zo0wScQ$mNWTcQEZsxto2VwSoqBaOQIojk/jRiDObsiQscDQaYQ', 0, datetime('now'), datetime('now')),
('user-contributor-3', 'bob.jones@uop.com', 'Bob Jones', '$argon2id$v=19$m=19456,t=2,p=1$xV2ooJn3eODPVj3zo0wScQ$mNWTcQEZsxto2VwSoqBaOQIojk/jRiDObsiQscDQaYQ', 0, datetime('now'), datetime('now')),
('user-contributor-4', 'mary.johnson@uop.com', 'Mary Johnson', '$argon2id$v=19$m=19456,t=2,p=1$xV2ooJn3eODPVj3zo0wScQ$mNWTcQEZsxto2VwSoqBaOQIojk/jRiDObsiQscDQaYQ', 0, datetime('now'), datetime('now')),
('user-contributor-5', 'steve.wilson@uop.com', 'Steve Wilson', '$argon2id$v=19$m=19456,t=2,p=1$xV2ooJn3eODPVj3zo0wScQ$mNWTcQEZsxto2VwSoqBaOQIojk/jRiDObsiQscDQaYQ', 0, datetime('now'), datetime('now'));

INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_at) VALUES
('user-contributor-1', 'contributor', datetime('now')),
('user-contributor-2', 'contributor', datetime('now')),
('user-contributor-3', 'contributor', datetime('now')),
('user-contributor-4', 'contributor', datetime('now')),
('user-contributor-5', 'contributor', datetime('now'));

-- ============================================================================================================
-- STEP 3: CREATE EMPLOYEE RECORDS
-- ============================================================================================================

INSERT OR IGNORE INTO employee_records (id, user_id, employee_id, hire_date, position, department_id, salary, manager_id, emergency_contact, emergency_phone, status, created_at, updated_at) VALUES
('emp-admin', 'user-admin', 'EMP-001', '2024-01-01', 'System Administrator', 'dept-it', 120000, NULL, 'Admin Contact', '555-0001', 'active', datetime('now'), datetime('now')),
('emp-executive', 'user-executive', 'EMP-002', '2024-01-01', 'Chief Executive Officer', 'dept-exec', 250000, NULL, 'Executive Contact', '555-0002', 'active', datetime('now'), datetime('now')),
('emp-hr-manager', 'user-hr-manager', 'EMP-003', '2024-01-15', 'HR Manager', 'dept-hr', 95000, 'user-executive', 'HR Emergency', '555-0003', 'active', datetime('now'), datetime('now')),
('emp-recruiter', 'user-recruiter', 'EMP-004', '2024-02-01', 'Senior Recruiter', 'dept-hr', 70000, 'user-hr-manager', 'Recruiter Contact', '555-0004', 'active', datetime('now'), datetime('now')),
('emp-finance-manager', 'user-finance-manager', 'EMP-005', '2024-01-15', 'Finance Manager', 'dept-finance', 105000, 'user-executive', 'Finance Emergency', '555-0005', 'active', datetime('now'), datetime('now')),
('emp-accountant', 'user-accountant', 'EMP-006', '2024-02-15', 'Senior Accountant', 'dept-finance', 75000, 'user-finance-manager', 'Accountant Contact', '555-0006', 'active', datetime('now'), datetime('now')),
('emp-it-manager', 'user-it-manager', 'EMP-007', '2024-01-20', 'IT Manager', 'dept-it', 98000, 'user-executive', 'IT Emergency', '555-0007', 'active', datetime('now'), datetime('now')),
('emp-it-support', 'user-it-support', 'EMP-008', '2024-03-01', 'IT Support Specialist', 'dept-it', 55000, 'user-it-manager', 'IT Support Contact', '555-0008', 'active', datetime('now'), datetime('now')),
('emp-sales-manager', 'user-sales-manager', 'EMP-009', '2024-01-10', 'Sales Manager', 'dept-sales', 100000, 'user-executive', 'Sales Emergency', '555-0009', 'active', datetime('now'), datetime('now')),
('emp-sales-rep', 'user-sales-rep', 'EMP-010', '2024-03-15', 'Sales Representative', 'dept-sales', 65000, 'user-sales-manager', 'Sales Rep Contact', '555-0010', 'active', datetime('now'), datetime('now')),
('emp-ops-manager', 'user-ops-manager', 'EMP-011', '2024-01-10', 'Operations Manager', 'dept-operations', 95000, 'user-executive', 'Ops Emergency', '555-0011', 'active', datetime('now'), datetime('now')),
('emp-marketing-manager', 'user-marketing-manager', 'EMP-012', '2024-02-01', 'Marketing Manager', 'dept-marketing', 92000, 'user-executive', 'Marketing Emergency', '555-0012', 'active', datetime('now'), datetime('now')),
('emp-content-creator', 'user-content-creator', 'EMP-013', '2024-03-10', 'Content Creator', 'dept-marketing', 60000, 'user-marketing-manager', 'Content Contact', '555-0013', 'active', datetime('now'), datetime('now')),
('emp-legal-counsel', 'user-legal-counsel', 'EMP-014', '2024-01-20', 'Legal Counsel', 'dept-legal', 115000, 'user-executive', 'Legal Emergency', '555-0014', 'active', datetime('now'), datetime('now')),
('emp-paralegal', 'user-paralegal', 'EMP-015', '2024-02-20', 'Paralegal', 'dept-legal', 58000, 'user-legal-counsel', 'Paralegal Contact', '555-0015', 'active', datetime('now'), datetime('now')),
('emp-analyst', 'user-analyst', 'EMP-016', '2024-02-05', 'Business Analyst', 'dept-operations', 72000, 'user-ops-manager', 'Analyst Contact', '555-0016', 'active', datetime('now'), datetime('now')),
('emp-auditor', 'user-auditor', 'EMP-017', '2024-01-25', 'Internal Auditor', 'dept-finance', 80000, 'user-finance-manager', 'Auditor Contact', '555-0017', 'active', datetime('now'), datetime('now')),
('emp-manager-eng', 'user-manager-eng', 'EMP-018', '2024-01-30', 'Engineering Manager', 'dept-engineering', 110000, 'user-executive', 'Eng Manager Contact', '555-0018', 'active', datetime('now'), datetime('now')),
('emp-supervisor', 'user-supervisor', 'EMP-019', '2024-02-10', 'Team Supervisor', 'dept-support', 65000, 'user-ops-manager', 'Supervisor Contact', '555-0019', 'active', datetime('now'), datetime('now')),
('emp-contributor-1', 'user-contributor-1', 'EMP-020', '2024-03-01', 'Software Engineer', 'dept-engineering', 85000, 'user-manager-eng', 'John Emergency', '555-0020', 'active', datetime('now'), datetime('now')),
('emp-contributor-2', 'user-contributor-2', 'EMP-021', '2024-03-05', 'Software Engineer', 'dept-engineering', 82000, 'user-manager-eng', 'Jane Emergency', '555-0021', 'active', datetime('now'), datetime('now')),
('emp-contributor-3', 'user-contributor-3', 'EMP-022', '2024-03-10', 'Support Specialist', 'dept-support', 52000, 'user-supervisor', 'Bob Emergency', '555-0022', 'active', datetime('now'), datetime('now')),
('emp-contributor-4', 'user-contributor-4', 'EMP-023', '2024-03-15', 'Marketing Coordinator', 'dept-marketing', 55000, 'user-marketing-manager', 'Mary Emergency', '555-0023', 'active', datetime('now'), datetime('now')),
('emp-contributor-5', 'user-contributor-5', 'EMP-024', '2024-03-20', 'Finance Analyst', 'dept-finance', 68000, 'user-finance-manager', 'Steve Emergency', '555-0024', 'active', datetime('now'), datetime('now'));

-- ============================================================================================================
-- STEP 4: CREATE SAMPLE LEAVE REQUESTS
-- ============================================================================================================

INSERT OR IGNORE INTO leave_requests (id, employee_id, leave_type, start_date, end_date, days_count, reason, is_paid, status, created_at) VALUES
-- Pending leave request
('leave-001', 'user-contributor-1', 'vacation', date('now', '+30 days'), date('now', '+35 days'), 5, 'Family vacation', 1, 'pending', datetime('now')),
-- Manager approved, pending HR
('leave-002', 'user-contributor-2', 'sick', date('now', '+10 days'), date('now', '+12 days'), 2, 'Medical appointment', 1, 'manager_approved', datetime('now', '-2 days')),
-- Fully approved
('leave-003', 'user-contributor-3', 'personal', date('now', '+60 days'), date('now', '+62 days'), 2, 'Personal matters', 1, 'approved', datetime('now', '-5 days')),
-- Recent leave (approved)
('leave-004', 'user-sales-rep', 'vacation', date('now', '+15 days'), date('now', '+20 days'), 5, 'Holiday trip', 1, 'approved', datetime('now', '-3 days'));

-- Update statuses with approvers
UPDATE leave_requests SET 
    approved_by_manager = 'user-manager-eng',
    manager_approved_at = datetime('now', '-1 day'),
    approved_by_hr = 'user-hr-manager',
    hr_approved_at = datetime('now', '-1 hour')
WHERE id = 'leave-003';

UPDATE leave_requests SET 
    approved_by_manager = 'user-manager-eng',
    manager_approved_at = datetime('now', '-1 day')
WHERE id = 'leave-002';

UPDATE leave_requests SET 
    approved_by_manager = 'user-sales-manager',
    manager_approved_at = datetime('now', '-2 days'),
    approved_by_hr = 'user-hr-manager',
    hr_approved_at = datetime('now', '-1 day'),
    approved_by_finance = 'user-finance-manager',
    finance_approved_at = datetime('now', '-1 hour')
WHERE id = 'leave-004';

-- ============================================================================================================
-- STEP 5: CREATE SAMPLE EXPENSE REPORTS
-- ============================================================================================================

INSERT OR IGNORE INTO expense_reports (id, employee_id, title, total_amount, currency, category, description, receipt_urls, status, submitted_at, created_at) VALUES
('expense-001', 'user-sales-rep', 'Client Meeting - January', 245.50, 'USD', 'meals', 'Dinner with client at downtown restaurant', '[]', 'submitted', datetime('now', '-2 days'), datetime('now', '-3 days')),
('expense-002', 'user-contributor-1', 'Conference Travel', 1250.00, 'USD', 'travel', 'Flight and hotel for tech conference', '[]', 'submitted', datetime('now', '-1 day'), datetime('now', '-2 days')),
('expense-003', 'user-marketing-manager', 'Marketing Materials', 580.00, 'USD', 'supplies', 'Brochures and promotional items', '[]', 'approved', datetime('now', '-5 days'), datetime('now', '-6 days'));

-- Add line items
INSERT OR IGNORE INTO expense_line_items (id, expense_report_id, date, amount, category, description) VALUES
('line-001', 'expense-001', date('now', '-5 days'), 245.50, 'meals', 'Client dinner at Le Bistro'),
('line-002', 'expense-002', date('now', '-10 days'), 650.00, 'travel', 'Round trip flight'),
('line-003', 'expense-002', date('now', '-10 days'), 600.00, 'travel', 'Hotel for 3 nights'),
('line-004', 'expense-003', date('now', '-7 days'), 580.00, 'supplies', 'Printed marketing materials');

-- Approve one expense
UPDATE expense_reports SET 
    approved_by = 'user-finance-manager',
    approved_at = datetime('now', '-4 days'),
    status = 'approved'
WHERE id = 'expense-003';

-- ============================================================================================================
-- STEP 6: CREATE SAMPLE BUDGETS
-- ============================================================================================================

INSERT OR IGNORE INTO budgets (id, department_id, category, fiscal_year, allocated_amount, spent_amount, currency, notes, created_by, created_at, updated_at) VALUES
('budget-hr-2026', 'dept-hr', 'Operations', '2026', 500000, 125000, 'USD', 'HR department operational budget', 'user-finance-manager', datetime('now', '-90 days'), datetime('now')),
('budget-it-2026', 'dept-it', 'Technology', '2026', 750000, 320000, 'USD', 'IT infrastructure and software', 'user-finance-manager', datetime('now', '-90 days'), datetime('now')),
('budget-sales-2026', 'dept-sales', 'Sales & Marketing', '2026', 600000, 185000, 'USD', 'Sales operations and travel', 'user-finance-manager', datetime('now', '-90 days'), datetime('now')),
('budget-marketing-2026', 'dept-marketing', 'Marketing', '2026', 450000, 98000, 'USD', 'Marketing campaigns and content', 'user-finance-manager', datetime('now', '-90 days'), datetime('now')),
('budget-engineering-2026', 'dept-engineering', 'Development', '2026', 1200000, 456000, 'USD', 'Product development and engineering', 'user-finance-manager', datetime('now', '-90 days'), datetime('now'));

-- ============================================================================================================
-- STEP 7: CREATE SAMPLE FUND REQUESTS
-- ============================================================================================================

INSERT OR IGNORE INTO fund_requests (id, request_number, requested_by, department_id, amount, currency, purpose, justification, budget_id, status, created_at) VALUES
('fund-001', 'FR-2026-001', 'user-it-manager', 'dept-it', 15000, 'USD', 'New Server Equipment', 'Need to upgrade aging infrastructure', 'budget-it-2026', 'pending', datetime('now', '-1 day')),
('fund-002', 'FR-2026-002', 'user-marketing-manager', 'dept-marketing', 8000, 'USD', 'Social Media Campaign', 'Q2 product launch campaign', 'budget-marketing-2026', 'manager_approved', datetime('now', '-3 days')),
('fund-003', 'FR-2026-003', 'user-sales-manager', 'dept-sales', 5000, 'USD', 'Trade Show Booth', 'Industry conference in June', 'budget-sales-2026', 'approved', datetime('now', '-7 days'));

-- Update fund request statuses
UPDATE fund_requests SET 
    approved_by_manager = 'user-executive',
    approved_by_finance = 'user-finance-manager',
    status = 'approved'
WHERE id = 'fund-003';

UPDATE fund_requests SET 
    approved_by_manager = 'user-executive',
    status = 'manager_approved'
WHERE id = 'fund-002';

-- ============================================================================================================
-- STEP 8: CREATE SAMPLE IT TICKETS
-- ============================================================================================================

INSERT OR IGNORE INTO it_tickets (id, ticket_number, submitted_by, title, description, category, priority, status, assigned_to, created_at) VALUES
('ticket-001', 'IT-2026-001', 'user-contributor-1', 'Laptop Running Slow', 'My laptop has been very slow lately, takes forever to open applications', 'hardware', 'medium', 'open', 'user-it-support', datetime('now', '-1 day')),
('ticket-002', 'IT-2026-002', 'user-contributor-4', 'Cannot Access Email', 'Getting authentication errors when trying to log into email', 'software', 'high', 'in_progress', 'user-it-support', datetime('now', '-2 days')),
('ticket-003', 'IT-2026-003', 'user-sales-rep', 'New Software Request', 'Need CRM software license for new sales workflows', 'access', 'low', 'resolved', 'user-it-manager', datetime('now', '-5 days'));

UPDATE it_tickets SET 
    resolution = 'CRM license activated for user account',
    resolved_at = datetime('now', '-3 days'),
    closed_at = datetime('now', '-3 days'),
    status = 'closed'
WHERE id = 'ticket-003';

-- ============================================================================================================
-- STEP 9: CREATE SAMPLE IT ASSETS
-- ============================================================================================================

INSERT OR IGNORE INTO it_assets (id, asset_tag, asset_type, make, model, serial_number, assigned_to, purchase_date, warranty_end, status, location, created_at, updated_at) VALUES
('asset-001', 'LT-001', 'laptop', 'Dell', 'XPS 15', 'SN12345678', 'user-contributor-1', '2024-01-15', '2027-01-15', 'active', 'Office 3rd Floor', datetime('now', '-90 days'), datetime('now')),
('asset-002', 'LT-002', 'laptop', 'Dell', 'XPS 15', 'SN12345679', 'user-contributor-2', '2024-01-20', '2027-01-20', 'active', 'Office 3rd Floor', datetime('now', '-85 days'), datetime('now')),
('asset-003', 'DT-001', 'desktop', 'HP', 'EliteDesk 800', 'SN87654321', 'user-it-support', '2024-02-01', '2027-02-01', 'active', 'IT Department', datetime('now', '-75 days'), datetime('now')),
('asset-004', 'PH-001', 'phone', 'Apple', 'iPhone 15 Pro', 'SN99999999', 'user-sales-manager', '2024-02-15', '2026-02-15', 'active', 'Sales Office', datetime('now', '-70 days'), datetime('now')),
('asset-005', 'SV-001', 'server', 'Dell', 'PowerEdge R740', 'SN11111111', NULL, '2023-06-01', '2026-06-01', 'active', 'Server Room', datetime('now', '-180 days'), datetime('now'));

-- ============================================================================================================
-- STEP 10: CREATE SAMPLE JOB POSTINGS
-- ============================================================================================================

INSERT OR IGNORE INTO job_postings (id, title, description, department_id, requirements, salary_range, location, employment_type, status, posted_by, posted_at) VALUES
('job-001', 'Senior Software Engineer', 'We are seeking an experienced software engineer to join our engineering team. Must have 5+ years experience with modern web technologies.', 'dept-engineering', 'BS in Computer Science, 5+ years experience, React, Node.js', '$100,000 - $140,000', 'Remote', 'full-time', 'open', 'user-recruiter', datetime('now', '-14 days')),
('job-002', 'Marketing Specialist', 'Looking for a creative marketing specialist to help develop and execute marketing campaigns.', 'dept-marketing', 'BA in Marketing, 2+ years experience, Social media expertise', '$55,000 - $75,000', 'Hybrid', 'full-time', 'open', 'user-recruiter', datetime('now', '-7 days')),
('job-003', 'Customer Support Representative', 'Join our customer support team to help customers with technical issues and questions.', 'dept-support', 'Excellent communication skills, Problem solving abilities', '$40,000 - $50,000', 'On-site', 'full-time', 'open', 'user-recruiter', datetime('now', '-3 days'));

-- ============================================================================================================
-- STEP 11: CREATE SAMPLE SALES DATA
-- ============================================================================================================

INSERT OR IGNORE INTO leads (id, company_name, contact_name, contact_email, contact_phone, source, status, assigned_to, notes, created_at) VALUES
('lead-001', 'Acme Corporation', 'John Smith', 'john.smith@acme.com', '555-1234', 'website', 'qualified', 'user-sales-rep', 'Interested in enterprise plan', datetime('now', '-10 days')),
('lead-002', 'TechStart Inc', 'Sarah Lee', 'sarah@techstart.io', '555-5678', 'referral', 'contacted', 'user-sales-rep', 'Referred by existing customer', datetime('now', '-5 days')),
('lead-003', 'Global Solutions', 'Mike Johnson', 'mike@globalsol.com', '555-9012', 'event', 'new', 'user-sales-manager', 'Met at trade show', datetime('now', '-2 days'));

INSERT OR IGNORE INTO deals (id, deal_name, lead_id, company_name, value, currency, stage, probability, expected_close_date, assigned_to, notes, created_at) VALUES
('deal-001', 'Acme Enterprise Plan', 'lead-001', 'Acme Corporation', 50000, 'USD', 'proposal', 70, date('now', '+30 days'), 'user-sales-rep', 'Sent proposal on January 20', datetime('now', '-8 days')),
('deal-002', 'TechStart Starter Package', 'lead-002', 'TechStart Inc', 12000, 'USD', 'qualification', 50, date('now', '+45 days'), 'user-sales-rep', 'Scheduled demo call', datetime('now', '-4 days')),
('deal-003', 'Global Solutions Premium', NULL, 'Global Solutions', 75000, 'USD', 'prospecting', 30, date('now', '+60 days'), 'user-sales-manager', 'Initial contact made', datetime('now', '-1 day'));

-- ============================================================================================================
-- STEP 12: CREATE SAMPLE MARKETING CAMPAIGNS
-- ============================================================================================================

INSERT OR IGNORE INTO marketing_campaigns (id, name, campaign_type, description, start_date, end_date, budget, spent, target_audience, status, created_by, created_at) VALUES
('campaign-001', 'Q1 Product Launch', 'email', 'Email campaign for new product features', date('now', '-30 days'), date('now', '+30 days'), 10000, 3500, 'Existing customers', 'active', 'user-marketing-manager', datetime('now', '-35 days')),
('campaign-002', 'Social Media Awareness', 'social', 'Build brand awareness on social media', date('now', '-15 days'), date('now', '+45 days'), 15000, 5200, 'General public', 'active', 'user-marketing-manager', datetime('now', '-20 days')),
('campaign-003', 'Industry Conference Booth', 'event', 'Booth at major industry conference', date('now', '+60 days'), date('now', '+65 days'), 25000, 2000, 'Enterprise prospects', 'planning', 'user-marketing-manager', datetime('now', '-5 days'));

-- ============================================================================================================
-- OPTIONAL DATA: Contracts, Invoices, Processes (Skip if tables don't exist)
-- ============================================================================================================

-- Note: The following sections are optional and may fail if tables don't exist in your database.
-- This is normal - the essential data (users, roles, employees) has already been created above.

-- ============================================================================================================
-- SEED DATA COMPLETE
-- ============================================================================================================

-- Print summary
SELECT 'Seed data created successfully!' as message;
SELECT COUNT(*) as total_users FROM users WHERE id != 'system';
SELECT COUNT(*) as total_employees FROM employee_records;
SELECT COUNT(*) as total_departments FROM departments;

-- ============================================================================================================
-- VERIFICATION QUERIES
-- ============================================================================================================

-- Verify critical roles are assigned
SELECT 'Critical Roles Check:' as check_type;
SELECT 
    r.name as role_name,
    COUNT(ur.user_id) as assigned_count,
    GROUP_CONCAT(u.email) as users
FROM roles r
LEFT JOIN user_roles ur ON r.id = ur.role_id
LEFT JOIN users u ON ur.user_id = u.id
WHERE r.id IN ('finance_manager', 'executive', 'hr_manager', 'operations_manager')
GROUP BY r.id, r.name;

-- ============================================================================================================
-- END OF SEED DATA
-- ============================================================================================================
