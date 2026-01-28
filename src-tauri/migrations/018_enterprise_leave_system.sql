-- ============================================================================================================
-- MIGRATION 018: ENTERPRISE LEAVE MANAGEMENT SYSTEM
-- Comprehensive leave management with configurable types, rolling balances, multi-stage approvals
-- ============================================================================================================

-- ============================================
-- 1. CREATE NEW TABLES
-- ============================================

-- Leave Types (Configurable Leave Categories)
CREATE TABLE IF NOT EXISTS leave_types (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    code TEXT NOT NULL UNIQUE, -- ANNUAL, SICK, UNPAID, etc.
    is_paid BOOLEAN DEFAULT 1,
    requires_documents BOOLEAN DEFAULT 0,
    max_days_per_year REAL, -- NULL for unlimited
    carryover_max_days REAL DEFAULT 0, -- Max days that can be carried over
    approval_flow_json TEXT NOT NULL, -- JSON: ["MANAGER", "HR", "FINANCE", "OPERATIONS"]
    description TEXT,
    color TEXT DEFAULT '#3B82F6', -- Hex color for calendar
    icon TEXT DEFAULT 'calendar',
    active BOOLEAN DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

-- Leave Balances (Rolling 12-Month Tracking per Employee)
CREATE TABLE IF NOT EXISTS leave_balances (
    id TEXT PRIMARY KEY,
    employee_id TEXT NOT NULL,
    leave_type_id TEXT NOT NULL,
    period_start_date TEXT NOT NULL, -- Start of 12-month period (hire_date anniversary)
    period_end_date TEXT NOT NULL, -- End of 12-month period
    total_entitled_days REAL NOT NULL, -- Base entitlement for period
    used_days REAL DEFAULT 0, -- Days already used
    carried_over_days REAL DEFAULT 0, -- Days carried from previous period
    pending_days REAL DEFAULT 0, -- Days in pending requests
    available_days REAL NOT NULL, -- Calculated: total + carried_over - used - pending
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (employee_id) REFERENCES users(id),
    FOREIGN KEY (leave_type_id) REFERENCES leave_types(id),
    UNIQUE(employee_id, leave_type_id, period_start_date)
);

-- Leave Documents (Supporting Documentation)
CREATE TABLE IF NOT EXISTS leave_documents (
    id TEXT PRIMARY KEY,
    leave_request_id TEXT NOT NULL,
    document_type TEXT NOT NULL, -- medical_certificate, birth_certificate, etc.
    file_path TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_size INTEGER, -- in bytes
    mime_type TEXT,
    uploaded_at TEXT NOT NULL,
    uploaded_by TEXT NOT NULL,
    FOREIGN KEY (leave_request_id) REFERENCES leave_requests(id) ON DELETE CASCADE,
    FOREIGN KEY (uploaded_by) REFERENCES users(id)
);

-- Leave Approval History (Detailed Audit Trail)
CREATE TABLE IF NOT EXISTS leave_approval_history (
    id TEXT PRIMARY KEY,
    leave_request_id TEXT NOT NULL,
    stage TEXT NOT NULL, -- MANAGER, HR, FINANCE, OPERATIONS
    approver_id TEXT NOT NULL,
    approver_role TEXT NOT NULL,
    action TEXT NOT NULL, -- APPROVED, REJECTED, DELEGATED
    comments TEXT,
    previous_status TEXT NOT NULL,
    new_status TEXT NOT NULL,
    approved_at TEXT NOT NULL,
    FOREIGN KEY (leave_request_id) REFERENCES leave_requests(id) ON DELETE CASCADE,
    FOREIGN KEY (approver_id) REFERENCES users(id)
);

-- Leave Calendar (Denormalized for Fast Queries)
CREATE TABLE IF NOT EXISTS leave_calendar (
    id TEXT PRIMARY KEY,
    employee_id TEXT NOT NULL,
    department_id TEXT,
    leave_request_id TEXT NOT NULL,
    leave_type_id TEXT NOT NULL,
    date TEXT NOT NULL, -- Single date (one row per day)
    is_working_day BOOLEAN DEFAULT 1, -- 0 for weekends/holidays
    FOREIGN KEY (employee_id) REFERENCES users(id),
    FOREIGN KEY (department_id) REFERENCES departments(id),
    FOREIGN KEY (leave_request_id) REFERENCES leave_requests(id) ON DELETE CASCADE,
    FOREIGN KEY (leave_type_id) REFERENCES leave_types(id)
);

-- Leave Carryover History (Track Year-over-Year)
CREATE TABLE IF NOT EXISTS leave_carryover_history (
    id TEXT PRIMARY KEY,
    employee_id TEXT NOT NULL,
    leave_type_id TEXT NOT NULL,
    from_period_start TEXT NOT NULL,
    to_period_start TEXT NOT NULL,
    days_carried_over REAL NOT NULL,
    days_used REAL DEFAULT 0, -- How many carryover days were used
    days_expired REAL DEFAULT 0, -- Days that expired unused
    created_at TEXT NOT NULL,
    FOREIGN KEY (employee_id) REFERENCES users(id),
    FOREIGN KEY (leave_type_id) REFERENCES leave_types(id)
);

-- Leave Policies (Company-Wide Rules)
CREATE TABLE IF NOT EXISTS leave_policies (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    policy_type TEXT NOT NULL, -- BLACKOUT_DATES, NOTICE_PERIOD, etc.
    rules_json TEXT NOT NULL, -- JSON configuration
    effective_from TEXT NOT NULL,
    effective_to TEXT, -- NULL for ongoing
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- Payroll Adjustments (Track Unpaid Leave Impact)
CREATE TABLE IF NOT EXISTS payroll_adjustments (
    id TEXT PRIMARY KEY,
    leave_request_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    adjustment_type TEXT NOT NULL, -- UNPAID_DEDUCTION, PAID_LEAVE
    days_unpaid REAL DEFAULT 0,
    amount_deducted REAL DEFAULT 0,
    currency TEXT DEFAULT 'USD',
    pay_period TEXT NOT NULL, -- 2026-01, 2026-02, etc.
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
-- 2. ALTER EXISTING leave_requests TABLE
-- ============================================

-- Add new columns to support enhanced workflow
ALTER TABLE leave_requests ADD COLUMN leave_type_id TEXT;
ALTER TABLE leave_requests ADD COLUMN approved_by_operations TEXT;
ALTER TABLE leave_requests ADD COLUMN operations_approved_at TEXT;
ALTER TABLE leave_requests ADD COLUMN document_required BOOLEAN DEFAULT 0;
ALTER TABLE leave_requests ADD COLUMN documents_uploaded BOOLEAN DEFAULT 0;
ALTER TABLE leave_requests ADD COLUMN current_approval_stage TEXT DEFAULT 'MANAGER';
ALTER TABLE leave_requests ADD COLUMN scheduled_at TEXT;
ALTER TABLE leave_requests ADD COLUMN activated_at TEXT;
ALTER TABLE leave_requests ADD COLUMN completed_at TEXT;
ALTER TABLE leave_requests ADD COLUMN payroll_processed BOOLEAN DEFAULT 0;
ALTER TABLE leave_requests ADD COLUMN staffing_notified BOOLEAN DEFAULT 0;
ALTER TABLE leave_requests ADD COLUMN overlap_checked BOOLEAN DEFAULT 0;
ALTER TABLE leave_requests ADD COLUMN balance_deducted BOOLEAN DEFAULT 0;

-- Add foreign key constraint (SQLite doesn't support ADD CONSTRAINT, so we note it for app logic)
-- FOREIGN KEY (leave_type_id) REFERENCES leave_types(id)
-- FOREIGN KEY (approved_by_operations) REFERENCES users(id)

-- ============================================
-- 3. CREATE INDEXES FOR PERFORMANCE
-- ============================================

-- Leave balances indexes
CREATE INDEX IF NOT EXISTS idx_leave_balances_employee ON leave_balances(employee_id);
CREATE INDEX IF NOT EXISTS idx_leave_balances_type ON leave_balances(leave_type_id);
CREATE INDEX IF NOT EXISTS idx_leave_balances_period ON leave_balances(employee_id, leave_type_id, period_start_date);

-- Leave requests indexes
CREATE INDEX IF NOT EXISTS idx_leave_requests_employee ON leave_requests(employee_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_type ON leave_requests(leave_type_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_status ON leave_requests(status);
CREATE INDEX IF NOT EXISTS idx_leave_requests_stage ON leave_requests(current_approval_stage);
CREATE INDEX IF NOT EXISTS idx_leave_requests_dates ON leave_requests(start_date, end_date);

-- Leave calendar indexes
CREATE INDEX IF NOT EXISTS idx_leave_calendar_date ON leave_calendar(date);
CREATE INDEX IF NOT EXISTS idx_leave_calendar_employee ON leave_calendar(employee_id, date);
CREATE INDEX IF NOT EXISTS idx_leave_calendar_dept ON leave_calendar(department_id, date);

-- Leave approval history indexes
CREATE INDEX IF NOT EXISTS idx_leave_approval_history_request ON leave_approval_history(leave_request_id);
CREATE INDEX IF NOT EXISTS idx_leave_approval_history_approver ON leave_approval_history(approver_id);

-- Payroll adjustments indexes
CREATE INDEX IF NOT EXISTS idx_payroll_adjustments_employee ON payroll_adjustments(employee_id);
CREATE INDEX IF NOT EXISTS idx_payroll_adjustments_period ON payroll_adjustments(pay_period);
CREATE INDEX IF NOT EXISTS idx_payroll_adjustments_processed ON payroll_adjustments(processed);

-- ============================================
-- 4. SEED DEFAULT LEAVE TYPES
-- ============================================

INSERT INTO leave_types (id, name, code, is_paid, requires_documents, max_days_per_year, carryover_max_days, approval_flow_json, description, color, icon, active, created_at, updated_at) VALUES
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
WHERE current_approval_stage = 'MANAGER' AND status != 'rejected';

-- Mark overlap as checked for existing requests
UPDATE leave_requests SET overlap_checked = 1;

-- ============================================
-- 6. CREATE INITIAL LEAVE BALANCES
-- ============================================

-- Create balances for all active employees (based on employee_records table)
-- For each employee, create a balance for each paid leave type
-- Period starts from hire_date, ends 12 months later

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
  AND lt.code NOT IN ('PUBLIC_HOLIDAY', 'UNPAID'); -- Don't create balances for unlimited types

-- ============================================
-- 7. CREATE DEFAULT LEAVE POLICIES
-- ============================================

INSERT INTO leave_policies (id, name, policy_type, rules_json, effective_from, effective_to, created_by, created_at) VALUES
('lp_notice_period', 'Notice Period Policy', 'NOTICE_PERIOD', '{"annual_leave_days": 14, "sick_leave_days": 0, "emergency_leave_days": 0}', datetime('now'), NULL, 'system', datetime('now')),
('lp_max_consecutive', 'Maximum Consecutive Days', 'MAX_CONSECUTIVE', '{"max_days": 21, "exceptions": ["MATERNITY", "PATERNITY"]}', datetime('now'), NULL, 'system', datetime('now')),
('lp_blackout_dates', 'Blackout Dates', 'BLACKOUT_DATES', '{"dates": [], "description": "Company-wide blackout periods"}', datetime('now'), NULL, 'system', datetime('now'));

-- ============================================
-- MIGRATION COMPLETE
-- ============================================

-- Summary:
-- ✅ 8 new tables created (leave_types, leave_balances, leave_documents, leave_approval_history, leave_calendar, leave_carryover_history, leave_policies, payroll_adjustments)
-- ✅ leave_requests table enhanced with 13 new columns
-- ✅ 9 performance indexes created
-- ✅ 10 default leave types seeded
-- ✅ Existing leave_requests data migrated
-- ✅ Initial leave balances created for all active employees
-- ✅ 3 default policies created
