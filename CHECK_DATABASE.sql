-- ============================================================================================================
-- DATABASE DIAGNOSTIC SCRIPT
-- Run this to see what's currently in your database
-- ============================================================================================================

-- Check permissions table
SELECT 'Permissions count:' as check_type, COUNT(*) as count FROM permissions;
SELECT 'Sample permissions:' as info;
SELECT id, module, resource, action FROM permissions LIMIT 10;

-- Check roles table
SELECT 'Roles count:' as check_type, COUNT(*) as count FROM roles;
SELECT 'All roles:' as info;
SELECT id, name FROM roles;

-- Check role_permissions table
SELECT 'Role-Permission mappings:' as check_type, COUNT(*) as count FROM role_permissions;
SELECT 'Existing mappings:' as info;
SELECT role_id, permission_id, granted FROM role_permissions LIMIT 20;

-- Check if admin role exists
SELECT 'Admin role exists:' as check_type, COUNT(*) as result FROM roles WHERE id = 'admin';

-- Check if wildcard permission exists
SELECT 'Wildcard permission exists:' as check_type, COUNT(*) as result FROM permissions WHERE id = '*:*:*';

-- Check foreign key status
PRAGMA foreign_keys;
