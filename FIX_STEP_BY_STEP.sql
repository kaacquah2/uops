-- ============================================================================================================
-- STEP-BY-STEP PERMISSION FIX
-- Run each section one at a time and check the results
-- ============================================================================================================

-- ============================================================================================================
-- SECTION 1: CHECK WHAT EXISTS
-- ============================================================================================================

SELECT '=== CURRENT STATE ===' as info;
SELECT 'Permissions:', COUNT(*) FROM permissions;
SELECT 'Roles:', COUNT(*) FROM roles;
SELECT 'Role-Permission mappings:', COUNT(*) FROM role_permissions;

-- Show all existing roles
SELECT '=== EXISTING ROLES ===' as info;
SELECT id, name FROM roles ORDER BY id;

-- Show if wildcard permission exists
SELECT '=== WILDCARD PERMISSION ===' as info;
SELECT * FROM permissions WHERE id = '*:*:*';

-- ============================================================================================================
-- SECTION 2: CREATE WILDCARD PERMISSION (IF NOT EXISTS)
-- Run this separately first
-- ============================================================================================================

INSERT OR IGNORE INTO permissions (id, module, resource, action, description) 
VALUES ('*:*:*', '*', '*', '*', 'Full system access (admin only)');

-- Verify it was created
SELECT 'After creating wildcard:' as info;
SELECT * FROM permissions WHERE id = '*:*:*';

-- ============================================================================================================
-- SECTION 3: CREATE ADMIN ROLE (IF NOT EXISTS)
-- Run this separately
-- ============================================================================================================

INSERT OR IGNORE INTO roles (id, name, description, permissions, is_default, created_at) 
VALUES ('admin', 'Administrator', 'Full system administrator', '["*"]', 0, datetime('now'));

-- Verify it was created
SELECT 'After creating admin role:' as info;
SELECT * FROM roles WHERE id = 'admin';

-- ============================================================================================================
-- SECTION 4: ASSIGN ADMIN PERMISSION
-- Only run this after sections 2 and 3 succeed
-- ============================================================================================================

DELETE FROM role_permissions WHERE role_id = 'admin' AND permission_id = '*:*:*';
INSERT INTO role_permissions (role_id, permission_id, granted) 
VALUES ('admin', '*:*:*', 1);

-- Verify
SELECT 'Admin permissions assigned:' as info;
SELECT * FROM role_permissions WHERE role_id = 'admin';

-- ============================================================================================================
-- SECTION 5: CREATE ALL OTHER PERMISSIONS
-- ============================================================================================================

INSERT OR IGNORE INTO permissions (id, module, resource, action, description) VALUES
('hr:*:*', 'hr', '*', '*', 'Full HR module access'),
('hr:*:read', 'hr', '*', 'read', 'Read access to all HR resources'),
('finance:*:*', 'finance', '*', '*', 'Full finance module access'),
('finance:*:read', 'finance', '*', 'read', 'Read access to all finance resources'),
('it:*:*', 'it', '*', '*', 'Full IT module access'),
('it:*:read', 'it', '*', 'read', 'Read access to all IT resources'),
('sales:*:*', 'sales', '*', '*', 'Full sales module access'),
('sales:*:read', 'sales', '*', 'read', 'Read access to all sales resources'),
('legal:*:*', 'legal', '*', '*', 'Full legal module access'),
('legal:*:read', 'legal', '*', 'read', 'Read access to all legal resources'),
('operations:*:*', 'operations', '*', '*', 'Full operations module access'),
('operations:*:read', 'operations', '*', 'read', 'Read access to all operations'),
('marketing:*:*', 'marketing', '*', '*', 'Full marketing module access'),
('marketing:*:read', 'marketing', '*', 'read', 'Read access to all marketing'),
('knowledge:*:*', 'knowledge', '*', '*', 'Full knowledge base access'),
('knowledge:*:read', 'knowledge', '*', 'read', 'Read knowledge base'),
('assets:*:*', 'assets', '*', '*', 'Full asset management access'),
('assets:*:read', 'assets', '*', 'read', 'View assets'),
('analytics:*:*', 'analytics', '*', '*', 'Full analytics access'),
('analytics:*:read', 'analytics', '*', 'read', 'View analytics'),
('compliance:*:*', 'compliance', '*', '*', 'Full compliance access'),
('compliance:*:read', 'compliance', '*', 'read', 'View compliance'),
('risk:*:*', 'risk', '*', '*', 'Full risk management access'),
('risk:*:read', 'risk', '*', 'read', 'View risk data'),
('governance:*:*', 'governance', '*', '*', 'Full governance access'),
('governance:*:read', 'governance', '*', 'read', 'View governance'),
('tasks:*:*', 'tasks', '*', '*', 'Full task management access'),
('tasks:*:read', 'tasks', '*', 'read', 'View all tasks');

SELECT 'Total permissions now:' as info, COUNT(*) FROM permissions;
