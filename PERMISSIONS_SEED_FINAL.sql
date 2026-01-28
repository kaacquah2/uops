-- ============================================================================================================
-- PERMISSIONS SEED SCRIPT (FINAL FIXED VERSION)
-- This script creates all permissions and assigns them to appropriate roles
-- Run this ONCE after database setup
-- ============================================================================================================

-- ============================================================================================================
-- STEP 1: CREATE ALL PERMISSIONS (with created_at for every row)
-- ============================================================================================================

-- Admin Permissions (Wildcard - grants all access)
INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at) VALUES
('*:*:*', '*', '*', '*', 'Full system access (admin only)', datetime('now'));

-- HR Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at) VALUES
('hr:*:*', 'hr', '*', '*', 'Full HR module access', datetime('now')),
('hr:*:read', 'hr', '*', 'read', 'Read access to all HR resources', datetime('now')),
('hr:leave:read', 'hr', 'leave', 'read', 'View leave requests', datetime('now')),
('hr:leave:write', 'hr', 'leave', 'write', 'Create/edit leave requests', datetime('now')),
('hr:leave:approve', 'hr', 'leave', 'approve', 'Approve leave requests', datetime('now')),
('hr:leave:admin', 'hr', 'leave', 'admin', 'Manage leave types and policies', datetime('now')),
('hr:leave:reports', 'hr', 'leave', 'reports', 'View leave reports', datetime('now')),
('hr:leave:balance:adjust', 'hr', 'leave', 'balance:adjust', 'Adjust employee leave balances', datetime('now')),
('hr:reports:read', 'hr', 'reports', 'read', 'View HR reports', datetime('now')),
('hr:jobs:read', 'hr', 'jobs', 'read', 'View job postings', datetime('now')),
('hr:jobs:write', 'hr', 'jobs', 'write', 'Create/edit job postings', datetime('now')),
('hr:employees:read', 'hr', 'employees', 'read', 'View employee records', datetime('now')),
('hr:employees:write', 'hr', 'employees', 'write', 'Edit employee records', datetime('now')),
('hr:reviews:read', 'hr', 'reviews', 'read', 'View performance reviews', datetime('now')),
('hr:reviews:write', 'hr', 'reviews', 'write', 'Create/edit performance reviews', datetime('now')),
('hr:onboarding:read', 'hr', 'onboarding', 'read', 'View onboarding workflows', datetime('now')),
('hr:onboarding:write', 'hr', 'onboarding', 'write', 'Manage onboarding', datetime('now'));

-- Finance Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at) VALUES
('finance:*:*', 'finance', '*', '*', 'Full finance module access', datetime('now')),
('finance:*:read', 'finance', '*', 'read', 'Read access to all finance resources', datetime('now')),
('finance:expenses:read', 'finance', 'expenses', 'read', 'View expense reports', datetime('now')),
('finance:expenses:write', 'finance', 'expenses', 'write', 'Create/edit expense reports', datetime('now')),
('finance:expenses:approve', 'finance', 'expenses', 'approve', 'Approve expense reports', datetime('now')),
('finance:budgets:read', 'finance', 'budgets', 'read', 'View budgets', datetime('now')),
('finance:budgets:write', 'finance', 'budgets', 'write', 'Create/edit budgets', datetime('now')),
('finance:invoices:read', 'finance', 'invoices', 'read', 'View invoices', datetime('now')),
('finance:invoices:write', 'finance', 'invoices', 'write', 'Create/edit invoices', datetime('now')),
('finance:banking:read', 'finance', 'banking', 'read', 'View bank accounts', datetime('now')),
('finance:banking:write', 'finance', 'banking', 'write', 'Manage bank accounts', datetime('now')),
('finance:approvals:read', 'finance', 'approvals', 'read', 'View pending approvals', datetime('now')),
('finance:approvals:write', 'finance', 'approvals', 'write', 'Process approvals', datetime('now')),
('finance:analytics:read', 'finance', 'analytics', 'read', 'View financial analytics', datetime('now')),
('finance:payroll:read', 'finance', 'payroll', 'read', 'View payroll adjustments', datetime('now')),
('finance:payroll:process', 'finance', 'payroll', 'process', 'Process payroll adjustments', datetime('now')),
('finance:*:approve', 'finance', '*', 'approve', 'Approve finance requests', datetime('now'));

