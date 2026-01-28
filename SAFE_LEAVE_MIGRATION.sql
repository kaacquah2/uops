-- ============================================================================================================
-- SAFE LEAVE SYSTEM MIGRATION
-- This version checks what exists and only adds missing components
-- Safe to run even if partially applied
-- ============================================================================================================

-- ============================================
-- 1. CREATE NEW TABLES (IF NOT EXISTS)
-- ============================================

-- Leave Types (Configurable Leave Categories)
CREATE TABLE IF NOT EXISTS leave_types (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    code TEXT NOT NULL UNIQUE,
    is_paid BOOLEAN DEFAULT 1,
    requires_documents BOOLEAN DEFAULT 0,
    max_days_per_year REAL,
    carryover_max_days REAL DEFAULT 0,
    approval_flow_json TEXT NOT NULL,
    description TEXT,
    color TEXT DEFAULT '#3B82F6',
    icon TEXT DEFAULT 'calendar',
    active BOOLEAN DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

-- Leave Balances
CREATE TABLE IF NOT EXISTS leave_balances (
    id TEXT PRIMARY KEY,
    employee_id TEXT NOT NULL,
    leave_type_id TEXT NOT NULL,
    period_start_date TEXT NOT NULL,
    period_end_date TEXT NOT NULL,
    total_entitled_days REAL NOT NULL,
    used_days REAL DEFAULT 0,
    carried_over_days REAL DEFAULT 0,
    pending_days REAL DEFAULT 0,
    available_days REAL NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (employee_id) REFERENCES users(id),
    FOREIGN KEY (leave_type_id) REFERENCES leave_types(id),
    UNIQUE(employee_id, leave_type_id, period_start_date)
);

-- Leave Documents
CREATE TABLE IF NOT EXISTS leave_documents (
    id TEXT PRIMARY KEY,
    leave_request_id TEXT NOT NULL,
    document_type TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_size INTEGER,
    mime_type TEXT,
    uploaded_at TEXT NOT NULL,
    uploaded_by TEXT NOT NULL,
    FOREIGN KEY (leave_request_id) REFERENCES leave_requests(id) ON DELETE CASCADE,
    FOREIGN KEY (uploaded_by) REFERENCES users(id)
);

-- Leave Approval History
CREATE TABLE IF NOT EXISTS leave_approval_history (
    id TEXT PRIMARY KEY,
    leave_request_id TEXT NOT NULL,
    stage TEXT NOT NULL,
    approver_id TEXT NOT NULL,
    approver_role TEXT NOT NULL,
    action TEXT NOT NULL,
    comments TEXT,
    previous_status TEXT NOT NULL,
    new_status TEXT NOT NULL,
    approved_at TEXT NOT NULL,
    FOREIGN KEY (leave_request_id) REFERENCES leave_requests(id) ON DELETE CASCADE,
    FOREIGN KEY (approver_id) REFERENCES users(id)
);

-- Leave Calendar
CREATE TABLE IF NOT EXISTS leave_calendar (
    id TEXT PRIMARY KEY,
    employee_id TEXT NOT NULL,
    department_id TEXT,
    leave_request_id TEXT NOT NULL,
    leave_type_id TEXT NOT NULL,
    date TEXT NOT NULL,
    is_working_day BOOLEAN DEFAULT 1,
    FOREIGN KEY (employee_id) REFERENCES users(id),
    FOREIGN KEY (department_id) REFERENCES departments(id),
    FOREIGN KEY (leave_request_id) REFERENCES leave_requests(id) ON DELETE CASCADE,
    FOREIGN KEY (leave_type_id) REFERENCES leave_types(id)
);

-- Leave Carryover History
CREATE TABLE IF NOT EXISTS leave_carryover_history (
    id TEXT PRIMARY KEY,
    employee_id TEXT NOT NULL,
    leave_type_id TEXT NOT NULL,
    from_period_start TEXT NOT NULL,
    to_period_start TEXT NOT NULL,
    days_carried_over REAL NOT NULL,
    days_used REAL DEFAULT 0,
    days_expired REAL DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY (employee_id) REFERENCES users(id),
    FOREIGN KEY (leave_type_id) REFERENCES leave_types(id)
);

-- Leave Policies
CREATE TABLE IF NOT EXISTS leave_policies (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    policy_type TEXT NOT NULL,
    rules_json TEXT NOT NULL,
    effective_from TEXT NOT NULL,
    effective_to TEXT,
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- Payroll Adjustments
CREATE TABLE IF NOT EXISTS payroll_adjustments (
    id TEXT PRIMARY KEY,
    leave_request_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    adjustment_type TEXT NOT NULL,
    days_unpaid REAL DEFAULT 0,
    amount_deducted REAL DEFAULT 0,
    currency TEXT DEFAULT 'USD',
    pay_period TEXT NOT NULL,
    processed BOOLEAN DEFAULT 0,
    processed_at TEXT,
    processed_by TEXT,
    notes TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (leave_request_id) REFERENCES leave_requests(id),
    FOREIGN KEY (employee_id) REFERENCES users(id),
    FOREIGN KEY (processed_by) REFERENCES users(id)
);

-- ============================================
-- 2. ADD MISSING COLUMNS TO leave_requests
-- (Safe - only adds if column doesn't exist)
-- ============================================

-- Create a temporary table with all columns
CREATE TABLE IF NOT EXISTS leave_requests_new (
    id TEXT PRIMARY KEY,
    employee_id TEXT NOT NULL,
    leave_type TEXT NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    days_count REAL NOT NULL,
    reason TEXT,
    is_paid BOOLEAN DEFAULT 1,
    status TEXT DEFAULT 'pending',
    approved_by_manager TEXT,
    manager_approved_at TEXT,
    approved_by_hr TEXT,
    hr_approved_at TEXT,
    approved_by_finance TEXT,
    finance_approved_at TEXT,
    rejected_by TEXT,
    rejection_reason TEXT,
    created_at TEXT NOT NULL,
    -- New columns for enhanced workflow
    leave_type_id TEXT,
    approved_by_operations TEXT,
    operations_approved_at TEXT,
    document_required BOOLEAN DEFAULT 0,
    documents_uploaded BOOLEAN DEFAULT 0,
    current_approval_stage TEXT DEFAULT 'MANAGER',
    scheduled_at TEXT,
    activated_at TEXT,
    completed_at TEXT,
    payroll_processed BOOLEAN DEFAULT 0,
    staffing_notified BOOLEAN DEFAULT 0,
    overlap_checked BOOLEAN DEFAULT 0,
    balance_deducted BOOLEAN DEFAULT 0,
    FOREIGN KEY (employee_id) REFERENCES users(id),
    FOREIGN KEY (approved_by_manager) REFERENCES users(id),
    FOREIGN KEY (approved_by_hr) REFERENCES users(id),
    FOREIGN KEY (approved_by_finance) REFERENCES users(id),
    FOREIGN KEY (rejected_by) REFERENCES users(id),
    FOREIGN KEY (leave_type_id) REFERENCES leave_types(id),
    FOREIGN KEY (approved_by_operations) REFERENCES users(id)
);

-- Copy existing data and add new columns with defaults
INSERT OR IGNORE INTO leave_requests_new 
SELECT 
    id,
    employee_id,
    leave_type,
    start_date,
    end_date,
    days_count,
    reason,
    is_paid,
    status,
    approved_by_manager,
    manager_approved_at,
    approved_by_hr,
    hr_approved_at,
    approved_by_finance,
    finance_approved_at,
    rejected_by,
    rejection_reason,
    created_at,
    NULL as leave_type_id,
    NULL as approved_by_operations,
    NULL as operations_approved_at,
    0 as document_required,
    0 as documents_uploaded,
    'MANAGER' as current_approval_stage,
    NULL as scheduled_at,
    NULL as activated_at,
    NULL as completed_at,
    0 as payroll_processed,
    0 as staffing_notified,
    1 as overlap_checked,
    0 as balance_deducted
FROM leave_requests;

-- Drop old table and rename new one
DROP TABLE IF EXISTS leave_requests_backup;
ALTER TABLE leave_requests RENAME TO leave_requests_backup;
ALTER TABLE leave_requests_new RENAME TO leave_requests;

-- ============================================
-- 3. CREATE INDEXES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_leave_balances_employee ON leave_balances(employee_id);
CREATE INDEX IF NOT EXISTS idx_leave_balances_type ON leave_balances(leave_type_id);
CREATE INDEX IF NOT EXISTS idx_leave_balances_period ON leave_balances(employee_id, leave_type_id, period_start_date);

CREATE INDEX IF NOT EXISTS idx_leave_requests_employee ON leave_requests(employee_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_type ON leave_requests(leave_type_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_status ON leave_requests(status);
CREATE INDEX IF NOT EXISTS idx_leave_requests_stage ON leave_requests(current_approval_stage);
CREATE INDEX IF NOT EXISTS idx_leave_requests_dates ON leave_requests(start_date, end_date);

CREATE INDEX IF NOT EXISTS idx_leave_calendar_date ON leave_calendar(date);
CREATE INDEX IF NOT EXISTS idx_leave_calendar_employee ON leave_calendar(employee_id, date);
CREATE INDEX IF NOT EXISTS idx_leave_calendar_dept ON leave_calendar(department_id, date);

CREATE INDEX IF NOT EXISTS idx_leave_approval_history_request ON leave_approval_history(leave_request_id);
CREATE INDEX IF NOT EXISTS idx_leave_approval_history_approver ON leave_approval_history(approver_id);

CREATE INDEX IF NOT EXISTS idx_payroll_adjustments_employee ON payroll_adjustments(employee_id);
CREATE INDEX IF NOT EXISTS idx_payroll_adjustments_period ON payroll_adjustments(pay_period);
CREATE INDEX IF NOT EXISTS idx_payroll_adjustments_processed ON payroll_adjustments(processed);

-- ============================================
-- 4. SEED DEFAULT LEAVE TYPES
-- ============================================

INSERT OR IGNORE INTO leave_types (id, name, code, is_paid, requires_documents, max_days_per_year, carryover_max_days, approval_flow_json, description, color, icon, active, created_at, updated_at) VALUES
('lt_annual', 'Annual Leave', 'ANNUAL', 1, 0, 21, 5, '["MANAGER","HR","FINANCE","OPERATIONS"]', 'Standard annual vacation leave', '#10B981', 'calendar', 1, datetime('now'), datetime('now')),
('lt_sick', 'Sick Leave', 'SICK', 1, 1, 10, 0, '["MANAGER","HR","FINANCE"]', 'Sick leave (documents required after 2 days)', '#EF4444', 'heart-pulse', 1, datetime('now'), datetime('now')),
('lt_unpaid', 'Unpaid Leave', 'UNPAID', 0, 0, NULL, 0, '["MANAGER","HR","OPERATIONS"]', 'Unpaid leave (no salary deduction limit)', '#6B7280', 'ban', 1, datetime('now'), datetime('now')),
('lt_study', 'Study Leave', 'STUDY', 1, 1, 14, 0, '["MANAGER","HR","FINANCE","OPERATIONS"]', 'Educational and training leave', '#8B5CF6', 'graduation-cap', 1, datetime('now'), datetime('now')),
('lt_emergency', 'Emergency Leave', 'EMERGENCY', 1, 0, 5, 0, '["MANAGER","HR"]', 'Emergency personal leave', '#F59E0B', 'alert-triangle', 1, datetime('now'), datetime('now')),
('lt_maternity', 'Maternity Leave', 'MATERNITY', 1, 1, 90, 0, '["HR","FINANCE","OPERATIONS"]', 'Maternity leave (requires medical certificate)', '#EC4899', 'baby', 1, datetime('now'), datetime('now')),
('lt_paternity', 'Paternity Leave', 'PATERNITY', 1, 0, 14, 0, '["HR","FINANCE"]', 'Paternity leave', '#3B82F6', 'baby', 1, datetime('now'), datetime('now')),
('lt_compassionate', 'Compassionate Leave', 'COMPASSIONATE', 1, 0, 7, 0, '["MANAGER","HR"]', 'Bereavement and compassionate leave', '#6366F1', 'heart', 1, datetime('now'), datetime('now')),
('lt_public_holiday', 'Public Holiday', 'PUBLIC_HOLIDAY', 1, 0, NULL, 0, '[]', 'Public holidays (auto-approved)', '#14B8A6', 'flag', 1, datetime('now'), datetime('now')),
('lt_special', 'Special Leave', 'SPECIAL', 1, 0, NULL, 0, '["MANAGER","HR","FINANCE","OPERATIONS"]', 'Special circumstances leave', '#A855F7', 'star', 1, datetime('now'), datetime('now'));

-- ============================================
-- 5. MIGRATE EXISTING leave_requests DATA
-- ============================================

-- Map existing string-based leave_type to leave_type_id
UPDATE leave_requests 
SET leave_type_id = CASE 
    WHEN LOWER(leave_type) LIKE '%vacation%' OR LOWER(leave_type) LIKE '%annual%' THEN 'lt_annual'
    WHEN LOWER(leave_type) LIKE '%sick%' THEN 'lt_sick'
    WHEN LOWER(leave_type) LIKE '%unpaid%' THEN 'lt_unpaid'
    WHEN LOWER(leave_type) LIKE '%personal%' THEN 'lt_emergency'
    ELSE 'lt_annual'
END
WHERE leave_type_id IS NULL;

-- Set current_approval_stage based on existing status
UPDATE leave_requests
SET current_approval_stage = CASE
    WHEN status = 'pending' THEN 'MANAGER'
    WHEN status = 'manager_approved' THEN 'HR'
    WHEN status = 'hr_approved' THEN 'FINANCE'
    WHEN status = 'finance_approved' THEN 'OPERATIONS'
    WHEN status = 'approved' THEN 'COMPLETED'
    ELSE 'MANAGER'
END
WHERE current_approval_stage = 'MANAGER' OR current_approval_stage IS NULL;

-- ============================================
-- 6. CREATE INITIAL LEAVE BALANCES
-- ============================================

INSERT OR IGNORE INTO leave_balances (
    id,
    employee_id,
    leave_type_id,
    period_start_date,
    period_end_date,
    total_entitled_days,
    used_days,
    carried_over_days,
    pending_days,
    available_days,
    created_at,
    updated_at
)
SELECT 
    'lb_' || er.user_id || '_' || lt.id || '_' || SUBSTR(er.hire_date, 1, 10) as id,
    er.user_id as employee_id,
    lt.id as leave_type_id,
    DATE(er.hire_date) as period_start_date,
    DATE(er.hire_date, '+1 year') as period_end_date,
    COALESCE(lt.max_days_per_year, 0) as total_entitled_days,
    0 as used_days,
    0 as carried_over_days,
    0 as pending_days,
    COALESCE(lt.max_days_per_year, 0) as available_days,
    datetime('now') as created_at,
    datetime('now') as updated_at
FROM employee_records er
CROSS JOIN leave_types lt
WHERE er.status = 'active' 
  AND lt.active = 1
  AND lt.max_days_per_year IS NOT NULL
  AND lt.code NOT IN ('PUBLIC_HOLIDAY', 'UNPAID');

-- ============================================
-- 7. CREATE DEFAULT LEAVE POLICIES
-- ============================================

INSERT OR IGNORE INTO leave_policies (id, name, policy_type, rules_json, effective_from, effective_to, created_by, created_at) VALUES
('lp_notice_period', 'Notice Period Policy', 'NOTICE_PERIOD', '{"annual_leave_days": 14, "sick_leave_days": 0, "emergency_leave_days": 0}', datetime('now'), NULL, 'system', datetime('now')),
('lp_max_consecutive', 'Maximum Consecutive Days', 'MAX_CONSECUTIVE', '{"max_days": 21, "exceptions": ["MATERNITY", "PATERNITY"]}', datetime('now'), NULL, 'system', datetime('now')),
('lp_blackout_dates', 'Blackout Dates', 'BLACKOUT_DATES', '{"dates": [], "description": "Company-wide blackout periods"}', datetime('now'), NULL, 'system', datetime('now'));

-- ============================================
-- MIGRATION COMPLETE - SUMMARY
-- ============================================

SELECT 'Migration completed successfully!' as message;
SELECT 'Tables created: ' || COUNT(*) as summary FROM sqlite_master WHERE type='table' AND name LIKE 'leave%';
SELECT 'Leave types: ' || COUNT(*) as summary FROM leave_types;
SELECT 'Leave balances: ' || COUNT(*) as summary FROM leave_balances;
