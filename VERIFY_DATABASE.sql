-- ============================================================================================================
-- DATABASE VERIFICATION SCRIPT
-- Run this in DB Browser to verify your data exists
-- ============================================================================================================

-- Check database location
SELECT 'Database Verification Report' as title;

-- 1. Check Users
SELECT 'USERS CHECK' as section;
SELECT COUNT(*) as total_users FROM users WHERE id != 'system';
SELECT id, email, full_name FROM users LIMIT 5;

-- 2. Check Roles
SELECT 'ROLES CHECK' as section;
SELECT COUNT(*) as total_roles FROM roles;
SELECT id, name FROM roles;

-- 3. Check User Roles (Critical!)
SELECT 'USER ROLES CHECK' as section;
SELECT COUNT(*) as total_user_roles FROM user_roles;
SELECT ur.user_id, ur.role_id, u.email, r.name as role_name
FROM user_roles ur
JOIN users u ON ur.user_id = u.id
JOIN roles r ON ur.role_id = r.id
LIMIT 10;

-- 4. Check Critical Roles
SELECT 'CRITICAL ROLES CHECK' as section;
SELECT 
    r.name as role_name,
    r.id as role_id,
    COUNT(ur.user_id) as assigned_count,
    GROUP_CONCAT(u.email) as users_with_this_role
FROM roles r
LEFT JOIN user_roles ur ON r.id = ur.role_id
LEFT JOIN users u ON ur.user_id = u.id
WHERE r.id IN ('admin', 'finance_manager', 'executive', 'hr_manager', 'operations_manager')
GROUP BY r.id, r.name;

-- 5. Check Departments
SELECT 'DEPARTMENTS CHECK' as section;
SELECT COUNT(*) as total_departments FROM departments;
SELECT id, name FROM departments;

-- 6. Check Employee Records
SELECT 'EMPLOYEE RECORDS CHECK' as section;
SELECT COUNT(*) as total_employees FROM employee_records;
SELECT er.employee_id, u.email, er.position, d.name as department
FROM employee_records er
JOIN users u ON er.user_id = u.id
LEFT JOIN departments d ON er.department_id = d.id
LIMIT 5;

-- 7. Check Leave Types
SELECT 'LEAVE TYPES CHECK' as section;
SELECT COUNT(*) as total_leave_types FROM leave_types;
SELECT id, name, code FROM leave_types;

-- 8. Check Leave Balances
SELECT 'LEAVE BALANCES CHECK' as section;
SELECT COUNT(*) as total_balances FROM leave_balances;

-- Final Summary
SELECT '=== SUMMARY ===' as section;
SELECT 
    (SELECT COUNT(*) FROM users WHERE id != 'system') as users,
    (SELECT COUNT(*) FROM user_roles) as user_role_assignments,
    (SELECT COUNT(*) FROM roles) as roles,
    (SELECT COUNT(*) FROM departments) as departments,
    (SELECT COUNT(*) FROM employee_records) as employees,
    (SELECT COUNT(*) FROM leave_types) as leave_types,
    (SELECT COUNT(*) FROM leave_balances) as leave_balances;
