-- ============================================================================================================
-- PERMISSIONS SEED SCRIPT
-- This script creates all permissions and assigns them to appropriate roles
-- Run this ONCE after database setup to fix the missing permissions issue
-- ============================================================================================================

-- ============================================================================================================
-- STEP 1: CREATE ALL PERMISSIONS
-- ============================================================================================================

-- Admin Permissions (Wildcard - grants all access)
INSERT OR IGNORE INTO permissions (id, module, resource, action, description) VALUES
('*:*:*', '*', '*', '*', 'Full system access (admin only)');

-- HR Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description) VALUES
('hr:*:*', 'hr', '*', '*', 'Full HR module access'),
('hr:*:read', 'hr', '*', 'read', 'Read access to all HR resources'),
('hr:leave:read', 'hr', 'leave', 'read', 'View leave requests'),
('hr:leave:write', 'hr', 'leave', 'write', 'Create/edit leave requests'),
('hr:leave:approve', 'hr', 'leave', 'approve', 'Approve leave requests'),
('hr:jobs:read', 'hr', 'jobs', 'read', 'View job postings'),
('hr:jobs:write', 'hr', 'jobs', 'write', 'Create/edit job postings'),
('hr:employees:read', 'hr', 'employees', 'read', 'View employee records'),
('hr:employees:write', 'hr', 'employees', 'write', 'Edit employee records'),
('hr:reviews:read', 'hr', 'reviews', 'read', 'View performance reviews'),
('hr:reviews:write', 'hr', 'reviews', 'write', 'Create/edit performance reviews'),
('hr:onboarding:read', 'hr', 'onboarding', 'read', 'View onboarding workflows'),
('hr:onboarding:write', 'hr', 'onboarding', 'write', 'Manage onboarding');

-- Finance Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description) VALUES
('finance:*:*', 'finance', '*', '*', 'Full finance module access'),
('finance:*:read', 'finance', '*', 'read', 'Read access to all finance resources'),
('finance:expenses:read', 'finance', 'expenses', 'read', 'View expense reports'),
('finance:expenses:write', 'finance', 'expenses', 'write', 'Create/edit expense reports'),
('finance:expenses:approve', 'finance', 'expenses', 'approve', 'Approve expense reports'),
('finance:budgets:read', 'finance', 'budgets', 'read', 'View budgets'),
('finance:budgets:write', 'finance', 'budgets', 'write', 'Create/edit budgets'),
('finance:invoices:read', 'finance', 'invoices', 'read', 'View invoices'),
('finance:invoices:write', 'finance', 'invoices', 'write', 'Create/edit invoices'),
('finance:banking:read', 'finance', 'banking', 'read', 'View bank accounts'),
('finance:banking:write', 'finance', 'banking', 'write', 'Manage bank accounts'),
('finance:approvals:read', 'finance', 'approvals', 'read', 'View pending approvals'),
('finance:approvals:write', 'finance', 'approvals', 'write', 'Process approvals'),
('finance:analytics:read', 'finance', 'analytics', 'read', 'View financial analytics');

-- IT Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description) VALUES
('it:*:*', 'it', '*', '*', 'Full IT module access'),
('it:*:read', 'it', '*', 'read', 'Read access to all IT resources'),
('it:tickets:read', 'it', 'tickets', 'read', 'View IT tickets'),
('it:tickets:write', 'it', 'tickets', 'write', 'Create/edit IT tickets'),
('it:tickets:assign', 'it', 'tickets', 'assign', 'Assign IT tickets'),
('it:assets:read', 'it', 'assets', 'read', 'View IT assets'),
('it:assets:write', 'it', 'assets', 'write', 'Manage IT assets'),
('it:reports:read', 'it', 'reports', 'read', 'View IT reports');

-- Legal Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description) VALUES
('legal:*:*', 'legal', '*', '*', 'Full legal module access'),
('legal:*:read', 'legal', '*', 'read', 'Read access to all legal resources'),
('legal:contracts:read', 'legal', 'contracts', 'read', 'View contracts'),
('legal:contracts:write', 'legal', 'contracts', 'write', 'Create/edit contracts'),
('legal:contracts:approve', 'legal', 'contracts', 'approve', 'Approve contracts'),
('legal:cases:read', 'legal', 'cases', 'read', 'View legal cases'),
('legal:cases:write', 'legal', 'cases', 'write', 'Manage legal cases');

