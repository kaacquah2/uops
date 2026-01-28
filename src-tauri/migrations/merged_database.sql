-- ============================================================================================================
-- UNIFIED DATABASE MIGRATION FILE
-- Consolidated from migrations 006 through 016
-- This file contains all database schema definitions, indexes, views, and seed data
-- ============================================================================================================

-- ============================================================================================================
-- SYSTEM USER (required for system-generated records)
-- Must be created BEFORE any tables that reference it via foreign keys
-- ============================================================================================================

INSERT OR IGNORE INTO users (id, email, full_name, password_hash, mfa_enabled, created_at, updated_at) VALUES
('system', 'system@internal', 'System User', '$argon2id$v=19$m=19456,t=2,p=1$system_internal_do_not_login', 0, datetime('now'), datetime('now'));

-- ============================================================================================================
-- MIGRATION 006: CORPORATE DEPARTMENT MODULES
-- HR, Finance, IT, Legal, Operations, Sales, Marketing
-- ============================================================================================================

-- ============================================
-- HR MODULE
-- ============================================

-- Job Postings
CREATE TABLE IF NOT EXISTS job_postings (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    department_id TEXT,
    requirements TEXT,
    salary_range TEXT,
    location TEXT,
    employment_type TEXT, -- full-time, part-time, contract
    status TEXT DEFAULT 'open', -- open, closed, filled
    posted_by TEXT NOT NULL,
    posted_at TEXT NOT NULL,
    closed_at TEXT,
    FOREIGN KEY (department_id) REFERENCES departments(id),
    FOREIGN KEY (posted_by) REFERENCES users(id)
);

-- Job Applications
CREATE TABLE IF NOT EXISTS job_applications (
    id TEXT PRIMARY KEY,
    job_posting_id TEXT NOT NULL,
    applicant_name TEXT NOT NULL,
    applicant_email TEXT NOT NULL,
    applicant_phone TEXT,
    resume_url TEXT,
    cover_letter TEXT,
    status TEXT DEFAULT 'pending', -- pending, reviewing, interview, offer, rejected, hired
    applied_at TEXT NOT NULL,
    reviewed_by TEXT,
    notes TEXT,
    FOREIGN KEY (job_posting_id) REFERENCES job_postings(id),
    FOREIGN KEY (reviewed_by) REFERENCES users(id)
);

-- Employee Records
CREATE TABLE IF NOT EXISTS employee_records (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL UNIQUE,
    employee_id TEXT UNIQUE,
    hire_date TEXT NOT NULL,
    position TEXT NOT NULL,
    department_id TEXT,
    salary REAL,
    manager_id TEXT,
    emergency_contact TEXT,
    emergency_phone TEXT,
    status TEXT DEFAULT 'active', -- active, on_leave, terminated
    termination_date TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (department_id) REFERENCES departments(id),
    FOREIGN KEY (manager_id) REFERENCES users(id)
);

-- Performance Reviews
CREATE TABLE IF NOT EXISTS performance_reviews (
    id TEXT PRIMARY KEY,
    employee_id TEXT NOT NULL,
    reviewer_id TEXT NOT NULL,
    review_period TEXT NOT NULL, -- Q1 2026, 2026 Annual
    rating INTEGER CHECK(rating >= 1 AND rating <= 5),
    strengths TEXT,
    improvements TEXT,
    goals TEXT,
    comments TEXT,
    status TEXT DEFAULT 'draft', -- draft, submitted, completed
    created_at TEXT NOT NULL,
    submitted_at TEXT,
    FOREIGN KEY (employee_id) REFERENCES users(id),
    FOREIGN KEY (reviewer_id) REFERENCES users(id)
);

-- Leave Requests
CREATE TABLE IF NOT EXISTS leave_requests (
    id TEXT PRIMARY KEY,
    employee_id TEXT NOT NULL,
    leave_type TEXT NOT NULL, -- vacation, sick, personal, unpaid
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    days_count REAL NOT NULL,
    reason TEXT,
    is_paid BOOLEAN DEFAULT 1, -- 1 for paid leave, 0 for unpaid
    status TEXT DEFAULT 'pending', -- pending, manager_approved, hr_approved, finance_approved, approved, rejected
    approved_by_manager TEXT,
    manager_approved_at TEXT,
    approved_by_hr TEXT,
    hr_approved_at TEXT,
    approved_by_finance TEXT,
    finance_approved_at TEXT,
    rejected_by TEXT,
    rejection_reason TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (employee_id) REFERENCES users(id),
    FOREIGN KEY (approved_by_manager) REFERENCES users(id),
    FOREIGN KEY (approved_by_hr) REFERENCES users(id),
    FOREIGN KEY (approved_by_finance) REFERENCES users(id),
    FOREIGN KEY (rejected_by) REFERENCES users(id)
);

-- ============================================
-- FINANCE MODULE
-- ============================================

-- Expense Reports
CREATE TABLE IF NOT EXISTS expense_reports (
    id TEXT PRIMARY KEY,
    employee_id TEXT NOT NULL,
    title TEXT NOT NULL,
    total_amount REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    category TEXT NOT NULL, -- travel, meals, supplies, etc.
    description TEXT,
    receipt_urls TEXT, -- JSON array of URLs
    status TEXT DEFAULT 'draft', -- draft, submitted, approved, rejected, paid
    submitted_at TEXT,
    approved_by TEXT,
    approved_at TEXT,
    paid_at TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (employee_id) REFERENCES users(id),
    FOREIGN KEY (approved_by) REFERENCES users(id)
);

-- Expense Line Items
CREATE TABLE IF NOT EXISTS expense_line_items (
    id TEXT PRIMARY KEY,
    expense_report_id TEXT NOT NULL,
    date TEXT NOT NULL,
    amount REAL NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    receipt_url TEXT,
    FOREIGN KEY (expense_report_id) REFERENCES expense_reports(id) ON DELETE CASCADE
);