-- IT Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at) VALUES
('it:*:*', 'it', '*', '*', 'Full IT module access', datetime('now')),
('it:*:read', 'it', '*', 'read', 'Read access to all IT resources', datetime('now')),
('it:tickets:read', 'it', 'tickets', 'read', 'View IT tickets', datetime('now')),
('it:tickets:write', 'it', 'tickets', 'write', 'Create/edit IT tickets', datetime('now')),
('it:assets:read', 'it', 'assets', 'read', 'View IT assets', datetime('now')),
('it:assets:write', 'it', 'assets', 'write', 'Manage IT assets', datetime('now'));

-- Sales Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at) VALUES
('sales:*:*', 'sales', '*', '*', 'Full sales module access', datetime('now')),
('sales:*:read', 'sales', '*', 'read', 'Read access to all sales resources', datetime('now')),
('sales:leads:read', 'sales', 'leads', 'read', 'View leads', datetime('now')),
('sales:leads:write', 'sales', 'leads', 'write', 'Create/edit leads', datetime('now')),
('sales:deals:read', 'sales', 'deals', 'read', 'View deals', datetime('now')),
('sales:deals:write', 'sales', 'deals', 'write', 'Manage deals', datetime('now'));

-- Legal Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at) VALUES
('legal:*:*', 'legal', '*', '*', 'Full legal module access', datetime('now')),
('legal:*:read', 'legal', '*', 'read', 'Read access to all legal resources', datetime('now')),
('legal:contracts:read', 'legal', 'contracts', 'read', 'View contracts', datetime('now')),
('legal:contracts:write', 'legal', 'contracts', 'write', 'Manage contracts', datetime('now')),
('legal:compliance:read', 'legal', 'compliance', 'read', 'View compliance', datetime('now')),
('legal:compliance:write', 'legal', 'compliance', 'write', 'Manage compliance', datetime('now'));

-- Operations Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at) VALUES
('operations:*:*', 'operations', '*', '*', 'Full operations module access', datetime('now')),
('operations:*:read', 'operations', '*', 'read', 'Read access to all operations resources', datetime('now')),
('operations:workflows:read', 'operations', 'workflows', 'read', 'View workflows', datetime('now')),
('operations:workflows:write', 'operations', 'workflows', 'write', 'Manage workflows', datetime('now')),
('operations:leave:approve', 'operations', 'leave', 'approve', 'Final leave approval', datetime('now')),
('operations:staffing:read', 'operations', 'staffing', 'read', 'View staffing impact', datetime('now'));

-- Marketing Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at) VALUES
('marketing:*:*', 'marketing', '*', '*', 'Full marketing module access', datetime('now')),
('marketing:*:read', 'marketing', '*', 'read', 'Read access to all marketing resources', datetime('now')),
('marketing:campaigns:read', 'marketing', 'campaigns', 'read', 'View campaigns', datetime('now')),
('marketing:campaigns:write', 'marketing', 'campaigns', 'write', 'Manage campaigns', datetime('now')),
('marketing:content:read', 'marketing', 'content', 'read', 'View content', datetime('now')),
('marketing:content:write', 'marketing', 'content', 'write', 'Create content', datetime('now'));

-- Knowledge Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at) VALUES
('knowledge:*:*', 'knowledge', '*', '*', 'Full knowledge base access', datetime('now')),
('knowledge:*:read', 'knowledge', '*', 'read', 'Read knowledge base', datetime('now')),
('knowledge:articles:write', 'knowledge', 'articles', 'write', 'Create/edit articles', datetime('now'));

