-- ============================================================================================================
-- DEBUG STATS API - Run these queries to verify what the backend should be seeing
-- ============================================================================================================

-- These are the EXACT queries the backend runs for the admin stats

-- 1. Total Users (backend query from line 67 of stats.rs)
SELECT 'total_users' as metric, COUNT(*) as value FROM users;

-- 2. Total Departments (backend query from line 71)
SELECT 'total_departments' as metric, COUNT(*) as value FROM departments;

-- 3. Total Teams (backend query from line 75)
SELECT 'total_teams' as metric, COUNT(*) as value FROM teams;

-- 4. Active Roles (backend query from line 79)
SELECT 'active_roles' as metric, COUNT(DISTINCT role_id) as value FROM user_roles;

-- 5. Knowledge Items (backend query from line 83)
SELECT 'total_knowledge_items' as metric, COUNT(*) as value FROM knowledge;

-- 6. Assets (backend query from line 87)
SELECT 'total_assets' as metric, COUNT(*) as value FROM assets;

-- 7. Pending Workflows (backend query from line 91)
SELECT 'pending_workflows' as metric, COUNT(*) as value FROM workflow_instances WHERE status = 'in_progress';

-- 8. Active Delegations (backend query from line 97)
SELECT 'active_delegations' as metric, COUNT(*) as value FROM delegations WHERE active = 1 AND date(end_date) >= date('now');

-- Summary of what the API SHOULD return
SELECT 
    'API RESPONSE' as section,
    (SELECT COUNT(*) FROM users) as total_users,
    (SELECT COUNT(*) FROM departments) as total_departments,
    (SELECT COUNT(*) FROM teams) as total_teams,
    (SELECT COUNT(DISTINCT role_id) FROM user_roles) as active_roles,
    (SELECT COUNT(*) FROM knowledge) as total_knowledge_items,
    (SELECT COUNT(*) FROM assets) as total_assets,
    (SELECT COUNT(*) FROM workflow_instances WHERE status = 'in_progress') as pending_workflows,
    (SELECT COUNT(*) FROM delegations WHERE active = 1 AND date(end_date) >= date('now')) as active_delegations;