-- Operations Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description) VALUES
('operations:*:*', 'operations', '*', '*', 'Full operations module access'),
('operations:*:read', 'operations', '*', 'read', 'Read access to all operations resources'),
('operations:processes:read', 'operations', 'processes', 'read', 'View processes'),
('operations:processes:write', 'operations', 'processes', 'write', 'Manage processes'),
('operations:improvements:read', 'operations', 'improvements', 'read', 'View process improvements'),
('operations:improvements:write', 'operations', 'improvements', 'write', 'Submit improvements'),
('operations:improvements:approve', 'operations', 'improvements', 'approve', 'Approve improvements');

-- Sales Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description) VALUES
('sales:*:*', 'sales', '*', '*', 'Full sales module access'),
('sales:*:read', 'sales', '*', 'read', 'Read access to all sales resources'),
('sales:leads:read', 'sales', 'leads', 'read', 'View leads'),
('sales:leads:write', 'sales', 'leads', 'write', 'Manage leads'),
('sales:deals:read', 'sales', 'deals', 'read', 'View deals'),
('sales:deals:write', 'sales', 'deals', 'write', 'Manage deals'),
('sales:activities:read', 'sales', 'activities', 'read', 'View sales activities'),
('sales:activities:write', 'sales', 'activities', 'write', 'Log sales activities'),
('sales:reports:read', 'sales', 'reports', 'read', 'View sales reports');

-- Marketing Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description) VALUES
('marketing:*:*', 'marketing', '*', '*', 'Full marketing module access'),
('marketing:*:read', 'marketing', '*', 'read', 'Read access to all marketing resources'),
('marketing:campaigns:read', 'marketing', 'campaigns', 'read', 'View campaigns'),
('marketing:campaigns:write', 'marketing', 'campaigns', 'write', 'Manage campaigns'),
('marketing:content:read', 'marketing', 'content', 'read', 'View content'),
('marketing:content:write', 'marketing', 'content', 'write', 'Create/edit content');

-- Knowledge Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description) VALUES
('knowledge:*:*', 'knowledge', '*', '*', 'Full knowledge module access'),
('knowledge:*:read', 'knowledge', '*', 'read', 'Read access to all knowledge resources'),
('knowledge:*:write', 'knowledge', '*', 'write', 'Create/edit knowledge items');

-- Assets Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description) VALUES
('assets:*:*', 'assets', '*', '*', 'Full assets module access'),
('assets:*:read', 'assets', '*', 'read', 'View assets'),
('assets:*:write', 'assets', '*', 'write', 'Manage assets');

-- Analytics Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description) VALUES
('analytics:*:*', 'analytics', '*', '*', 'Full analytics module access'),
('analytics:*:read', 'analytics', '*', 'read', 'View analytics'),
('analytics:dashboards:write', 'analytics', 'dashboards', 'write', 'Create/edit dashboards'),
('analytics:reports:read', 'analytics', 'reports', 'read', 'View reports'),
('analytics:exports:write', 'analytics', 'exports', 'write', 'Export data');

-- Compliance Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description) VALUES
('compliance:*:*', 'compliance', '*', '*', 'Full compliance module access'),
('compliance:*:read', 'compliance', '*', 'read', 'View compliance information');

-- Risk Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description) VALUES
('risk:*:*', 'risk', '*', '*', 'Full risk module access'),
('risk:*:read', 'risk', '*', 'read', 'View risk information'),
('risk:*:write', 'risk', '*', 'write', 'Manage risks');

-- Governance Module Permissions
INSERT OR IGNORE INTO permissions (id, module, resource, action, description) VALUES
('governance:*:*', 'governance', '*', '*', 'Full governance module access'),
('governance:*:read', 'governance', '*', 'read', 'View governance information'),
('governance:*:write', 'governance', '*', 'write', 'Manage governance');

-- Tasks Module Permissions (available to all)
INSERT OR IGNORE INTO permissions (id, module, resource, action, description) VALUES
('tasks:*:read', 'tasks', '*', 'read', 'View tasks'),
('tasks:*:write', 'tasks', '*', 'write', 'Manage tasks');

-- ============================================================================================================
-- STEP 2: ENSURE ALL ROLES EXIST
-- ============================================================================================================

INSERT OR IGNORE INTO roles (id, name, description, permissions, is_default, created_at) VALUES
('admin', 'Administrator', 'Full system administrator with all permissions', '["*"]', 0, datetime('now')),
('executive', 'Executive', 'Executive level access', '[]', 0, datetime('now')),
('ceo', 'CEO', 'Chief Executive Officer', '[]', 0, datetime('now')),
('cfo', 'CFO', 'Chief Financial Officer', '[]', 0, datetime('now')),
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
('process_analyst', 'Process Analyst', 'Process Improvement Analyst', '[]', 0, datetime('now')),
('marketing_manager', 'Marketing Manager', 'Marketing Department Manager', '[]', 0, datetime('now')),
('content_creator', 'Content Creator', 'Marketing Content Creator', '[]', 0, datetime('now'));