-- Assets Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at) VALUES
('assets:*:*', 'assets', '*', '*', 'Full asset management access', datetime('now')),
('assets:*:read', 'assets', '*', 'read', 'View assets', datetime('now')),
('assets:*:write', 'assets', '*', 'write', 'Manage assets', datetime('now'));

-- Analytics Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at) VALUES
('analytics:*:*', 'analytics', '*', '*', 'Full analytics access', datetime('now')),
('analytics:*:read', 'analytics', '*', 'read', 'View analytics', datetime('now')),
('analytics:reports:write', 'analytics', 'reports', 'write', 'Create reports', datetime('now'));

-- Compliance Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at) VALUES
('compliance:*:*', 'compliance', '*', '*', 'Full compliance access', datetime('now')),
('compliance:*:read', 'compliance', '*', 'read', 'View compliance', datetime('now')),
('compliance:audits:write', 'compliance', 'audits', 'write', 'Manage audits', datetime('now'));

-- Risk Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at) VALUES
('risk:*:*', 'risk', '*', '*', 'Full risk management access', datetime('now')),
('risk:*:read', 'risk', '*', 'read', 'View risk data', datetime('now')),
('risk:assessments:write', 'risk', 'assessments', 'write', 'Manage risk assessments', datetime('now'));

-- Governance Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at) VALUES
('governance:*:*', 'governance', '*', '*', 'Full governance access', datetime('now')),
('governance:*:read', 'governance', '*', 'read', 'View governance', datetime('now')),
('governance:policies:write', 'governance', 'policies', 'write', 'Manage policies', datetime('now'));

-- Admin Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at) VALUES
('admin:*:*', 'admin', '*', '*', 'Full admin panel access', datetime('now')),
('admin:users:read', 'admin', 'users', 'read', 'View users', datetime('now')),
('admin:users:write', 'admin', 'users', 'write', 'Manage users', datetime('now')),
('admin:roles:read', 'admin', 'roles', 'read', 'View roles', datetime('now')),
('admin:roles:write', 'admin', 'roles', 'write', 'Manage roles', datetime('now')),
('admin:settings:read', 'admin', 'settings', 'read', 'View settings', datetime('now')),
('admin:settings:write', 'admin', 'settings', 'write', 'Manage settings', datetime('now'));

-- Task Management Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description, created_at) VALUES
('tasks:*:*', 'tasks', '*', '*', 'Full task management access', datetime('now')),
('tasks:*:read', 'tasks', '*', 'read', 'View all tasks', datetime('now')),
('tasks:*:write', 'tasks', '*', 'write', 'Manage tasks', datetime('now'));

-- ============================================================================================================
-- STEP 2: VERIFY ROLES EXIST
-- ============================================================================================================

INSERT OR IGNORE INTO roles (id, name, description, permissions, is_default, created_at) VALUES
('admin', 'Administrator', 'Full system administrator', '["*"]', 0, datetime('now')),
('executive', 'Executive', 'Executive level access', '[]', 0, datetime('now')),
('manager', 'Manager', 'Department or team manager', '[]', 0, datetime('now')),
('supervisor', 'Supervisor', 'Team supervisor', '[]', 0, datetime('now')),
('analyst', 'Analyst', 'Data analyst', '[]', 0, datetime('now')),
('contributor', 'Contributor', 'General team member', '[]', 0, datetime('now')),
('auditor', 'Auditor', 'Internal auditor', '[]', 0, datetime('now')),
('hr_manager', 'HR Manager', 'Human Resources Manager', '[]', 0, datetime('now')),
('recruiter', 'Recruiter', 'HR Recruiter', '[]', 0, datetime('now')),
('finance_manager', 'Finance Manager', 'Finance Department Manager', '[]', 0, datetime('now')),
('accountant', 'Accountant', 'Accountant', '[]', 0, datetime('now')),
('it_manager', 'IT Manager', 'IT Department Manager', '[]', 0, datetime('now')),
('it_support', 'IT Support', 'IT Support Specialist', '[]', 0, datetime('now')),
('sales_manager', 'Sales Manager', 'Sales Department Manager', '[]', 0, datetime('now')),
('sales_rep', 'Sales Representative', 'Sales Representative', '[]', 0, datetime('now')),
('legal_counsel', 'Legal Counsel', 'Legal Department Counsel', '[]', 0, datetime('now')),
('paralegal', 'Paralegal', 'Legal Assistant', '[]', 0, datetime('now')),
('operations_manager', 'Operations Manager', 'Operations Department Manager', '[]', 0, datetime('now')),
('marketing_manager', 'Marketing Manager', 'Marketing Department Manager', '[]', 0, datetime('now')),
('content_creator', 'Content Creator', 'Marketing Content Creator', '[]', 0, datetime('now'));

