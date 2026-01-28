-- ============================================================================================================
-- VERIFY STATS API - CORRECTED TABLE NAMES
-- Run this to verify what the admin dashboard will now show
-- ============================================================================================================

-- These are the CORRECT queries with the CORRECT table names

SELECT 'ADMIN DASHBOARD STATS (CORRECTED)' as section;

SELECT 
    (SELECT COUNT(*) FROM users) as total_users,
    (SELECT COUNT(*) FROM departments) as total_departments,
    (SELECT COUNT(*) FROM teams) as total_teams,
    (SELECT COUNT(DISTINCT role_id) FROM user_roles) as active_roles,
    (SELECT COUNT(*) FROM knowledge_items) as total_knowledge_items,
    (SELECT COUNT(*) FROM it_assets) as total_assets,
    (SELECT COUNT(*) FROM workflow_instances WHERE status = 'in_progress') as pending_workflows,
    (SELECT COUNT(*) FROM delegations WHERE active = 1 AND date(end_date) >= date('now')) as active_delegations;

-- Individual checks
SELECT 'USERS' as metric, COUNT(*) as count FROM users;
SELECT 'DEPARTMENTS' as metric, COUNT(*) as count FROM departments;
SELECT 'TEAMS' as metric, COUNT(*) as count FROM teams;
SELECT 'USER_ROLES (distinct)' as metric, COUNT(DISTINCT role_id) as count FROM user_roles;
SELECT 'KNOWLEDGE_ITEMS' as metric, COUNT(*) as count FROM knowledge_items;
SELECT 'IT_ASSETS' as metric, COUNT(*) as count FROM it_assets;
SELECT 'WORKFLOW_INSTANCES (in_progress)' as metric, COUNT(*) as count FROM workflow_instances WHERE status = 'in_progress';
SELECT 'DELEGATIONS (active)' as metric, COUNT(*) as count FROM delegations WHERE active = 1 AND date(end_date) >= date('now');