-- ============================================================================================================
-- STEP 3: ASSIGN PERMISSIONS TO ROLES
-- ============================================================================================================

-- Admin: Gets everything
INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted) VALUES
('admin', '*:*:*', 1);

-- Executive: Read access to all modules
INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted) VALUES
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

-- CEO: Same as executive
INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted) VALUES
('ceo', 'hr:*:read', 1),
('ceo', 'finance:*:read', 1),
('ceo', 'it:*:read', 1),
('ceo', 'sales:*:read', 1),
('ceo', 'legal:*:read', 1),
('ceo', 'operations:*:read', 1),
('ceo', 'marketing:*:read', 1),
('ceo', 'knowledge:*:read', 1),
('ceo', 'assets:*:read', 1),
('ceo', 'analytics:*:read', 1),
('ceo', 'compliance:*:read', 1),
('ceo', 'risk:*:read', 1),
('ceo', 'governance:*:read', 1),
('ceo', 'tasks:*:read', 1);

-- CFO: Executive + Finance write access
INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted) VALUES
('cfo', 'hr:*:read', 1),
('cfo', 'finance:*:*', 1),
('cfo', 'it:*:read', 1),
('cfo', 'sales:*:read', 1),
('cfo', 'legal:*:read', 1),
('cfo', 'operations:*:read', 1),
('cfo', 'marketing:*:read', 1),
('cfo', 'knowledge:*:read', 1),
('cfo', 'assets:*:read', 1),
('cfo', 'analytics:*:read', 1),
('cfo', 'compliance:*:read', 1),
('cfo', 'risk:*:read', 1),
('cfo', 'governance:*:read', 1),
('cfo', 'tasks:*:read', 1);

-- HR Manager: Full HR access
INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted) VALUES
('hr_manager', 'hr:*:*', 1),
('hr_manager', 'knowledge:*:read', 1),
('hr_manager', 'assets:*:read', 1),
('hr_manager', 'tasks:*:read', 1),
('hr_manager', 'tasks:*:write', 1);

-- Recruiter: HR read + jobs write
INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted) VALUES
('recruiter', 'hr:*:read', 1),
('recruiter', 'hr:jobs:write', 1),
('recruiter', 'knowledge:*:read', 1),
('recruiter', 'tasks:*:read', 1),
('recruiter', 'tasks:*:write', 1);

-- Finance Manager: Full finance access
INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted) VALUES
('finance_manager', 'finance:*:*', 1),
('finance_manager', 'knowledge:*:read', 1),
('finance_manager', 'assets:*:read', 1),
('finance_manager', 'analytics:*:read', 1),
('finance_manager', 'tasks:*:read', 1),
('finance_manager', 'tasks:*:write', 1);

-- Accountant: Finance read + specific write
INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted) VALUES
('accountant', 'finance:*:read', 1),
('accountant', 'finance:expenses:write', 1),
('accountant', 'finance:invoices:write', 1),
('accountant', 'knowledge:*:read', 1),
('accountant', 'tasks:*:read', 1),
('accountant', 'tasks:*:write', 1);

-- IT Manager: Full IT access
INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted) VALUES
('it_manager', 'it:*:*', 1),
('it_manager', 'assets:*:write', 1),
('it_manager', 'knowledge:*:read', 1),
('it_manager', 'tasks:*:read', 1),
('it_manager', 'tasks:*:write', 1);

-- IT Support: IT read + tickets write
INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted) VALUES
('it_support', 'it:*:read', 1),
('it_support', 'it:tickets:write', 1),
('it_support', 'assets:*:read', 1),
('it_support', 'knowledge:*:read', 1),
('it_support', 'tasks:*:read', 1),
('it_support', 'tasks:*:write', 1);

-- Sales Manager: Full sales access
INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted) VALUES
('sales_manager', 'sales:*:*', 1),
('sales_manager', 'knowledge:*:read', 1),
('sales_manager', 'analytics:*:read', 1),
('sales_manager', 'tasks:*:read', 1),
('sales_manager', 'tasks:*:write', 1);

-- Sales Rep: Sales read + write
INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted) VALUES
('sales_rep', 'sales:*:read', 1),
('sales_rep', 'sales:leads:write', 1),
('sales_rep', 'sales:deals:write', 1),
('sales_rep', 'sales:activities:write', 1),
('sales_rep', 'knowledge:*:read', 1),
('sales_rep', 'tasks:*:read', 1),
('sales_rep', 'tasks:*:write', 1);