-- ============================================================================================================
-- STEP 3: CLEAR EXISTING ROLE_PERMISSIONS
-- ============================================================================================================

DELETE FROM role_permissions;

-- ============================================================================================================
-- STEP 4: ASSIGN PERMISSIONS TO ROLES
-- ============================================================================================================

-- Admin: Gets everything
INSERT INTO role_permissions (role_id, permission_id, granted) VALUES ('admin', '*:*:*', 1);

-- Executive: Read access to all modules
INSERT INTO role_permissions (role_id, permission_id, granted) VALUES
('executive', 'hr:*:read', 1),
('executive', 'finance:*:read', 1),
('executive', 'it:*:read', 1),
('executive', 'sales:*:read', 1),
('executive', 'legal:*:read', 1),
('executive', 'operations:*:read', 1),
('executive', 'marketing:*:read', 1),
('executive', 'knowledge:*:read', 1),
('executive', 'assets:*:read', 1),
('executive', 'analytics:*:read', 1),
('executive', 'compliance:*:read', 1),
('executive', 'risk:*:read', 1),
('executive', 'governance:*:read', 1),
('executive', 'tasks:*:read', 1);

-- Manager: Read/write in their areas
INSERT INTO role_permissions (role_id, permission_id, granted) VALUES
('manager', 'tasks:*:*', 1),
('manager', 'knowledge:*:read', 1),
('manager', 'analytics:*:read', 1);

-- HR Manager: Full HR access
INSERT INTO role_permissions (role_id, permission_id, granted) VALUES
('hr_manager', 'hr:*:*', 1),
('hr_manager', 'tasks:*:read', 1),
('hr_manager', 'knowledge:*:read', 1);

-- Recruiter: HR recruitment focused
INSERT INTO role_permissions (role_id, permission_id, granted) VALUES
('recruiter', 'hr:jobs:read', 1),
('recruiter', 'hr:jobs:write', 1),
('recruiter', 'hr:employees:read', 1),
('recruiter', 'hr:onboarding:read', 1),
('recruiter', 'hr:onboarding:write', 1),
('recruiter', 'tasks:*:read', 1);

-- Finance Manager: Full finance access
INSERT INTO role_permissions (role_id, permission_id, granted) VALUES
('finance_manager', 'finance:*:*', 1),
('finance_manager', 'analytics:*:read', 1),
('finance_manager', 'tasks:*:read', 1),
('finance_manager', 'knowledge:*:read', 1);

-- Accountant: Finance operational access
INSERT INTO role_permissions (role_id, permission_id, granted) VALUES
('accountant', 'finance:expenses:read', 1),
('accountant', 'finance:expenses:write', 1),
('accountant', 'finance:invoices:read', 1),
('accountant', 'finance:invoices:write', 1),
('accountant', 'finance:banking:read', 1),
('accountant', 'finance:analytics:read', 1),
('accountant', 'tasks:*:read', 1);

-- IT Manager: Full IT access
INSERT INTO role_permissions (role_id, permission_id, granted) VALUES
('it_manager', 'it:*:*', 1),
('it_manager', 'assets:*:*', 1),
('it_manager', 'tasks:*:read', 1),
('it_manager', 'knowledge:*:read', 1);