-- Budgets
CREATE TABLE IF NOT EXISTS budgets (
    id TEXT PRIMARY KEY,
    department_id TEXT,
    category TEXT NOT NULL,
    fiscal_year TEXT NOT NULL,
    allocated_amount REAL NOT NULL,
    spent_amount REAL DEFAULT 0,
    currency TEXT DEFAULT 'USD',
    notes TEXT,
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (department_id) REFERENCES departments(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- Invoices
CREATE TABLE IF NOT EXISTS invoices (
    id TEXT PRIMARY KEY,
    invoice_number TEXT UNIQUE NOT NULL,
    vendor_name TEXT NOT NULL,
    amount REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    due_date TEXT NOT NULL,
    status TEXT DEFAULT 'pending', -- pending, paid, overdue, cancelled
    description TEXT,
    created_by TEXT NOT NULL,
    paid_at TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- Fund Requests
CREATE TABLE IF NOT EXISTS fund_requests (
    id TEXT PRIMARY KEY,
    request_number TEXT UNIQUE NOT NULL,
    requested_by TEXT NOT NULL,
    department_id TEXT,
    amount REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    purpose TEXT NOT NULL,
    justification TEXT,
    budget_id TEXT,
    status TEXT DEFAULT 'pending', -- pending, manager_approved, finance_review, approved, rejected, disbursed
    approved_by_manager TEXT,
    approved_by_finance TEXT,
    rejected_by TEXT,
    rejection_reason TEXT,
    disbursed_at TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (requested_by) REFERENCES users(id),
    FOREIGN KEY (department_id) REFERENCES departments(id),
    FOREIGN KEY (budget_id) REFERENCES budgets(id),
    FOREIGN KEY (approved_by_manager) REFERENCES users(id),
    FOREIGN KEY (approved_by_finance) REFERENCES users(id),
    FOREIGN KEY (rejected_by) REFERENCES users(id)
);

-- Payments
CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY,
    payment_number TEXT UNIQUE NOT NULL,
    payment_type TEXT NOT NULL, -- expense, invoice, fund_request, vendor, transfer
    reference_id TEXT, -- ID of related expense/invoice/fund_request
    payee_name TEXT NOT NULL,
    amount REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    payment_method TEXT NOT NULL, -- bank_transfer, check, credit_card, wire
    bank_account TEXT,
    status TEXT DEFAULT 'pending', -- pending, approved, processing, completed, failed
    created_by TEXT,
    approved_by TEXT,
    processed_by TEXT,
    transaction_id TEXT,
    scheduled_date TEXT,
    completed_at TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (created_by) REFERENCES users(id),
    FOREIGN KEY (approved_by) REFERENCES users(id),
    FOREIGN KEY (processed_by) REFERENCES users(id)
);

-- Bank Reconciliation
CREATE TABLE IF NOT EXISTS bank_reconciliations (
    id TEXT PRIMARY KEY,
    bank_account TEXT NOT NULL,
    statement_date TEXT NOT NULL,
    statement_balance REAL NOT NULL,
    system_balance REAL NOT NULL,
    difference REAL NOT NULL,
    status TEXT DEFAULT 'pending', -- pending, in_progress, reconciled, discrepancy
    reconciled_by TEXT,
    reconciled_at TEXT,
    notes TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (reconciled_by) REFERENCES users(id)
);

-- Bank Transactions (for reconciliation)
CREATE TABLE IF NOT EXISTS bank_transactions (
    id TEXT PRIMARY KEY,
    reconciliation_id TEXT,
    transaction_date TEXT NOT NULL,
    description TEXT NOT NULL,
    amount REAL NOT NULL,
    transaction_type TEXT NOT NULL, -- debit, credit
    reference_number TEXT,
    matched_payment_id TEXT,
    reconciled BOOLEAN DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY (reconciliation_id) REFERENCES bank_reconciliations(id),
    FOREIGN KEY (matched_payment_id) REFERENCES payments(id)
);

-- ============================================
-- IT/HELP DESK MODULE
-- ============================================

-- IT Tickets
CREATE TABLE IF NOT EXISTS it_tickets (
    id TEXT PRIMARY KEY,
    ticket_number TEXT UNIQUE NOT NULL,
    submitted_by TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL, -- hardware, software, network, access
    priority TEXT DEFAULT 'medium', -- low, medium, high, critical
    status TEXT DEFAULT 'open', -- open, in_progress, resolved, closed
    assigned_to TEXT,
    resolution TEXT,
    created_at TEXT NOT NULL,
    resolved_at TEXT,
    closed_at TEXT,
    FOREIGN KEY (submitted_by) REFERENCES users(id),
    FOREIGN KEY (assigned_to) REFERENCES users(id)
);

-- IT Assets
CREATE TABLE IF NOT EXISTS it_assets (
    id TEXT PRIMARY KEY,
    asset_tag TEXT UNIQUE NOT NULL,
    asset_type TEXT NOT NULL, -- laptop, desktop, phone, server
    make TEXT,
    model TEXT,
    serial_number TEXT,
    assigned_to TEXT,
    purchase_date TEXT,
    warranty_end TEXT,
    status TEXT DEFAULT 'active', -- active, maintenance, retired
    location TEXT,
    notes TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (assigned_to) REFERENCES users(id)
);

-- ============================================
-- LEGAL MODULE
-- ============================================

-- Contracts
CREATE TABLE IF NOT EXISTS contracts (
    id TEXT PRIMARY KEY,
    contract_number TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    contract_type TEXT NOT NULL, -- vendor, client, employment, nda
    party_name TEXT NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT,
    value REAL,
    currency TEXT DEFAULT 'USD',
    status TEXT DEFAULT 'draft', -- draft, review, active, expired, terminated
    document_url TEXT,
    created_by TEXT NOT NULL,
    reviewed_by TEXT,
    signed_at TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (created_by) REFERENCES users(id),
    FOREIGN KEY (reviewed_by) REFERENCES users(id)
);

-- Legal Cases
CREATE TABLE IF NOT EXISTS legal_cases (
    id TEXT PRIMARY KEY,
    case_number TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    case_type TEXT NOT NULL, -- litigation, compliance, ip, employment
    description TEXT,
    status TEXT DEFAULT 'open', -- open, in_progress, settled, closed
    priority TEXT DEFAULT 'medium',
    assigned_to TEXT,
    opposing_party TEXT,
    filing_date TEXT,
    resolution TEXT,
    created_at TEXT NOT NULL,
    closed_at TEXT,
    FOREIGN KEY (assigned_to) REFERENCES users(id)
);

-- ============================================
-- OPERATIONS MODULE
-- ============================================

-- Processes
CREATE TABLE IF NOT EXISTS processes (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL,
    owner_id TEXT NOT NULL,
    steps TEXT, -- JSON array of steps
    status TEXT DEFAULT 'active', -- active, deprecated, draft
    version TEXT DEFAULT '1.0',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (owner_id) REFERENCES users(id)
);

-- Process Improvements
CREATE TABLE IF NOT EXISTS process_improvements (
    id TEXT PRIMARY KEY,
    process_id TEXT NOT NULL,
    submitted_by TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    expected_benefit TEXT,
    status TEXT DEFAULT 'submitted', -- submitted, reviewing, approved, implemented, rejected
    reviewed_by TEXT,
    implemented_at TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (process_id) REFERENCES processes(id),
    FOREIGN KEY (submitted_by) REFERENCES users(id),
    FOREIGN KEY (reviewed_by) REFERENCES users(id)
);

-- ============================================
-- SALES MODULE
-- ============================================

-- Leads
CREATE TABLE IF NOT EXISTS leads (
    id TEXT PRIMARY KEY,
    company_name TEXT NOT NULL,
    contact_name TEXT NOT NULL,
    contact_email TEXT,
    contact_phone TEXT,
    source TEXT, -- referral, website, cold_call, event
    status TEXT DEFAULT 'new', -- new, contacted, qualified, unqualified, converted
    assigned_to TEXT,
    notes TEXT,
    created_at TEXT NOT NULL,
    converted_at TEXT,
    FOREIGN KEY (assigned_to) REFERENCES users(id)
);

-- Deals/Opportunities
CREATE TABLE IF NOT EXISTS deals (
    id TEXT PRIMARY KEY,
    deal_name TEXT NOT NULL,
    lead_id TEXT,
    company_name TEXT NOT NULL,
    value REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    stage TEXT DEFAULT 'prospecting', -- prospecting, qualification, proposal, negotiation, closed_won, closed_lost
    probability INTEGER DEFAULT 50,
    expected_close_date TEXT,
    assigned_to TEXT NOT NULL,
    notes TEXT,
    created_at TEXT NOT NULL,
    closed_at TEXT,
    FOREIGN KEY (lead_id) REFERENCES leads(id),
    FOREIGN KEY (assigned_to) REFERENCES users(id)
);

-- Sales Activities
CREATE TABLE IF NOT EXISTS sales_activities (
    id TEXT PRIMARY KEY,
    deal_id TEXT NOT NULL,
    activity_type TEXT NOT NULL, -- call, email, meeting, demo
    subject TEXT NOT NULL,
    description TEXT,
    completed BOOLEAN DEFAULT 0,
    scheduled_at TEXT NOT NULL,
    completed_at TEXT,
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (deal_id) REFERENCES deals(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- ============================================
-- MARKETING MODULE
-- ============================================

-- Campaigns
CREATE TABLE IF NOT EXISTS marketing_campaigns (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    campaign_type TEXT NOT NULL, -- email, social, event, content
    description TEXT,
    start_date TEXT NOT NULL,
    end_date TEXT,
    budget REAL,
    spent REAL DEFAULT 0,
    target_audience TEXT,
    status TEXT DEFAULT 'planning', -- planning, active, paused, completed
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- Campaign Metrics
CREATE TABLE IF NOT EXISTS campaign_metrics (
    id TEXT PRIMARY KEY,
    campaign_id TEXT NOT NULL,
    metric_date TEXT NOT NULL,
    impressions INTEGER DEFAULT 0,
    clicks INTEGER DEFAULT 0,
    conversions INTEGER DEFAULT 0,
    cost REAL DEFAULT 0,
    revenue REAL DEFAULT 0,
    FOREIGN KEY (campaign_id) REFERENCES marketing_campaigns(id) ON DELETE CASCADE
);

-- Content
CREATE TABLE IF NOT EXISTS marketing_content (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    content_type TEXT NOT NULL, -- blog, video, infographic, whitepaper
    content TEXT,
    author_id TEXT NOT NULL,
    status TEXT DEFAULT 'draft', -- draft, review, published
    published_at TEXT,
    tags TEXT, -- JSON array
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (author_id) REFERENCES users(id)
);

-- ============================================================================================================
-- MIGRATION 007: CORPORATE DEPARTMENT ROLES AND PERMISSIONS
-- ============================================================================================================

-- ============================================
-- NEW ROLES
-- ============================================

-- HR Roles
INSERT OR IGNORE INTO roles (id, name, description, permissions, is_default, created_at) VALUES
('hr_manager', 'HR Manager', 'Human Resources management and oversight', '[]', 1, datetime('now')),
('recruiter', 'Recruiter', 'Recruitment and hiring specialist', '[]', 1, datetime('now'));

-- Finance Roles
INSERT OR IGNORE INTO roles (id, name, description, permissions, is_default, created_at) VALUES
('finance_manager', 'Finance Manager', 'Financial management and oversight', '[]', 1, datetime('now')),
('accountant', 'Accountant', 'Accounting and bookkeeping', '[]', 1, datetime('now'));

-- IT Roles
INSERT OR IGNORE INTO roles (id, name, description, permissions, is_default, created_at) VALUES
('it_manager', 'IT Manager', 'IT infrastructure and team management', '[]', 1, datetime('now')),
('it_support', 'IT Support', 'Technical support specialist', '[]', 1, datetime('now'));

-- Legal Roles
INSERT OR IGNORE INTO roles (id, name, description, permissions, is_default, created_at) VALUES
('legal_counsel', 'Legal Counsel', 'Legal affairs and compliance', '[]', 1, datetime('now')),
('paralegal', 'Paralegal', 'Legal assistant and support', '[]', 1, datetime('now'));

-- Operations Roles
INSERT OR IGNORE INTO roles (id, name, description, permissions, is_default, created_at) VALUES
('operations_manager', 'Operations Manager', 'Operations oversight and efficiency', '[]', 1, datetime('now')),
('process_analyst', 'Process Analyst', 'Process improvement specialist', '[]', 1, datetime('now'));

-- Sales Roles
INSERT OR IGNORE INTO roles (id, name, description, permissions, is_default, created_at) VALUES
('sales_manager', 'Sales Manager', 'Sales team management', '[]', 1, datetime('now')),
('sales_rep', 'Sales Representative', 'Sales and business development', '[]', 1, datetime('now'));

-- Marketing Roles
INSERT OR IGNORE INTO roles (id, name, description, permissions, is_default, created_at) VALUES
('marketing_manager', 'Marketing Manager', 'Marketing strategy and campaigns', '[]', 1, datetime('now')),
('content_creator', 'Content Creator', 'Marketing content creation', '[]', 1, datetime('now'));

-- ============================================
-- NEW PERMISSIONS
-- ============================================

-- HR Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at) VALUES
('hr:jobs:read', 'hr', 'jobs', 'read', 'View job postings', datetime('now')),
('hr:jobs:write', 'hr', 'jobs', 'write', 'Create/edit job postings', datetime('now')),
('hr:jobs:delete', 'hr', 'jobs', 'delete', 'Delete job postings', datetime('now')),
('hr:applications:read', 'hr', 'applications', 'read', 'View job applications', datetime('now')),
('hr:applications:write', 'hr', 'applications', 'write', 'Review job applications', datetime('now')),
('hr:employees:read', 'hr', 'employees', 'read', 'View employee records', datetime('now')),
('hr:employees:write', 'hr', 'employees', 'write', 'Manage employee records', datetime('now')),
('hr:reviews:read', 'hr', 'reviews', 'read', 'View performance reviews', datetime('now')),
('hr:reviews:write', 'hr', 'reviews', 'write', 'Create performance reviews', datetime('now')),
('hr:leave:read', 'hr', 'leave', 'read', 'View leave requests', datetime('now')),
('hr:leave:write', 'hr', 'leave', 'write', 'Create leave requests', datetime('now')),
('hr:leave:approve', 'hr', 'leave', 'approve', 'Approve leave requests', datetime('now'));

-- Finance Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at) VALUES
('finance:expenses:read', 'finance', 'expenses', 'read', 'View expense reports', datetime('now')),
('finance:expenses:write', 'finance', 'expenses', 'write', 'Submit expense reports', datetime('now')),
('finance:expenses:approve', 'finance', 'expenses', 'approve', 'Approve expense reports', datetime('now')),
('finance:budgets:read', 'finance', 'budgets', 'read', 'View budgets', datetime('now')),
('finance:budgets:write', 'finance', 'budgets', 'write', 'Manage budgets', datetime('now')),
('finance:invoices:read', 'finance', 'invoices', 'read', 'View invoices', datetime('now')),
('finance:invoices:write', 'finance', 'invoices', 'write', 'Manage invoices', datetime('now'));

-- IT Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at) VALUES
('it:tickets:read', 'it', 'tickets', 'read', 'View IT tickets', datetime('now')),
('it:tickets:write', 'it', 'tickets', 'write', 'Create IT tickets', datetime('now')),
('it:tickets:assign', 'it', 'tickets', 'assign', 'Assign IT tickets', datetime('now')),
('it:tickets:resolve', 'it', 'tickets', 'resolve', 'Resolve IT tickets', datetime('now')),
('it:assets:read', 'it', 'assets', 'read', 'View IT assets', datetime('now')),
('it:assets:write', 'it', 'assets', 'write', 'Manage IT assets', datetime('now'));

-- Legal Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at) VALUES
('legal:contracts:read', 'legal', 'contracts', 'read', 'View contracts', datetime('now')),
('legal:contracts:write', 'legal', 'contracts', 'write', 'Create/edit contracts', datetime('now')),
('legal:contracts:approve', 'legal', 'contracts', 'approve', 'Approve contracts', datetime('now')),
('legal:cases:read', 'legal', 'cases', 'read', 'View legal cases', datetime('now')),
('legal:cases:write', 'legal', 'cases', 'write', 'Manage legal cases', datetime('now'));

-- Operations Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at) VALUES
('operations:processes:read', 'operations', 'processes', 'read', 'View processes', datetime('now')),
('operations:processes:write', 'operations', 'processes', 'write', 'Manage processes', datetime('now')),
('operations:improvements:read', 'operations', 'improvements', 'read', 'View improvement suggestions', datetime('now')),
('operations:improvements:write', 'operations', 'improvements', 'write', 'Submit improvement suggestions', datetime('now')),
('operations:improvements:approve', 'operations', 'improvements', 'approve', 'Approve improvements', datetime('now'));