-- Legal Counsel: Full legal access
INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted) VALUES
('legal_counsel', 'legal:*:*', 1),
('legal_counsel', 'knowledge:*:read', 1),
('legal_counsel', 'compliance:*:read', 1),
('legal_counsel', 'governance:*:read', 1),
('legal_counsel', 'risk:*:read', 1),
('legal_counsel', 'tasks:*:read', 1),
('legal_counsel', 'tasks:*:write', 1);

-- Paralegal: Legal read + cases write
INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted) VALUES
('paralegal', 'legal:*:read', 1),
('paralegal', 'legal:cases:write', 1),
('paralegal', 'knowledge:*:read', 1),
('paralegal', 'tasks:*:read', 1),
('paralegal', 'tasks:*:write', 1);

-- Operations Manager: Full operations access
INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted) VALUES
('operations_manager', 'operations:*:*', 1),
('operations_manager', 'knowledge:*:read', 1),
('operations_manager', 'tasks:*:read', 1),
('operations_manager', 'tasks:*:write', 1);

-- Process Analyst: Operations read + improvements write
INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted) VALUES
('process_analyst', 'operations:*:read', 1),
('process_analyst', 'operations:improvements:write', 1),
('process_analyst', 'knowledge:*:read', 1),
('process_analyst', 'analytics:*:read', 1),
('process_analyst', 'tasks:*:read', 1),
('process_analyst', 'tasks:*:write', 1);

-- Marketing Manager: Full marketing access
INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted) VALUES
('marketing_manager', 'marketing:*:*', 1),
('marketing_manager', 'knowledge:*:read', 1),
('marketing_manager', 'analytics:*:read', 1),
('marketing_manager', 'tasks:*:read', 1),
('marketing_manager', 'tasks:*:write', 1);

-- Content Creator: Marketing read + content write
INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted) VALUES
('content_creator', 'marketing:*:read', 1),
('content_creator', 'marketing:content:write', 1),
('content_creator', 'knowledge:*:read', 1),
('content_creator', 'tasks:*:read', 1),
('content_creator', 'tasks:*:write', 1);

-- Manager: Basic management permissions
INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted) VALUES
('manager', 'knowledge:*:read', 1),
('manager', 'assets:*:read', 1),
('manager', 'analytics:*:read', 1),
('manager', 'tasks:*:read', 1),
('manager', 'tasks:*:write', 1);

-- Supervisor: Basic supervision permissions
INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted) VALUES
('supervisor', 'knowledge:*:read', 1),
('supervisor', 'assets:*:read', 1),
('supervisor', 'tasks:*:read', 1),
('supervisor', 'tasks:*:write', 1);

-- Analyst: Analytics and reporting
INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted) VALUES
('analyst', 'knowledge:*:read', 1),
('analyst', 'assets:*:read', 1),
('analyst', 'analytics:*:*', 1),
('analyst', 'compliance:*:read', 1),
('analyst', 'tasks:*:read', 1);

-- Auditor: Read-only audit access
INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted) VALUES
('auditor', 'compliance:*:read', 1),
('auditor', 'governance:*:read', 1),
('auditor', 'risk:*:read', 1),
('auditor', 'knowledge:*:read', 1),
('auditor', 'tasks:*:read', 1);

-- Contributor: Basic user permissions
INSERT OR IGNORE INTO role_permissions (role_id, permission_id, granted) VALUES
('contributor', 'knowledge:*:read', 1),
('contributor', 'knowledge:*:write', 1),
('contributor', 'assets:*:read', 1),
('contributor', 'tasks:*:read', 1),
('contributor', 'tasks:*:write', 1);

-- ============================================================================================================
-- VERIFICATION QUERIES
-- ============================================================================================================

-- Check how many permissions were created
-- SELECT COUNT(*) as permission_count FROM permissions;

-- Check how many role-permission mappings were created
-- SELECT COUNT(*) as mapping_count FROM role_permissions;

-- Check admin permissions
-- SELECT p.* FROM permissions p
-- INNER JOIN role_permissions rp ON p.id = rp.permission_id
-- WHERE rp.role_id = 'admin';

-- Check what permissions a specific role has
-- SELECT r.name as role_name, p.* FROM roles r
-- INNER JOIN role_permissions rp ON r.id = rp.role_id
-- INNER JOIN permissions p ON rp.permission_id = p.id
-- WHERE r.id = 'hr_manager'
-- ORDER BY p.module, p.resource, p.action;

-- ============================================================================================================
-- DONE!
-- ============================================================================================================

-- After running this script:
-- 1. Restart your Tauri application
-- 2. Login as admin
-- 3. You should now see all navigation items
-- 4. Other roles will see their specific modules

SELECT 'Permissions seed completed successfully! Restart your application.' as status;