-- IT Support: IT operational access
INSERT INTO role_permissions (role_id, permission_id, granted) VALUES
('it_support', 'it:tickets:read', 1),
('it_support', 'it:tickets:write', 1),
('it_support', 'it:assets:read', 1),
('it_support', 'knowledge:*:read', 1),
('it_support', 'tasks:*:read', 1);

-- Sales Manager: Full sales access
INSERT INTO role_permissions (role_id, permission_id, granted) VALUES
('sales_manager', 'sales:*:*', 1),
('sales_manager', 'analytics:*:read', 1),
('sales_manager', 'tasks:*:read', 1),
('sales_manager', 'knowledge:*:read', 1);

-- Sales Rep: Sales operational access
INSERT INTO role_permissions (role_id, permission_id, granted) VALUES
('sales_rep', 'sales:leads:read', 1),
('sales_rep', 'sales:leads:write', 1),
('sales_rep', 'sales:deals:read', 1),
('sales_rep', 'sales:deals:write', 1),
('sales_rep', 'tasks:*:read', 1),
('sales_rep', 'knowledge:*:read', 1);

-- Legal Counsel: Full legal access
INSERT INTO role_permissions (role_id, permission_id, granted) VALUES
('legal_counsel', 'legal:*:*', 1),
('legal_counsel', 'compliance:*:read', 1),
('legal_counsel', 'governance:*:read', 1),
('legal_counsel', 'tasks:*:read', 1),
('legal_counsel', 'knowledge:*:read', 1);

-- Paralegal: Legal support access
INSERT INTO role_permissions (role_id, permission_id, granted) VALUES
('paralegal', 'legal:contracts:read', 1),
('paralegal', 'legal:compliance:read', 1),
('paralegal', 'tasks:*:read', 1),
('paralegal', 'knowledge:*:read', 1);

-- Operations Manager: Full operations access
INSERT INTO role_permissions (role_id, permission_id, granted) VALUES
('operations_manager', 'operations:*:*', 1),
('operations_manager', 'tasks:*:*', 1),
('operations_manager', 'analytics:*:read', 1),
('operations_manager', 'knowledge:*:read', 1);

-- Marketing Manager: Full marketing access
INSERT INTO role_permissions (role_id, permission_id, granted) VALUES
('marketing_manager', 'marketing:*:*', 1),
('marketing_manager', 'analytics:*:read', 1),
('marketing_manager', 'tasks:*:read', 1),
('marketing_manager', 'knowledge:*:read', 1);

-- Content Creator: Marketing content access
INSERT INTO role_permissions (role_id, permission_id, granted) VALUES
('content_creator', 'marketing:content:read', 1),
('content_creator', 'marketing:content:write', 1),
('content_creator', 'knowledge:*:read', 1),
('content_creator', 'tasks:*:read', 1);

-- Supervisor: Team oversight
INSERT INTO role_permissions (role_id, permission_id, granted) VALUES
('supervisor', 'tasks:*:read', 1),
('supervisor', 'knowledge:*:read', 1);

-- Analyst: Analytics focus
INSERT INTO role_permissions (role_id, permission_id, granted) VALUES
('analyst', 'analytics:*:read', 1),
('analyst', 'analytics:reports:write', 1),
('analyst', 'knowledge:*:read', 1),
('analyst', 'tasks:*:read', 1);

-- Contributor: Basic access
INSERT INTO role_permissions (role_id, permission_id, granted) VALUES
('contributor', 'tasks:*:read', 1),
('contributor', 'knowledge:*:read', 1);

-- Auditor: Compliance and audit access
INSERT INTO role_permissions (role_id, permission_id, granted) VALUES
('auditor', 'compliance:*:read', 1),
('auditor', 'compliance:audits:write', 1),
('auditor', 'risk:*:read', 1),
('auditor', 'governance:*:read', 1),
('auditor', 'finance:*:read', 1),
('auditor', 'hr:*:read', 1),
('auditor', 'tasks:*:read', 1),
('auditor', 'knowledge:*:read', 1);