-- Sales Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at) VALUES
('sales:leads:read', 'sales', 'leads', 'read', 'View leads', datetime('now')),
('sales:leads:write', 'sales', 'leads', 'write', 'Manage leads', datetime('now')),
('sales:deals:read', 'sales', 'deals', 'read', 'View deals', datetime('now')),
('sales:deals:write', 'sales', 'deals', 'write', 'Manage deals', datetime('now')),
('sales:activities:read', 'sales', 'activities', 'read', 'View sales activities', datetime('now')),
('sales:activities:write', 'sales', 'activities', 'write', 'Manage sales activities', datetime('now'));

-- Marketing Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at) VALUES
('marketing:campaigns:read', 'marketing', 'campaigns', 'read', 'View campaigns', datetime('now')),
('marketing:campaigns:write', 'marketing', 'campaigns', 'write', 'Manage campaigns', datetime('now')),
('marketing:content:read', 'marketing', 'content', 'read', 'View content', datetime('now')),
('marketing:content:write', 'marketing', 'content', 'write', 'Create content', datetime('now'));

-- ============================================
-- ASSIGN PERMISSIONS TO ROLES
-- ============================================

-- HR Manager Permissions
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
('hr_manager', 'hr:jobs:read'),
('hr_manager', 'hr:jobs:write'),
('hr_manager', 'hr:jobs:delete'),
('hr_manager', 'hr:applications:read'),
('hr_manager', 'hr:applications:write'),
('hr_manager', 'hr:employees:read'),
('hr_manager', 'hr:employees:write'),
('hr_manager', 'hr:reviews:read'),
('hr_manager', 'hr:reviews:write'),
('hr_manager', 'hr:leave:read'),
('hr_manager', 'hr:leave:write'),
('hr_manager', 'hr:leave:approve');

-- Recruiter Permissions
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
('recruiter', 'hr:jobs:read'),
('recruiter', 'hr:jobs:write'),
('recruiter', 'hr:applications:read'),
('recruiter', 'hr:applications:write');

-- Finance Manager Permissions
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
('finance_manager', 'finance:expenses:read'),
('finance_manager', 'finance:expenses:write'),
('finance_manager', 'finance:expenses:approve'),
('finance_manager', 'finance:budgets:read'),
('finance_manager', 'finance:budgets:write'),
('finance_manager', 'finance:invoices:read'),
('finance_manager', 'finance:invoices:write');

-- Accountant Permissions
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
('accountant', 'finance:expenses:read'),
('accountant', 'finance:budgets:read'),
('accountant', 'finance:invoices:read'),
('accountant', 'finance:invoices:write');

-- IT Manager Permissions
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
('it_manager', 'it:tickets:read'),
('it_manager', 'it:tickets:write'),
('it_manager', 'it:tickets:assign'),
('it_manager', 'it:tickets:resolve'),
('it_manager', 'it:assets:read'),
('it_manager', 'it:assets:write');

-- IT Support Permissions
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
('it_support', 'it:tickets:read'),
('it_support', 'it:tickets:write'),
('it_support', 'it:tickets:resolve'),
('it_support', 'it:assets:read');

-- Legal Counsel Permissions
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
('legal_counsel', 'legal:contracts:read'),
('legal_counsel', 'legal:contracts:write'),
('legal_counsel', 'legal:contracts:approve'),
('legal_counsel', 'legal:cases:read'),
('legal_counsel', 'legal:cases:write');

-- Paralegal Permissions
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
('paralegal', 'legal:contracts:read'),
('paralegal', 'legal:cases:read');

-- Operations Manager Permissions
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
('operations_manager', 'operations:processes:read'),
('operations_manager', 'operations:processes:write'),
('operations_manager', 'operations:improvements:read'),
('operations_manager', 'operations:improvements:write'),
('operations_manager', 'operations:improvements:approve');

-- Process Analyst Permissions
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
('process_analyst', 'operations:processes:read'),
('process_analyst', 'operations:improvements:read'),
('process_analyst', 'operations:improvements:write');

-- Sales Manager Permissions
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
('sales_manager', 'sales:leads:read'),
('sales_manager', 'sales:leads:write'),
('sales_manager', 'sales:deals:read'),
('sales_manager', 'sales:deals:write'),
('sales_manager', 'sales:activities:read'),
('sales_manager', 'sales:activities:write');

-- Sales Rep Permissions
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
('sales_rep', 'sales:leads:read'),
('sales_rep', 'sales:leads:write'),
('sales_rep', 'sales:deals:read'),
('sales_rep', 'sales:deals:write'),
('sales_rep', 'sales:activities:read'),
('sales_rep', 'sales:activities:write');

-- Marketing Manager Permissions
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
('marketing_manager', 'marketing:campaigns:read'),
('marketing_manager', 'marketing:campaigns:write'),
('marketing_manager', 'marketing:content:read'),
('marketing_manager', 'marketing:content:write');

-- Content Creator Permissions
INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES
('content_creator', 'marketing:content:read'),
('content_creator', 'marketing:content:write');

-- ============================================================================================================
-- MIGRATION 008: PASSWORD RESET SYSTEM
-- ============================================================================================================

-- Password reset requests table (users request, admins approve)
CREATE TABLE IF NOT EXISTS password_reset_requests (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    email TEXT NOT NULL,
    reason TEXT,
    status TEXT NOT NULL DEFAULT 'pending', -- pending, approved, rejected, completed
    request_type TEXT NOT NULL DEFAULT 'reset', -- reset, unlock, new_user
    approved_by TEXT,
    approved_at TEXT,
    rejected_reason TEXT,
    reset_token TEXT,
    token_expires_at TEXT,
    created_at TEXT NOT NULL,
    completed_at TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (approved_by) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_password_reset_requests_user_id ON password_reset_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_password_reset_requests_status ON password_reset_requests(status);
CREATE INDEX IF NOT EXISTS idx_password_reset_requests_email ON password_reset_requests(email);

-- User account status table
CREATE TABLE IF NOT EXISTS user_account_status (
    user_id TEXT PRIMARY KEY,
    is_locked BOOLEAN NOT NULL DEFAULT 0,
    locked_reason TEXT,
    locked_at TEXT,
    locked_by TEXT,
    failed_login_attempts INTEGER NOT NULL DEFAULT 0,
    last_failed_login TEXT,
    must_change_password BOOLEAN NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (locked_by) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_user_account_status_locked ON user_account_status(is_locked);

-- Add account creation requests (for users to request access through proper channels)
CREATE TABLE IF NOT EXISTS account_creation_requests (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    full_name TEXT NOT NULL,
    department TEXT,
    position TEXT,
    manager_email TEXT,
    business_justification TEXT NOT NULL,
    requested_roles TEXT, -- JSON array of requested roles
    status TEXT NOT NULL DEFAULT 'pending', -- pending, approved, rejected, completed
    approved_by TEXT,
    approved_at TEXT,
    rejected_reason TEXT,
    created_user_id TEXT,
    created_at TEXT NOT NULL,
    completed_at TEXT,
    FOREIGN KEY (approved_by) REFERENCES users(id),
    FOREIGN KEY (created_user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_account_creation_requests_status ON account_creation_requests(status);
CREATE INDEX IF NOT EXISTS idx_account_creation_requests_email ON account_creation_requests(email);

-- Initialize account status for existing users
INSERT OR IGNORE INTO user_account_status (user_id, is_locked, failed_login_attempts, must_change_password, created_at, updated_at)
SELECT id, 0, 0, 0, datetime('now'), datetime('now')
FROM users;

-- ============================================================================================================
-- MIGRATION 009: ENHANCED FEATURES
-- Self-Service Portal, Automated Approvals, Bulk Operations
-- ============================================================================================================

-- ============================================
-- APPROVAL RULES ENGINE
-- ============================================

-- Approval rules table for automated approvals
CREATE TABLE IF NOT EXISTS approval_rules (
    id TEXT PRIMARY KEY,
    rule_name TEXT NOT NULL,
    rule_type TEXT NOT NULL, -- 'auto_approve', 'require_manager', 'require_department_head', 'require_admin'
    entity_type TEXT NOT NULL, -- 'password_reset', 'account_creation', 'leave_request', 'expense', etc.
    conditions TEXT NOT NULL, -- JSON: {"department": "IT", "amount_less_than": 1000}
    priority INTEGER NOT NULL DEFAULT 0, -- Higher priority rules evaluated first
    active BOOLEAN NOT NULL DEFAULT 1,
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_approval_rules_type ON approval_rules(rule_type);
CREATE INDEX IF NOT EXISTS idx_approval_rules_entity ON approval_rules(entity_type);
CREATE INDEX IF NOT EXISTS idx_approval_rules_active ON approval_rules(active);

-- Approval rule execution log
CREATE TABLE IF NOT EXISTS approval_rule_executions (
    id TEXT PRIMARY KEY,
    rule_id TEXT NOT NULL,
    request_id TEXT NOT NULL,
    request_type TEXT NOT NULL,
    matched BOOLEAN NOT NULL,
    action_taken TEXT, -- 'auto_approved', 'routed_to_manager', 'requires_manual_review'
    executed_at TEXT NOT NULL,
    FOREIGN KEY (rule_id) REFERENCES approval_rules(id)
);

CREATE INDEX IF NOT EXISTS idx_approval_rule_executions_request ON approval_rule_executions(request_id);

-- ============================================
-- REQUEST STATUS TRACKING
-- ============================================

-- Request status updates for tracking history
CREATE TABLE IF NOT EXISTS request_status_updates (
    id TEXT PRIMARY KEY,
    request_id TEXT NOT NULL,
    request_type TEXT NOT NULL, -- 'password_reset', 'account_creation'
    old_status TEXT,
    new_status TEXT NOT NULL,
    updated_by TEXT,
    update_reason TEXT,
    automated BOOLEAN NOT NULL DEFAULT 0, -- If updated by automation rules
    created_at TEXT NOT NULL,
    FOREIGN KEY (updated_by) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_request_status_updates_request ON request_status_updates(request_id, request_type);
CREATE INDEX IF NOT EXISTS idx_request_status_updates_time ON request_status_updates(created_at);

-- ============================================
-- BULK OPERATIONS
-- ============================================

-- Bulk operations table to track batch jobs
CREATE TABLE IF NOT EXISTS bulk_operations (
    id TEXT PRIMARY KEY,
    operation_type TEXT NOT NULL, -- 'user_creation', 'password_reset', 'role_assignment'
    initiated_by TEXT NOT NULL,
    total_count INTEGER NOT NULL,
    success_count INTEGER NOT NULL DEFAULT 0,
    failure_count INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'processing', 'completed', 'failed'
    input_file_path TEXT,
    result_file_path TEXT,
    error_log TEXT, -- JSON array of errors
    started_at TEXT,
    completed_at TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (initiated_by) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_bulk_operations_initiated ON bulk_operations(initiated_by);
CREATE INDEX IF NOT EXISTS idx_bulk_operations_status ON bulk_operations(status);
CREATE INDEX IF NOT EXISTS idx_bulk_operations_type ON bulk_operations(operation_type);

-- Bulk operation items (individual records in a bulk operation)
CREATE TABLE IF NOT EXISTS bulk_operation_items (
    id TEXT PRIMARY KEY,
    bulk_operation_id TEXT NOT NULL,
    item_index INTEGER NOT NULL, -- Row number in CSV
    item_data TEXT NOT NULL, -- JSON of the item data
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'success', 'failed'
    error_message TEXT,
    result_id TEXT, -- ID of created user, etc.
    processed_at TEXT,
    FOREIGN KEY (bulk_operation_id) REFERENCES bulk_operations(id)
);

CREATE INDEX IF NOT EXISTS idx_bulk_operation_items_bulk ON bulk_operation_items(bulk_operation_id);
CREATE INDEX IF NOT EXISTS idx_bulk_operation_items_status ON bulk_operation_items(status);

-- ============================================
-- MANAGER APPROVALS
-- ============================================

-- Manager approvals table
CREATE TABLE IF NOT EXISTS manager_approvals (
    id TEXT PRIMARY KEY,
    request_id TEXT NOT NULL,
    request_type TEXT NOT NULL,
    requester_id TEXT NOT NULL,
    manager_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
    comments TEXT,
    approved_at TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (requester_id) REFERENCES users(id),
    FOREIGN KEY (manager_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_manager_approvals_manager ON manager_approvals(manager_id, status);
CREATE INDEX IF NOT EXISTS idx_manager_approvals_request ON manager_approvals(request_id, request_type);

-- ============================================
-- USER MANAGER RELATIONSHIPS
-- ============================================

-- User manager mapping (for manager approval workflows)
CREATE TABLE IF NOT EXISTS user_managers (
    user_id TEXT NOT NULL,
    manager_id TEXT NOT NULL,
    effective_from TEXT NOT NULL,
    effective_to TEXT,
    created_at TEXT NOT NULL,
    PRIMARY KEY (user_id, manager_id, effective_from),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (manager_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_user_managers_user ON user_managers(user_id);
CREATE INDEX IF NOT EXISTS idx_user_managers_manager ON user_managers(manager_id);

-- ============================================
-- CANCEL REQUEST TRACKING
-- ============================================

-- Add cancellation tracking to existing requests
ALTER TABLE password_reset_requests ADD COLUMN cancelled_at TEXT;
ALTER TABLE password_reset_requests ADD COLUMN cancelled_by TEXT;
ALTER TABLE password_reset_requests ADD COLUMN cancellation_reason TEXT;

ALTER TABLE account_creation_requests ADD COLUMN cancelled_at TEXT;
ALTER TABLE account_creation_requests ADD COLUMN cancelled_by TEXT;
ALTER TABLE account_creation_requests ADD COLUMN cancellation_reason TEXT;

-- ============================================
-- SAMPLE APPROVAL RULES
-- ============================================

-- Insert default approval rules (examples)
INSERT OR IGNORE INTO approval_rules (id, rule_name, rule_type, entity_type, conditions, priority, active, created_by, created_at, updated_at)
VALUES 
    ('rule-auto-it', 'Auto-approve IT password resets', 'auto_approve', 'password_reset', '{"department": "IT"}', 100, 1, 'system', datetime('now'), datetime('now')),
    ('rule-manager-leave', 'Require manager for leave requests', 'require_manager', 'leave_request', '{}', 50, 1, 'system', datetime('now'), datetime('now')),
    ('rule-admin-external', 'Require admin for external accounts', 'require_admin', 'account_creation', '{"is_external": true}', 200, 1, 'system', datetime('now'), datetime('now'));

-- ============================================================================================================
-- MIGRATION 010: SEGREGATION OF DUTIES (SOD) CONTROLS
-- Prevents users from approving their own requests (SOX compliance)
-- ============================================================================================================

-- ============================================
-- SOD RULES TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS sod_rules (
    id TEXT PRIMARY KEY,
    rule_name TEXT NOT NULL,
    rule_description TEXT,
    conflicting_permissions TEXT NOT NULL, -- JSON array of permission strings
    conflicting_actions TEXT NOT NULL,     -- JSON array of action names
    severity TEXT NOT NULL CHECK(severity IN ('block', 'warn', 'audit')),
    active BOOLEAN DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

-- ============================================
-- SOD VIOLATIONS LOG
-- ============================================

CREATE TABLE IF NOT EXISTS sod_violations (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    rule_id TEXT NOT NULL,
    action TEXT NOT NULL,
    reference_id TEXT,
    reference_type TEXT,
    blocked BOOLEAN NOT NULL,
    details TEXT,
    timestamp TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (rule_id) REFERENCES sod_rules(id)
);

CREATE INDEX IF NOT EXISTS idx_sod_rules_active ON sod_rules(active);
CREATE INDEX IF NOT EXISTS idx_sod_violations_user ON sod_violations(user_id, timestamp);
CREATE INDEX IF NOT EXISTS idx_sod_violations_rule ON sod_violations(rule_id);

-- ============================================
-- DEFAULT SOD RULES
-- ============================================

-- Rule 1: Expense Self-Approval Prevention
INSERT INTO sod_rules (
    id, rule_name, rule_description, conflicting_permissions, 
    conflicting_actions, severity, active, created_at, updated_at
) VALUES (
    'sod-expense-self-approval',
    'Expense Self-Approval Prevention',
    'Users cannot approve their own expense reports',
    '["finance:expenses:create", "finance:expenses:approve"]',
    '["create_expense_report", "approve_expense", "submit_expense_report"]',
    'block',
    1,
    datetime('now'),
    datetime('now')
);

-- Rule 2: Leave Self-Approval Prevention
INSERT INTO sod_rules (
    id, rule_name, rule_description, conflicting_permissions,
    conflicting_actions, severity, active, created_at, updated_at
) VALUES (
    'sod-leave-self-approval',
    'Leave Self-Approval Prevention',
    'Users cannot approve their own leave requests',
    '["hr:leave:create", "hr:leave:approve"]',
    '["create_leave_request", "approve_leave_request", "approve_leave_by_manager", "approve_leave_by_hr", "approve_leave_by_finance"]',
    'block',
    1,
    datetime('now'),
    datetime('now')
);

-- Rule 3: Payment Dual Control
INSERT INTO sod_rules (
    id, rule_name, rule_description, conflicting_permissions,
    conflicting_actions, severity, active, created_at, updated_at
) VALUES (
    'sod-payment-dual-control',
    'Payment Dual Control',
    'Payment creator cannot approve or process the same payment',
    '["finance:payments:create", "finance:payments:approve", "finance:payments:process"]',
    '["create_payment", "approve_payment", "process_payment"]',
    'block',
    1,
    datetime('now'),
    datetime('now')
);

-- Rule 4: Fund Request Self-Approval Prevention
INSERT INTO sod_rules (
    id, rule_name, rule_description, conflicting_permissions,
    conflicting_actions, severity, active, created_at, updated_at
) VALUES (
    'sod-fund-request-self-approval',
    'Fund Request Self-Approval Prevention',
    'Users cannot approve their own fund requests',
    '["finance:fund_requests:create", "finance:fund_requests:approve"]',
    '["create_fund_request", "approve_fund_request_manager", "approve_fund_request_finance"]',
    'block',
    1,
    datetime('now'),
    datetime('now')
);

-- Rule 5: Contract Self-Review Prevention (Warning only)
INSERT INTO sod_rules (
    id, rule_name, rule_description, conflicting_permissions,
    conflicting_actions, severity, active, created_at, updated_at
) VALUES (
    'sod-contract-self-review',
    'Contract Self-Review Warning',
    'Contract creator should not be the primary reviewer (warning)',
    '["legal:contracts:create", "legal:contracts:review"]',
    '["create_contract", "update_contract_status"]',
    'warn',
    1,
    datetime('now'),
    datetime('now')
);

-- Rule 6: Purchase Order Self-Approval (for future P2P implementation)
INSERT INTO sod_rules (
    id, rule_name, rule_description, conflicting_permissions,
    conflicting_actions, severity, active, created_at, updated_at
) VALUES (
    'sod-po-self-approval',
    'Purchase Order Self-Approval Prevention',
    'Users cannot approve their own purchase orders',
    '["finance:po:create", "finance:po:approve"]',
    '["create_purchase_order", "approve_purchase_order"]',
    'block',
    0, -- Inactive until P2P implemented
    datetime('now'),
    datetime('now')
);

-- Rule 7: Asset Assignment Self-Approval (High-Value)
INSERT INTO sod_rules (
    id, rule_name, rule_description, conflicting_permissions,
    conflicting_actions, severity, active, created_at, updated_at
) VALUES (
    'sod-asset-self-assign',
    'High-Value Asset Self-Assignment Warning',
    'Users requesting high-value assets should have manager approval',
    '["it:assets:request", "it:assets:assign"]',
    '["assign_asset"]',
    'warn',
    1,
    datetime('now'),
    datetime('now')
);

-- Rule 8: Budget Modification by Beneficiary
INSERT INTO sod_rules (
    id, rule_name, rule_description, conflicting_permissions,
    conflicting_actions, severity, active, created_at, updated_at
) VALUES (
    'sod-budget-self-modify',
    'Budget Self-Modification Prevention',
    'Department heads cannot increase their own department budgets without approval',
    '["finance:budgets:create", "finance:budgets:approve"]',
    '["create_budget", "update_budget"]',
    'block',
    1,
    datetime('now'),
    datetime('now')
);

-- ============================================================================================================
-- MIGRATION 011: APPROVAL WORKFLOW ENFORCEMENT
-- Adds manager relationships and workflow enforcement structures
-- ============================================================================================================

-- Note: manager_id column already exists in employee_records from migration 006
-- Just add the index for performance
CREATE INDEX IF NOT EXISTS idx_employee_records_manager ON employee_records(manager_id);

-- ============================================
-- ORGANIZATIONAL ROLE ASSIGNMENTS
-- ============================================

-- Table to track organization-wide role holders (CFO, CTO, Legal Counsel, etc.)
CREATE TABLE IF NOT EXISTS organization_role_holders (
    id TEXT PRIMARY KEY,
    role_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    department_id TEXT,  -- Optional: Some roles are department-specific
    is_primary BOOLEAN DEFAULT 1,  -- Primary vs backup approver
    active BOOLEAN DEFAULT 1,
    assigned_at TEXT NOT NULL,
    assigned_by TEXT NOT NULL,
    notes TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (role_id) REFERENCES roles(id),
    FOREIGN KEY (department_id) REFERENCES departments(id)
);

CREATE INDEX IF NOT EXISTS idx_org_role_holders_role ON organization_role_holders(role_id, active);
CREATE INDEX IF NOT EXISTS idx_org_role_holders_user ON organization_role_holders(user_id);
CREATE INDEX IF NOT EXISTS idx_org_role_holders_dept ON organization_role_holders(department_id);

-- ============================================
-- APPROVAL WORKFLOW STAGE DEFINITIONS
-- ============================================

-- Define valid workflow stages and their role requirements
CREATE TABLE IF NOT EXISTS workflow_stages (
    id TEXT PRIMARY KEY,
    stage_name TEXT NOT NULL,
    required_role TEXT NOT NULL,  -- Role required to approve at this stage
    is_department_specific BOOLEAN DEFAULT 0,  -- Is this role department-specific?
    stage_order INTEGER NOT NULL,  -- Order in typical workflows
    description TEXT,
    active BOOLEAN DEFAULT 1,
    created_at TEXT NOT NULL
);

-- Insert default workflow stages
INSERT INTO workflow_stages (id, stage_name, required_role, is_department_specific, stage_order, description, active, created_at) VALUES
('stage-manager', 'manager', 'manager', 1, 1, 'Direct manager approval', 1, datetime('now')),
('stage-hr', 'hr', 'hr_manager', 1, 2, 'HR department approval', 1, datetime('now')),
('stage-finance', 'finance', 'finance_manager', 0, 3, 'Finance department approval', 1, datetime('now')),
('stage-executive', 'executive', 'executive', 0, 4, 'Executive leadership approval', 1, datetime('now')),
('stage-legal', 'legal', 'legal_counsel', 0, 5, 'Legal department approval', 1, datetime('now')),
('stage-it-manager', 'it_manager', 'it_manager', 0, 6, 'IT manager approval', 1, datetime('now')),
('stage-marketing', 'marketing_manager', 'marketing_manager', 1, 7, 'Marketing manager approval', 1, datetime('now')),
('stage-operations', 'operations', 'operations_manager', 0, 8, 'Operations manager approval', 1, datetime('now'));

-- ============================================
-- APPROVAL NOTIFICATIONS QUEUE
-- ============================================

CREATE TABLE IF NOT EXISTS approval_notification_queue (
    id TEXT PRIMARY KEY,
    approval_request_id TEXT NOT NULL,
    recipient_user_id TEXT NOT NULL,
    notification_type TEXT NOT NULL,  -- 'assigned', 'approved', 'rejected', 'escalated'
    sent BOOLEAN DEFAULT 0,
    sent_at TEXT,
    retry_count INTEGER DEFAULT 0,
    last_error TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (approval_request_id) REFERENCES approval_requests(id),
    FOREIGN KEY (recipient_user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_approval_notif_queue_approval ON approval_notification_queue(approval_request_id);
CREATE INDEX IF NOT EXISTS idx_approval_notif_queue_recipient ON approval_notification_queue(recipient_user_id);
CREATE INDEX IF NOT EXISTS idx_approval_notif_queue_sent ON approval_notification_queue(sent);

-- ============================================
-- APPROVER ASSIGNMENT LOG
-- ============================================

-- Track all approver assignments for audit purposes
CREATE TABLE IF NOT EXISTS approver_assignment_log (
    id TEXT PRIMARY KEY,
    approval_request_id TEXT NOT NULL,
    workflow_stage TEXT NOT NULL,
    assigned_approver_id TEXT NOT NULL,
    assigned_by TEXT,  -- NULL if auto-assigned by system
    assignment_reason TEXT,  -- 'auto_manager', 'auto_role', 'manual_override', 'delegation'
    assigned_at TEXT NOT NULL,
    FOREIGN KEY (approval_request_id) REFERENCES approval_requests(id),
    FOREIGN KEY (assigned_approver_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_approver_log_approval ON approver_assignment_log(approval_request_id);
CREATE INDEX IF NOT EXISTS idx_approver_log_approver ON approver_assignment_log(assigned_approver_id);

-- ============================================
-- APPROVAL ESCALATION RULES
-- ============================================

-- Define when approvals should escalate (e.g., after 48 hours)
CREATE TABLE IF NOT EXISTS approval_escalation_rules (
    id TEXT PRIMARY KEY,
    request_type TEXT NOT NULL,
    workflow_stage TEXT NOT NULL,
    escalation_hours INTEGER NOT NULL,  -- Hours before escalation
    escalate_to_role TEXT NOT NULL,  -- Role to escalate to
    notify_original_approver BOOLEAN DEFAULT 1,
    active BOOLEAN DEFAULT 1,
    created_at TEXT NOT NULL
);

-- Default escalation rules
INSERT INTO approval_escalation_rules (id, request_type, workflow_stage, escalation_hours, escalate_to_role, active, created_at) VALUES
('esc-leave-manager', 'leave_request', 'manager', 48, 'hr_manager', 1, datetime('now')),
('esc-expense-manager', 'expense_report', 'manager', 48, 'finance_manager', 1, datetime('now')),
('esc-fund-finance', 'fund_request', 'finance', 72, 'executive', 1, datetime('now'));

-- ============================================================================================================
-- MIGRATION 012: BUDGET CONTROLS & ENCUMBRANCES
-- Prevents overspending by tracking budget holds and spent amounts
-- ============================================================================================================

-- ============================================
-- BUDGET HOLDS (ENCUMBRANCES) TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS budget_holds (
    id TEXT PRIMARY KEY,
    department_id TEXT NOT NULL,
    category TEXT NOT NULL,
    amount REAL NOT NULL,
    reference_type TEXT NOT NULL, -- expense_report, fund_request, payment, purchase_order
    reference_id TEXT NOT NULL,
    status TEXT DEFAULT 'held' CHECK(status IN ('held', 'released', 'converted')),
    created_at TEXT NOT NULL,
    released_at TEXT,
    notes TEXT,
    FOREIGN KEY (department_id) REFERENCES departments(id)
);

CREATE INDEX IF NOT EXISTS idx_budget_holds_status ON budget_holds(status);
CREATE INDEX IF NOT EXISTS idx_budget_holds_reference ON budget_holds(reference_type, reference_id);
CREATE INDEX IF NOT EXISTS idx_budget_holds_department ON budget_holds(department_id, category);

-- ============================================
-- BUDGET TRANSACTIONS LOG
-- ============================================

CREATE TABLE IF NOT EXISTS budget_transactions (
    id TEXT PRIMARY KEY,
    budget_id TEXT NOT NULL,
    transaction_type TEXT NOT NULL, -- allocation, hold, spend, release, adjustment
    amount REAL NOT NULL,
    reference_type TEXT,
    reference_id TEXT,
    previous_balance REAL NOT NULL,
    new_balance REAL NOT NULL,
    performed_by TEXT NOT NULL,
    notes TEXT,
    timestamp TEXT NOT NULL,
    FOREIGN KEY (budget_id) REFERENCES budgets(id),
    FOREIGN KEY (performed_by) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_budget_transactions_budget ON budget_transactions(budget_id, timestamp);
CREATE INDEX IF NOT EXISTS idx_budget_transactions_type ON budget_transactions(transaction_type);
CREATE INDEX IF NOT EXISTS idx_budget_transactions_reference ON budget_transactions(reference_type, reference_id);

-- ============================================
-- BUDGET ALERTS
-- ============================================

CREATE TABLE IF NOT EXISTS budget_alerts (
    id TEXT PRIMARY KEY,
    budget_id TEXT NOT NULL,
    alert_type TEXT NOT NULL, -- warning, critical, exceeded
    threshold_percentage REAL NOT NULL,
    current_percentage REAL NOT NULL,
    triggered_at TEXT NOT NULL,
    acknowledged BOOLEAN DEFAULT 0,
    acknowledged_by TEXT,
    acknowledged_at TEXT,
    FOREIGN KEY (budget_id) REFERENCES budgets(id),
    FOREIGN KEY (acknowledged_by) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_budget_alerts_budget ON budget_alerts(budget_id);
CREATE INDEX IF NOT EXISTS idx_budget_alerts_type ON budget_alerts(alert_type, acknowledged);

-- ============================================
-- BUDGET ALERT RULES
-- ============================================

CREATE TABLE IF NOT EXISTS budget_alert_rules (
    id TEXT PRIMARY KEY,
    alert_type TEXT NOT NULL,
    threshold_percentage REAL NOT NULL,
    notification_recipients TEXT NOT NULL, -- JSON array of user_ids
    active BOOLEAN DEFAULT 1,
    created_at TEXT NOT NULL
);

-- Default alert rules
INSERT INTO budget_alert_rules (id, alert_type, threshold_percentage, notification_recipients, active, created_at) VALUES
('alert-warning-80', 'warning', 80.0, '[]', 1, datetime('now')),
('alert-critical-90', 'critical', 90.0, '[]', 1, datetime('now')),
('alert-exceeded-100', 'exceeded', 100.0, '[]', 1, datetime('now'));

-- ============================================
-- FISCAL YEAR CONFIGURATION
-- ============================================

CREATE TABLE IF NOT EXISTS fiscal_year_config (
    id TEXT PRIMARY KEY,
    fiscal_year TEXT NOT NULL UNIQUE,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    is_current BOOLEAN DEFAULT 0,
    status TEXT DEFAULT 'active' CHECK(status IN ('active', 'closed', 'archived')),
    created_at TEXT NOT NULL
);

-- Create current fiscal year (2026)
INSERT INTO fiscal_year_config (id, fiscal_year, start_date, end_date, is_current, status, created_at)
VALUES ('fy-2026', '2026', '2026-01-01', '2026-12-31', 1, 'active', datetime('now'));

-- ============================================
-- UPDATE BUDGETS TABLE
-- ============================================

-- Add encumbered_amount column to track holds
ALTER TABLE budgets ADD COLUMN encumbered_amount REAL DEFAULT 0.0;

-- Add alert columns
ALTER TABLE budgets ADD COLUMN alert_threshold_warning REAL DEFAULT 80.0;
ALTER TABLE budgets ADD COLUMN alert_threshold_critical REAL DEFAULT 90.0;
ALTER TABLE budgets ADD COLUMN last_alert_sent TEXT;

-- ============================================================================================================
-- MIGRATION 013: ENHANCED AUDIT TRAILS
-- Complete audit logging for all corporate actions
-- ============================================================================================================

-- ============================================
-- ENHANCE EXISTING AUDIT_LOGS TABLE
-- ============================================

-- Add new columns for comprehensive audit trail
ALTER TABLE audit_logs ADD COLUMN ip_address TEXT;
ALTER TABLE audit_logs ADD COLUMN user_agent TEXT;
ALTER TABLE audit_logs ADD COLUMN before_value TEXT; -- JSON snapshot before change
ALTER TABLE audit_logs ADD COLUMN after_value TEXT;  -- JSON snapshot after change
ALTER TABLE audit_logs ADD COLUMN severity TEXT DEFAULT 'info' CHECK(severity IN ('info', 'warn', 'critical'));
ALTER TABLE audit_logs ADD COLUMN session_id TEXT;
ALTER TABLE audit_logs ADD COLUMN module TEXT; -- finance, hr, legal, admin, etc.
ALTER TABLE audit_logs ADD COLUMN request_id TEXT; -- for tracing related actions

-- Create indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_timestamp ON audit_logs(user_id, timestamp);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource ON audit_logs(resource);
CREATE INDEX IF NOT EXISTS idx_audit_logs_severity ON audit_logs(severity);
CREATE INDEX IF NOT EXISTS idx_audit_logs_module ON audit_logs(module);
CREATE INDEX IF NOT EXISTS idx_audit_logs_session ON audit_logs(session_id);

-- ============================================
-- AUDIT CATEGORIES TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS audit_categories (
    id TEXT PRIMARY KEY,
    category_name TEXT NOT NULL UNIQUE,
    description TEXT,
    retention_days INTEGER DEFAULT 2555, -- 7 years for compliance
    requires_review BOOLEAN DEFAULT 0,
    created_at TEXT NOT NULL
);

-- Insert default audit categories
INSERT INTO audit_categories (id, category_name, description, retention_days, requires_review, created_at) VALUES
('cat-auth', 'authentication', 'Login/logout events', 2555, 0, datetime('now')),
('cat-admin', 'administration', 'Admin operations (user creation, role assignment)', 2555, 1, datetime('now')),
('cat-approval', 'approval', 'Approval/rejection of requests', 2555, 1, datetime('now')),
('cat-financial', 'financial', 'Financial transactions', 2555, 1, datetime('now')),
('cat-data', 'data_modification', 'Data create/update/delete', 2555, 0, datetime('now')),
('cat-security', 'security', 'Security-related events', 2555, 1, datetime('now')),
('cat-compliance', 'compliance', 'Compliance and policy enforcement', 2555, 1, datetime('now'));

-- ============================================
-- AUDIT REVIEW TRACKING
-- ============================================

CREATE TABLE IF NOT EXISTS audit_reviews (
    id TEXT PRIMARY KEY,
    audit_log_id TEXT NOT NULL,
    reviewed_by TEXT NOT NULL,
    review_status TEXT DEFAULT 'pending' CHECK(review_status IN ('pending', 'approved', 'flagged', 'escalated')),
    review_notes TEXT,
    reviewed_at TEXT NOT NULL,
    FOREIGN KEY (audit_log_id) REFERENCES audit_logs(id),
    FOREIGN KEY (reviewed_by) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_audit_reviews_log ON audit_reviews(audit_log_id);
CREATE INDEX IF NOT EXISTS idx_audit_reviews_status ON audit_reviews(review_status);

-- ============================================
-- SENSITIVE ACTION LOG
-- ============================================

CREATE TABLE IF NOT EXISTS sensitive_actions_log (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    action_type TEXT NOT NULL, -- password_reset, role_change, permission_grant, data_export, etc.
    target_user_id TEXT,
    target_resource TEXT,
    justification TEXT,
    approved_by TEXT,
    timestamp TEXT NOT NULL,
    ip_address TEXT,
    session_id TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (target_user_id) REFERENCES users(id),
    FOREIGN KEY (approved_by) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_sensitive_actions_user ON sensitive_actions_log(user_id, timestamp);
CREATE INDEX IF NOT EXISTS idx_sensitive_actions_type ON sensitive_actions_log(action_type);
CREATE INDEX IF NOT EXISTS idx_sensitive_actions_target ON sensitive_actions_log(target_user_id);

-- ============================================
-- COMPLIANCE EVENTS LOG
-- ============================================

CREATE TABLE IF NOT EXISTS compliance_events (
    id TEXT PRIMARY KEY,
    event_type TEXT NOT NULL, -- sod_violation, budget_exceeded, policy_breach, etc.
    severity TEXT DEFAULT 'medium' CHECK(severity IN ('low', 'medium', 'high', 'critical')),
    user_id TEXT,
    resource_type TEXT,
    resource_id TEXT,
    description TEXT NOT NULL,
    violated_policy TEXT,
    auto_blocked BOOLEAN DEFAULT 0,
    acknowledged BOOLEAN DEFAULT 0,
    acknowledged_by TEXT,
    acknowledged_at TEXT,
    remediation_action TEXT,
    timestamp TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (acknowledged_by) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_compliance_events_type ON compliance_events(event_type);
CREATE INDEX IF NOT EXISTS idx_compliance_events_severity ON compliance_events(severity);
CREATE INDEX IF NOT EXISTS idx_compliance_events_acknowledged ON compliance_events(acknowledged);
CREATE INDEX IF NOT EXISTS idx_compliance_events_timestamp ON compliance_events(timestamp);

-- ============================================
-- DATA ACCESS LOG
-- ============================================

CREATE TABLE IF NOT EXISTS data_access_log (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    access_type TEXT NOT NULL, -- read, export, bulk_read
    resource_type TEXT NOT NULL,
    resource_id TEXT,
    record_count INTEGER DEFAULT 1,
    query_params TEXT, -- JSON of query parameters
    timestamp TEXT NOT NULL,
    ip_address TEXT,
    session_id TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_data_access_user ON data_access_log(user_id, timestamp);
CREATE INDEX IF NOT EXISTS idx_data_access_type ON data_access_log(access_type);
CREATE INDEX IF NOT EXISTS idx_data_access_resource ON data_access_log(resource_type, resource_id);

-- ============================================================================================================
-- MIGRATION 014: PERFORMANCE OPTIMIZATIONS
-- Comprehensive indexing strategy for all tables
-- ============================================================================================================

-- Job postings
CREATE INDEX IF NOT EXISTS idx_job_postings_status ON job_postings(status);
CREATE INDEX IF NOT EXISTS idx_job_postings_department_id ON job_postings(department_id);
CREATE INDEX IF NOT EXISTS idx_job_postings_posted_at ON job_postings(posted_at DESC);

-- Job applications
CREATE INDEX IF NOT EXISTS idx_job_applications_job_posting_id ON job_applications(job_posting_id);
CREATE INDEX IF NOT EXISTS idx_job_applications_status ON job_applications(status);
CREATE INDEX IF NOT EXISTS idx_job_applications_applied_at ON job_applications(applied_at DESC);

-- Employee records
CREATE INDEX IF NOT EXISTS idx_employee_records_user_id ON employee_records(user_id);
CREATE INDEX IF NOT EXISTS idx_employee_records_status ON employee_records(status);
CREATE INDEX IF NOT EXISTS idx_employee_records_hire_date ON employee_records(hire_date);
CREATE INDEX IF NOT EXISTS idx_employee_records_department ON employee_records(department_id);

-- Performance reviews
CREATE INDEX IF NOT EXISTS idx_performance_reviews_employee_id ON performance_reviews(employee_id);
CREATE INDEX IF NOT EXISTS idx_performance_reviews_reviewer_id ON performance_reviews(reviewer_id);
CREATE INDEX IF NOT EXISTS idx_performance_reviews_status ON performance_reviews(status);
CREATE INDEX IF NOT EXISTS idx_performance_reviews_created_at ON performance_reviews(created_at DESC);

-- Leave requests
CREATE INDEX IF NOT EXISTS idx_leave_requests_employee_id ON leave_requests(employee_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_status ON leave_requests(status);
CREATE INDEX IF NOT EXISTS idx_leave_requests_start_date ON leave_requests(start_date);
CREATE INDEX IF NOT EXISTS idx_leave_requests_created_at ON leave_requests(created_at DESC);

-- Expense reports
CREATE INDEX IF NOT EXISTS idx_expense_reports_employee_id ON expense_reports(employee_id);
CREATE INDEX IF NOT EXISTS idx_expense_reports_status ON expense_reports(status);
CREATE INDEX IF NOT EXISTS idx_expense_reports_submitted_at ON expense_reports(submitted_at DESC);

-- Expense line items
CREATE INDEX IF NOT EXISTS idx_expense_line_items_report_id ON expense_line_items(expense_report_id);
CREATE INDEX IF NOT EXISTS idx_expense_line_items_category ON expense_line_items(category);

-- Budgets
CREATE INDEX IF NOT EXISTS idx_budgets_department_id ON budgets(department_id);
CREATE INDEX IF NOT EXISTS idx_budgets_category ON budgets(category);
CREATE INDEX IF NOT EXISTS idx_budgets_fiscal_year ON budgets(fiscal_year);

-- IT Tickets
CREATE INDEX IF NOT EXISTS idx_it_tickets_submitted_by ON it_tickets(submitted_by);
CREATE INDEX IF NOT EXISTS idx_it_tickets_assigned ON it_tickets(assigned_to);
CREATE INDEX IF NOT EXISTS idx_it_tickets_status ON it_tickets(status);
CREATE INDEX IF NOT EXISTS idx_it_tickets_priority ON it_tickets(priority);

-- IT Assets
CREATE INDEX IF NOT EXISTS idx_it_assets_assigned_to ON it_assets(assigned_to);
CREATE INDEX IF NOT EXISTS idx_it_assets_status ON it_assets(status);

-- Contracts
CREATE INDEX IF NOT EXISTS idx_contracts_status ON contracts(status);
CREATE INDEX IF NOT EXISTS idx_contracts_created_by ON contracts(created_by);

-- Legal cases
CREATE INDEX IF NOT EXISTS idx_legal_cases_status ON legal_cases(status);
CREATE INDEX IF NOT EXISTS idx_legal_cases_assigned ON legal_cases(assigned_to);

-- Processes
CREATE INDEX IF NOT EXISTS idx_processes_owner_id ON processes(owner_id);
CREATE INDEX IF NOT EXISTS idx_processes_status ON processes(status);

-- Process improvements
CREATE INDEX IF NOT EXISTS idx_process_improvements_process_id ON process_improvements(process_id);
CREATE INDEX IF NOT EXISTS idx_process_improvements_status ON process_improvements(status);

-- Leads
CREATE INDEX IF NOT EXISTS idx_leads_assigned ON leads(assigned_to);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);

-- Deals
CREATE INDEX IF NOT EXISTS idx_deals_assigned ON deals(assigned_to);
CREATE INDEX IF NOT EXISTS idx_deals_stage ON deals(stage);

-- Sales activities
CREATE INDEX IF NOT EXISTS idx_sales_activities_deal_id ON sales_activities(deal_id);
CREATE INDEX IF NOT EXISTS idx_sales_activities_created_by ON sales_activities(created_by);

-- Marketing campaigns
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON marketing_campaigns(status);
CREATE INDEX IF NOT EXISTS idx_campaigns_created_by ON marketing_campaigns(created_by);

-- Campaign metrics
CREATE INDEX IF NOT EXISTS idx_campaign_metrics_campaign_id ON campaign_metrics(campaign_id);

-- Marketing content
CREATE INDEX IF NOT EXISTS idx_marketing_content_status ON marketing_content(status);
CREATE INDEX IF NOT EXISTS idx_marketing_content_author ON marketing_content(author_id);

-- ============================================================================================================
-- MIGRATION 015: BANKING SYSTEM
-- Mock bank accounts, transactions, reconciliation, and audit
-- ============================================================================================================

-- ============================================
-- MOCK BANK TABLES
-- ============================================

-- Mock Bank Accounts (simulates real bank accounts)
CREATE TABLE IF NOT EXISTS mock_bank_accounts (
    account_id TEXT PRIMARY KEY,
    account_number TEXT UNIQUE NOT NULL,
    account_name TEXT NOT NULL,
    account_type TEXT NOT NULL CHECK (account_type IN ('checking', 'savings', 'business', 'escrow')),
    currency TEXT NOT NULL DEFAULT 'USD',
    balance REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'frozen', 'closed')),
    created_at TEXT NOT NULL,
    updated_at TEXT
);

-- Mock Bank Transactions (simulates real bank transactions)
CREATE TABLE IF NOT EXISTS mock_bank_transactions (
    transaction_id TEXT PRIMARY KEY,
    from_account TEXT,
    to_account TEXT,
    amount REAL NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    transaction_type TEXT NOT NULL CHECK (transaction_type IN ('transfer', 'deposit', 'withdrawal', 'fee', 'interest', 'reversal')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'reversed')),
    reference TEXT,
    description TEXT,
    initiated_at TEXT NOT NULL,
    completed_at TEXT,
    failed_at TEXT,
    failure_reason TEXT,
    FOREIGN KEY (from_account) REFERENCES mock_bank_accounts(account_id),
    FOREIGN KEY (to_account) REFERENCES mock_bank_accounts(account_id)
);

-- ============================================
-- COMPANY BANK ACCOUNT REGISTRY
-- ============================================

-- Company's bank accounts (links to mock bank or real bank)
CREATE TABLE IF NOT EXISTS bank_accounts_registry (
    id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL UNIQUE, -- Links to mock_bank_accounts.account_id
    account_name TEXT NOT NULL,
    account_number TEXT NOT NULL,
    bank_name TEXT NOT NULL DEFAULT 'Mock Bank',
    account_type TEXT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    initial_balance REAL NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT 1,
    is_primary BOOLEAN NOT NULL DEFAULT 0, -- Primary account for company
    department_id TEXT, -- Optional: link to department
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT,
    FOREIGN KEY (department_id) REFERENCES departments(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- ============================================
-- PAYMENTS INTEGRATION
-- ============================================

-- Add bank_account_id column to payments (if not exists)
ALTER TABLE payments ADD COLUMN bank_account_id TEXT;
ALTER TABLE payments ADD COLUMN bank_transaction_id TEXT; -- Links to mock_bank_transactions
ALTER TABLE payments ADD COLUMN payment_reference TEXT; -- Bank reference number

-- ============================================
-- PAYMENT BATCH PROCESSING
-- ============================================

-- Payment batches (for bulk payments)
CREATE TABLE IF NOT EXISTS payment_batches (
    batch_id TEXT PRIMARY KEY,
    batch_name TEXT NOT NULL,
    batch_type TEXT NOT NULL DEFAULT 'vendor_payment' CHECK (batch_type IN ('vendor_payment', 'payroll', 'refund', 'other')),
    from_account_id TEXT NOT NULL,
    total_amount REAL NOT NULL DEFAULT 0,
    total_payments INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'pending_approval', 'approved', 'processing', 'completed', 'failed')),
    created_by TEXT NOT NULL,
    approved_by TEXT,
    processed_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT,
    FOREIGN KEY (from_account_id) REFERENCES bank_accounts_registry(account_id),
    FOREIGN KEY (created_by) REFERENCES users(id),
    FOREIGN KEY (approved_by) REFERENCES users(id)
);

-- Link payments to batches
ALTER TABLE payments ADD COLUMN batch_id TEXT;

-- ============================================
-- BANKING AUDIT LOG
-- ============================================

-- Separate audit log for banking operations (critical for compliance)
CREATE TABLE IF NOT EXISTS banking_audit_log (
    id TEXT PRIMARY KEY,
    action TEXT NOT NULL, -- create_account, transfer, reverse_transaction, etc.
    entity_id TEXT NOT NULL, -- account_id or transaction_id
    entity_type TEXT NOT NULL DEFAULT 'transaction',
    user_id TEXT,
    details TEXT, -- JSON with full details
    ip_address TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- ============================================
-- BANK STATEMENT STORAGE
-- ============================================

-- Store downloaded bank statements (for future reference)
CREATE TABLE IF NOT EXISTS bank_statements (
    statement_id TEXT PRIMARY KEY,
    account_id TEXT NOT NULL,
    statement_date TEXT NOT NULL,
    period_start TEXT NOT NULL,
    period_end TEXT NOT NULL,
    opening_balance REAL NOT NULL,
    closing_balance REAL NOT NULL,
    total_credits REAL NOT NULL,
    total_debits REAL NOT NULL,
    file_path TEXT, -- Optional: store actual statement file
    downloaded_at TEXT NOT NULL,
    downloaded_by TEXT NOT NULL,
    FOREIGN KEY (account_id) REFERENCES bank_accounts_registry(account_id),
    FOREIGN KEY (downloaded_by) REFERENCES users(id)
);

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================

-- Mock bank indexes
CREATE INDEX IF NOT EXISTS idx_mock_bank_accounts_number ON mock_bank_accounts(account_number);
CREATE INDEX IF NOT EXISTS idx_mock_bank_accounts_status ON mock_bank_accounts(status);
CREATE INDEX IF NOT EXISTS idx_mock_bank_accounts_type ON mock_bank_accounts(account_type);

CREATE INDEX IF NOT EXISTS idx_mock_bank_txns_from_account ON mock_bank_transactions(from_account);
CREATE INDEX IF NOT EXISTS idx_mock_bank_txns_to_account ON mock_bank_transactions(to_account);
CREATE INDEX IF NOT EXISTS idx_mock_bank_txns_status ON mock_bank_transactions(status);
CREATE INDEX IF NOT EXISTS idx_mock_bank_txns_reference ON mock_bank_transactions(reference);
CREATE INDEX IF NOT EXISTS idx_mock_bank_txns_date ON mock_bank_transactions(initiated_at);
CREATE INDEX IF NOT EXISTS idx_mock_bank_txns_type ON mock_bank_transactions(transaction_type);

-- Bank accounts registry indexes
CREATE INDEX IF NOT EXISTS idx_bank_registry_account_id ON bank_accounts_registry(account_id);
CREATE INDEX IF NOT EXISTS idx_bank_registry_department ON bank_accounts_registry(department_id);
CREATE INDEX IF NOT EXISTS idx_bank_registry_is_active ON bank_accounts_registry(is_active);
CREATE INDEX IF NOT EXISTS idx_bank_registry_is_primary ON bank_accounts_registry(is_primary);

-- Payments indexes (for reconciliation)
CREATE INDEX IF NOT EXISTS idx_payments_created_by ON payments(created_by);
CREATE INDEX IF NOT EXISTS idx_payments_bank_account ON payments(bank_account_id);
CREATE INDEX IF NOT EXISTS idx_payments_bank_txn ON payments(bank_transaction_id);
CREATE INDEX IF NOT EXISTS idx_payments_reference ON payments(payment_reference);
CREATE INDEX IF NOT EXISTS idx_payments_batch ON payments(batch_id);

-- Banking audit indexes
CREATE INDEX IF NOT EXISTS idx_banking_audit_action ON banking_audit_log(action);
CREATE INDEX IF NOT EXISTS idx_banking_audit_entity ON banking_audit_log(entity_id);
CREATE INDEX IF NOT EXISTS idx_banking_audit_user ON banking_audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_banking_audit_date ON banking_audit_log(created_at DESC);

-- Payment batch indexes
CREATE INDEX IF NOT EXISTS idx_payment_batches_status ON payment_batches(status);
CREATE INDEX IF NOT EXISTS idx_payment_batches_account ON payment_batches(from_account_id);
CREATE INDEX IF NOT EXISTS idx_payment_batches_created_by ON payment_batches(created_by);
CREATE INDEX IF NOT EXISTS idx_payment_batches_date ON payment_batches(created_at DESC);

-- ============================================
-- SEED DATA (Initial Mock Bank Accounts)
-- ============================================

-- Create default company bank accounts (for demo/testing)
INSERT OR IGNORE INTO mock_bank_accounts (
    account_id, account_number, account_name, account_type, currency, balance, status, created_at
) VALUES 
    ('default-checking', 'ACC0000001', 'Company Checking Account', 'checking', 'USD', 500000.00, 'active', datetime('now')),
    ('default-savings', 'ACC0000002', 'Company Savings Account', 'savings', 'USD', 1000000.00, 'active', datetime('now')),
    ('default-payroll', 'ACC0000003', 'Payroll Account', 'business', 'USD', 250000.00, 'active', datetime('now')),
    ('default-escrow', 'ACC0000004', 'Escrow Account', 'escrow', 'USD', 50000.00, 'active', datetime('now'));

-- ============================================================================================================
-- MIGRATION 016: APPROVAL ESCALATION ENHANCEMENTS
-- Adds columns needed for multi-stage approval workflows with automatic escalation
-- ============================================================================================================

-- ============================================
-- ENHANCE MANAGER APPROVALS TABLE
-- ============================================

-- Add request_description column (for email context)
ALTER TABLE manager_approvals ADD COLUMN request_description TEXT;

-- Add request_amount column (for amount-based routing)
ALTER TABLE manager_approvals ADD COLUMN request_amount REAL;

-- CREATE INDEX IF NOT EXISTS for amount-based queries
CREATE INDEX IF NOT EXISTS idx_manager_approvals_amount ON manager_approvals(request_amount);

-- ============================================
-- ADD ORGANIZATIONAL ROLES FOR ESCALATION
-- ============================================

-- Add common organizational roles if they don't exist
INSERT OR IGNORE INTO roles (id, name, description, permissions, created_at)
VALUES 
('cfo', 'CFO', 'Chief Financial Officer - Approves high-value financial requests', '[]', datetime('now')),
('ceo', 'CEO', 'Chief Executive Officer - Approves executive-level requests', '[]', datetime('now'));

-- ============================================
-- APPROVAL ESCALATION TRACKING
-- ============================================

-- Table to track approval escalation history
CREATE TABLE IF NOT EXISTS approval_escalation_history (
    id TEXT PRIMARY KEY,
    original_approval_id TEXT NOT NULL,
    escalated_approval_id TEXT NOT NULL,
    from_approver_id TEXT NOT NULL,
    to_approver_id TEXT NOT NULL,
    to_approver_role TEXT NOT NULL,
    escalation_reason TEXT NOT NULL, -- 'amount_threshold', 'request_type', 'manual'
    threshold_amount REAL,
    escalated_at TEXT NOT NULL,
    FOREIGN KEY (original_approval_id) REFERENCES manager_approvals(id),
    FOREIGN KEY (escalated_approval_id) REFERENCES manager_approvals(id),
    FOREIGN KEY (from_approver_id) REFERENCES users(id),
    FOREIGN KEY (to_approver_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_escalation_history_original ON approval_escalation_history(original_approval_id);
CREATE INDEX IF NOT EXISTS idx_escalation_history_escalated ON approval_escalation_history(escalated_approval_id);
CREATE INDEX IF NOT EXISTS idx_escalation_history_to_approver ON approval_escalation_history(to_approver_id);

-- ============================================
-- APPROVAL AMOUNT THRESHOLDS
-- ============================================

-- Table to configure amount-based escalation thresholds
CREATE TABLE IF NOT EXISTS approval_amount_thresholds (
    id TEXT PRIMARY KEY,
    request_type TEXT NOT NULL, -- 'expense', 'fund_request', 'payment', 'marketing_campaign'
    threshold_amount REAL NOT NULL,
    required_role TEXT NOT NULL, -- 'cfo', 'ceo', etc.
    description TEXT,
    active BOOLEAN DEFAULT 1,
    created_at TEXT NOT NULL
);

-- Insert default thresholds
INSERT INTO approval_amount_thresholds (id, request_type, threshold_amount, required_role, description, active, created_at)
VALUES
('threshold-expense-cfo', 'expense', 50000.00, 'cfo', 'Expenses over $50K require CFO approval', 1, datetime('now')),
('threshold-expense-ceo', 'expense', 100000.00, 'ceo', 'Expenses over $100K require CEO approval', 1, datetime('now')),
('threshold-fund-cfo', 'fund_request', 50000.00, 'cfo', 'Fund requests over $50K require CFO approval', 1, datetime('now')),
('threshold-fund-ceo', 'fund_request', 100000.00, 'ceo', 'Fund requests over $100K require CEO approval', 1, datetime('now')),
('threshold-payment-cfo', 'payment', 50000.00, 'cfo', 'Payments over $50K require CFO approval', 1, datetime('now')),
('threshold-payment-ceo', 'payment', 100000.00, 'ceo', 'Payments over $100K require CEO approval', 1, datetime('now')),
('threshold-marketing-mgr', 'marketing_campaign', 10000.00, 'marketing_manager', 'Marketing campaigns over $10K require Marketing Manager approval', 1, datetime('now'));

CREATE INDEX IF NOT EXISTS idx_amount_thresholds_type ON approval_amount_thresholds(request_type, active);

-- ============================================================================================================
-- NOTE: Demo/test users are NOT included in migrations.
-- To seed demo users for testing, use the seed_demo_users command from the app after initial setup.
-- This ensures proper password hashing and avoids conflicts with the admin setup flow.
-- ============================================================================================================

-- ============================================================================================================
-- END OF UNIFIED DATABASE MIGRATION FILE
-- All migrations (006-016) have been consolidated into this single file
-- ============================================================================================================
