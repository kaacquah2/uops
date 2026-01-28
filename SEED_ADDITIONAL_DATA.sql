-- ============================================================================================================
-- SEED ADDITIONAL DATA
-- Teams, Delegations, Workflows, Knowledge Items, and IT Assets
-- ============================================================================================================
-- Run this AFTER the main COMPREHENSIVE_SEED_DATA.sql
-- ============================================================================================================

-- ============================================================================================================
-- STEP 1: CREATE TEAMS
-- ============================================================================================================

INSERT OR IGNORE INTO teams (id, name, department_id, lead_id, description, created_at, updated_at) VALUES
-- HR Department Teams
('team-hr-recruiting', 'Recruitment Team', 'dept-hr', 'user-hr-manager', 'Handles all recruitment and hiring activities', datetime('now', '-90 days'), datetime('now', '-90 days')),
('team-hr-operations', 'HR Operations', 'dept-hr', 'user-hr-manager', 'Manages employee records, benefits, and compliance', datetime('now', '-90 days'), datetime('now', '-90 days')),

-- Finance Department Teams
('team-finance-accounting', 'Accounting Team', 'dept-finance', 'user-finance-manager', 'General accounting and bookkeeping', datetime('now', '-85 days'), datetime('now', '-85 days')),
('team-finance-payroll', 'Payroll Team', 'dept-finance', 'user-accountant', 'Payroll processing and management', datetime('now', '-85 days'), datetime('now', '-85 days')),
('team-finance-budgets', 'Budget Planning', 'dept-finance', 'user-finance-manager', 'Budget planning and financial forecasting', datetime('now', '-85 days'), datetime('now', '-85 days')),

-- IT Department Teams
('team-it-infrastructure', 'Infrastructure Team', 'dept-it', 'user-it-manager', 'Maintains servers, networks, and infrastructure', datetime('now', '-80 days'), datetime('now', '-80 days')),
('team-it-support', 'IT Support Team', 'dept-it', 'user-it-support', 'User support and troubleshooting', datetime('now', '-80 days'), datetime('now', '-80 days')),
('team-it-development', 'Development Team', 'dept-it', 'user-it-manager', 'Software development and maintenance', datetime('now', '-80 days'), datetime('now', '-80 days')),

-- Legal Department Teams
('team-legal-contracts', 'Contracts Team', 'dept-legal', 'user-legal-counsel', 'Contract review and negotiation', datetime('now', '-75 days'), datetime('now', '-75 days')),
('team-legal-compliance', 'Compliance Team', 'dept-legal', 'user-legal-counsel', 'Regulatory compliance and risk management', datetime('now', '-75 days'), datetime('now', '-75 days')),

-- Operations Department Teams
('team-ops-process', 'Process Improvement', 'dept-operations', 'user-ops-manager', 'Process optimization and efficiency', datetime('now', '-70 days'), datetime('now', '-70 days')),
('team-ops-facilities', 'Facilities Management', 'dept-operations', 'user-ops-manager', 'Office and facilities management', datetime('now', '-70 days'), datetime('now', '-70 days')),

-- Sales Department Teams
('team-sales-enterprise', 'Enterprise Sales', 'dept-sales', 'user-sales-manager', 'Enterprise and corporate sales', datetime('now', '-65 days'), datetime('now', '-65 days')),
('team-sales-smb', 'SMB Sales', 'dept-sales', 'user-sales-rep', 'Small and medium business sales', datetime('now', '-65 days'), datetime('now', '-65 days')),

-- Marketing Department Teams
('team-marketing-digital', 'Digital Marketing', 'dept-marketing', 'user-marketing-manager', 'Online marketing and social media', datetime('now', '-60 days'), datetime('now', '-60 days')),
('team-marketing-content', 'Content Team', 'dept-marketing', 'user-content-creator', 'Content creation and management', datetime('now', '-60 days'), datetime('now', '-60 days'));

-- ============================================================================================================
-- STEP 2: ASSIGN USERS TO TEAMS
-- ============================================================================================================

INSERT OR IGNORE INTO user_teams (user_id, team_id, assigned_at) VALUES
-- HR Teams
('user-hr-manager', 'team-hr-recruiting', datetime('now', '-90 days')),
('user-hr-manager', 'team-hr-operations', datetime('now', '-90 days')),
('user-recruiter', 'team-hr-recruiting', datetime('now', '-90 days')),

-- Finance Teams
('user-finance-manager', 'team-finance-accounting', datetime('now', '-85 days')),
('user-finance-manager', 'team-finance-budgets', datetime('now', '-85 days')),
('user-accountant', 'team-finance-accounting', datetime('now', '-85 days')),
('user-accountant', 'team-finance-payroll', datetime('now', '-85 days')),

-- IT Teams
('user-it-manager', 'team-it-infrastructure', datetime('now', '-80 days')),
('user-it-manager', 'team-it-development', datetime('now', '-80 days')),
('user-it-support', 'team-it-support', datetime('now', '-80 days')),

-- Legal Teams
('user-legal-counsel', 'team-legal-contracts', datetime('now', '-75 days')),
('user-legal-counsel', 'team-legal-compliance', datetime('now', '-75 days')),
('user-paralegal', 'team-legal-contracts', datetime('now', '-75 days')),

-- Operations Teams
('user-ops-manager', 'team-ops-process', datetime('now', '-70 days')),
('user-ops-manager', 'team-ops-facilities', datetime('now', '-70 days')),
('user-analyst', 'team-ops-process', datetime('now', '-70 days')),

-- Sales Teams
('user-sales-manager', 'team-sales-enterprise', datetime('now', '-65 days')),
('user-sales-manager', 'team-sales-smb', datetime('now', '-65 days')),
('user-sales-rep', 'team-sales-smb', datetime('now', '-65 days')),

-- Marketing Teams
('user-marketing-manager', 'team-marketing-digital', datetime('now', '-60 days')),
('user-marketing-manager', 'team-marketing-content', datetime('now', '-60 days')),
('user-content-creator', 'team-marketing-content', datetime('now', '-60 days'));

-- ============================================================================================================
-- STEP 3: CREATE DELEGATIONS (Active and Historical)
-- ============================================================================================================

INSERT OR IGNORE INTO delegations (id, from_user_id, to_user_id, permissions, start_date, end_date, active, created_at) VALUES
-- Active Delegation: Executive delegates to Finance Manager
('deleg-001', 'user-executive', 'user-finance-manager', '["finance:budgets:approve", "finance:expenses:approve"]', 
 date('now', '-10 days'), date('now', '+20 days'), 1, datetime('now', '-10 days')),

-- Active Delegation: Executive delegates to HR Manager during vacation
('deleg-002', 'user-executive', 'user-hr-manager', '["admin:*", "approval:*"]', 
 date('now', '-5 days'), date('now', '+25 days'), 1, datetime('now', '-5 days')),

-- Active Delegation: HR Manager delegates to Recruiter
('deleg-003', 'user-hr-manager', 'user-recruiter', '["hr:leave:approve", "hr:applications:write"]', 
 date('now', '-3 days'), date('now', '+27 days'), 1, datetime('now', '-3 days')),

-- Active Delegation: IT Manager delegates to IT Support for urgent tickets
('deleg-004', 'user-it-manager', 'user-it-support', '["it:tickets:assign", "it:tickets:resolve"]', 
 date('now', '-7 days'), date('now', '+23 days'), 1, datetime('now', '-7 days')),

-- Expired Delegation: Legal Counsel delegated to Paralegal (historical)
('deleg-005', 'user-legal-counsel', 'user-paralegal', '["legal:contracts:read", "legal:cases:read"]', 
 date('now', '-60 days'), date('now', '-30 days'), 0, datetime('now', '-60 days')),

-- Expired Delegation: Sales Manager delegated during previous leave
('deleg-006', 'user-sales-manager', 'user-sales-rep', '["sales:leads:write", "sales:deals:write"]', 
 date('now', '-45 days'), date('now', '-15 days'), 0, datetime('now', '-45 days'));

-- ============================================================================================================
-- STEP 4: CREATE WORKFLOWS
-- ============================================================================================================

INSERT OR IGNORE INTO workflows (id, name, description, workflow_type, trigger_type, steps, active, created_by, created_at, updated_at) VALUES
-- Expense Approval Workflow
('workflow-expense-001', 'Standard Expense Approval', 'Multi-tier expense approval workflow', 'approval', 'manual', 
 '[{"id":"step1","name":"Manager Review","approver_role":"manager"},{"id":"step2","name":"Finance Review","approver_role":"finance_manager"},{"id":"step3","name":"Final Approval","approver_role":"executive"}]', 
 1, 'user-admin', datetime('now', '-100 days'), datetime('now', '-100 days')),

-- Leave Request Workflow
('workflow-leave-001', 'Leave Request Approval', 'Standard leave request approval', 'approval', 'manual',
 '[{"id":"step1","name":"Manager Approval","approver_role":"manager"},{"id":"step2","name":"HR Review","approver_role":"hr_manager"}]',
 1, 'user-admin', datetime('now', '-95 days'), datetime('now', '-95 days')),

-- Budget Request Workflow
('workflow-budget-001', 'Budget Request Approval', 'Budget allocation and approval', 'approval', 'manual',
 '[{"id":"step1","name":"Department Head","approver_role":"manager"},{"id":"step2","name":"Finance Review","approver_role":"finance_manager"},{"id":"step3","name":"Executive Approval","approver_role":"executive"}]',
 1, 'user-admin', datetime('now', '-90 days'), datetime('now', '-90 days')),

-- IT Ticket Workflow
('workflow-it-001', 'IT Ticket Resolution', 'Standard IT ticket handling workflow', 'task', 'automatic',
 '[{"id":"step1","name":"Triage","assignee_role":"it_support"},{"id":"step2","name":"Investigation","assignee_role":"it_support"},{"id":"step3","name":"Resolution","assignee_role":"it_manager"}]',
 1, 'user-it-manager', datetime('now', '-85 days'), datetime('now', '-85 days')),

-- Contract Review Workflow
('workflow-contract-001', 'Contract Review and Approval', 'Legal contract review process', 'approval', 'manual',
 '[{"id":"step1","name":"Legal Review","approver_role":"legal_counsel"},{"id":"step2","name":"Finance Review","approver_role":"finance_manager"},{"id":"step3","name":"Executive Sign-off","approver_role":"executive"}]',
 1, 'user-legal-counsel', datetime('now', '-80 days'), datetime('now', '-80 days'));

-- ============================================================================================================
-- STEP 5: CREATE WORKFLOW INSTANCES (In Progress)
-- ============================================================================================================

INSERT OR IGNORE INTO workflow_instances (id, workflow_id, status, current_step, context, initiated_by, started_at, completed_at) VALUES
-- In Progress Expense Approval
('instance-001', 'workflow-expense-001', 'in_progress', 1, 
 '{"expense_report_id":"exp-001","amount":1500,"currency":"USD"}', 
 'user-accountant', datetime('now', '-3 days'), NULL),

-- In Progress Leave Request
('instance-002', 'workflow-leave-001', 'in_progress', 0,
 '{"leave_request_id":"leave-001","leave_type":"annual","days":5}',
 'user-recruiter', datetime('now', '-2 days'), NULL),

-- In Progress Budget Request
('instance-003', 'workflow-budget-001', 'in_progress', 1,
 '{"budget_id":"budget-q1-2026-hr","amount":50000,"quarter":"Q1"}',
 'user-hr-manager', datetime('now', '-5 days'), NULL),

-- In Progress IT Ticket
('instance-004', 'workflow-it-001', 'in_progress', 1,
 '{"ticket_id":"ticket-001","priority":"high","issue":"network_outage"}',
 'user-it-support', datetime('now', '-1 day'), NULL),

-- Completed Expense Approval
('instance-005', 'workflow-expense-001', 'completed', 3,
 '{"expense_report_id":"exp-002","amount":800,"currency":"USD"}',
 'user-sales-rep', datetime('now', '-15 days'), datetime('now', '-10 days')),

-- Completed Leave Request
('instance-006', 'workflow-leave-001', 'completed', 2,
 '{"leave_request_id":"leave-002","leave_type":"sick","days":2}',
 'user-marketing-manager', datetime('now', '-20 days'), datetime('now', '-18 days'));

-- ============================================================================================================
-- STEP 6: CREATE WORKFLOW TASKS (Pending and Completed)
-- ============================================================================================================

INSERT OR IGNORE INTO workflow_tasks (id, instance_id, step_id, assigned_to, status, action_taken, due_date, completed_at, created_at) VALUES
-- Pending Tasks
('task-001', 'instance-001', 'step1', 'user-finance-manager', 'pending', NULL, 
 date('now', '+2 days'), NULL, datetime('now', '-3 days')),

('task-002', 'instance-002', 'step1', 'user-hr-manager', 'pending', NULL,
 date('now', '+3 days'), NULL, datetime('now', '-2 days')),

('task-003', 'instance-003', 'step2', 'user-finance-manager', 'pending', NULL,
 date('now', '+1 day'), NULL, datetime('now', '-5 days')),

('task-004', 'instance-004', 'step2', 'user-it-support', 'pending', NULL,
 date('now', '+1 day'), NULL, datetime('now', '-1 day')),

-- Completed Tasks (for completed workflow instances)
('task-005', 'instance-005', 'step1', 'user-finance-manager', 'completed', 'approved',
 date('now', '-13 days'), datetime('now', '-13 days'), datetime('now', '-15 days')),

('task-006', 'instance-005', 'step2', 'user-finance-manager', 'completed', 'approved',
 date('now', '-12 days'), datetime('now', '-12 days'), datetime('now', '-13 days')),

('task-007', 'instance-005', 'step3', 'user-executive', 'completed', 'approved',
 date('now', '-10 days'), datetime('now', '-10 days'), datetime('now', '-12 days')),

('task-008', 'instance-006', 'step1', 'user-hr-manager', 'completed', 'approved',
 date('now', '-19 days'), datetime('now', '-19 days'), datetime('now', '-20 days')),

('task-009', 'instance-006', 'step2', 'user-hr-manager', 'completed', 'approved',
 date('now', '-18 days'), datetime('now', '-18 days'), datetime('now', '-19 days'));

-- ============================================================================================================
-- STEP 7: CREATE KNOWLEDGE ITEMS
-- ============================================================================================================

INSERT OR IGNORE INTO knowledge_items (id, title, content, type, created_by, tags, created_at, updated_at) VALUES
-- IT Knowledge Base
('kb-001', 'How to Reset Your Password', 
 '# Password Reset Guide\n\n1. Go to the login page\n2. Click "Forgot Password"\n3. Enter your email\n4. Check your inbox for reset link\n5. Follow the link and create a new password\n\n**Important:** Passwords must be at least 8 characters with uppercase, lowercase, and numbers.', 
 'guide', 'user-it-support', 'password,security,login', datetime('now', '-60 days'), datetime('now', '-60 days')),

('kb-002', 'VPN Setup Instructions',
 '# VPN Setup\n\n## Windows\n1. Download the VPN client from IT portal\n2. Install and run as administrator\n3. Enter your credentials\n4. Connect to "Corporate Network"\n\n## Mac\n1. Download VPN client for macOS\n2. Open and allow system extension\n3. Enter credentials\n4. Select "Corporate Network"\n\nFor issues, contact IT Support.',
 'guide', 'user-it-manager', 'vpn,network,security,remote', datetime('now', '-55 days'), datetime('now', '-55 days')),

('kb-003', 'Common IT Issues and Solutions',
 '# Quick Troubleshooting\n\n**Slow Computer:**\n- Restart your machine\n- Clear browser cache\n- Close unused applications\n\n**Can''t Access Network Drive:**\n- Check VPN connection\n- Verify credentials\n- Contact IT if persists\n\n**Email Issues:**\n- Check internet connection\n- Try webmail\n- Clear email cache',
 'faq', 'user-it-support', 'troubleshooting,it,support', datetime('now', '-50 days'), datetime('now', '-30 days')),

-- HR Knowledge Base
('kb-004', 'Leave Request Process',
 '# How to Request Leave\n\n1. Log into the HR portal\n2. Navigate to "Leave Requests"\n3. Select leave type (Annual, Sick, Personal)\n4. Choose dates\n5. Add notes/reason\n6. Submit for approval\n\n**Approval Process:**\n- Manager approval (1-2 days)\n- HR review (1 day)\n\nYou''ll receive email notifications at each step.',
 'guide', 'user-hr-manager', 'leave,hr,time-off', datetime('now', '-45 days'), datetime('now', '-45 days')),

('kb-005', 'Expense Report Guidelines',
 '# Expense Reporting\n\n**Eligible Expenses:**\n- Travel (flights, hotels, transport)\n- Meals (within per diem limits)\n- Client entertainment\n- Office supplies\n\n**Requirements:**\n- Original receipts\n- Business justification\n- Manager pre-approval for >$500\n\n**Submission:**\nSubmit within 30 days of expense date.',
 'policy', 'user-finance-manager', 'expenses,finance,reimbursement', datetime('now', '-40 days'), datetime('now', '-40 days')),

-- General Company Policies
('kb-006', 'Remote Work Policy',
 '# Remote Work Guidelines\n\n**Eligibility:**\n- Full-time employees after 90 days\n- Manager approval required\n- Max 2 days/week unless special arrangement\n\n**Requirements:**\n- Stable internet (min 25 Mbps)\n- Quiet workspace\n- Available during core hours (9am-3pm)\n- Responsive on Slack/email\n\n**Equipment:**\n- Laptop provided by IT\n- VPN required for company resources',
 'policy', 'user-hr-manager', 'remote,policy,work-from-home', datetime('now', '-35 days'), datetime('now', '-20 days')),

('kb-007', 'Security Best Practices',
 '# Information Security\n\n**Password Management:**\n- Use unique passwords\n- Enable 2FA on all accounts\n- Use password manager\n- Never share credentials\n\n**Data Protection:**\n- Encrypt sensitive files\n- Don''t email confidential data\n- Lock screen when away\n- Report suspicious emails\n\n**Device Security:**\n- Keep software updated\n- Use full disk encryption\n- Don''t install unauthorized software',
 'policy', 'user-it-manager', 'security,policy,compliance', datetime('now', '-30 days'), datetime('now', '-15 days')),

-- Sales & Marketing
('kb-008', 'Sales Process Overview',
 '# Sales Workflow\n\n## Lead Qualification\n1. Initial contact\n2. Needs assessment\n3. Budget verification\n4. Timeline discussion\n\n## Proposal Stage\n1. Demo/presentation\n2. Custom proposal\n3. Negotiation\n\n## Closing\n1. Contract review\n2. Legal approval\n3. Signature\n4. Handoff to onboarding\n\n**CRM:** Update at each stage!',
 'guide', 'user-sales-manager', 'sales,process,crm', datetime('now', '-25 days'), datetime('now', '-25 days')),

('kb-009', 'Brand Guidelines',
 '# Brand Standards\n\n**Logo Usage:**\n- Primary logo for light backgrounds\n- White logo for dark backgrounds\n- Minimum size: 100px width\n- Clear space: 50% of logo height\n\n**Colors:**\n- Primary: #0066CC\n- Secondary: #00CC99\n- Accent: #FF6600\n\n**Typography:**\n- Headings: Inter Bold\n- Body: Inter Regular\n\nDownload assets from marketing drive.',
 'guide', 'user-marketing-manager', 'brand,marketing,design', datetime('now', '-20 days'), datetime('now', '-20 days')),

-- Operations
('kb-010', 'Process Improvement Requests',
 '# Suggest Improvements\n\n**How to Submit:**\n1. Identify the process issue\n2. Document current state\n3. Propose solution\n4. Estimate impact\n5. Submit via Operations portal\n\n**Review Process:**\n- Operations team reviews (1 week)\n- Feasibility assessment\n- Priority ranking\n- Implementation if approved\n\nRewards for implemented suggestions!',
 'guide', 'user-ops-manager', 'process,improvement,operations', datetime('now', '-15 days'), datetime('now', '-15 days'));

-- ============================================================================================================
-- STEP 8: CREATE IT ASSETS
-- ============================================================================================================

INSERT OR IGNORE INTO it_assets (id, asset_tag, asset_type, make, model, serial_number, assigned_to, purchase_date, warranty_end, status, location, notes, created_at, updated_at) VALUES
-- Laptops
('asset-001', 'LAP-001', 'laptop', 'Dell', 'XPS 15 9520', 'DX9520-SN001', 'user-executive', 
 date('now', '-180 days'), date('now', '+1085 days'), 'active', 'Executive Office', 'Executive primary laptop', 
 datetime('now', '-180 days'), datetime('now', '-180 days')),

('asset-002', 'LAP-002', 'laptop', 'Apple', 'MacBook Pro 16" M2', 'MBP-M2-SN002', 'user-finance-manager',
 date('now', '-170 days'), date('now', '+1095 days'), 'active', 'Executive Office', 'Finance Manager primary laptop',
 datetime('now', '-170 days'), datetime('now', '-170 days')),

('asset-003', 'LAP-003', 'laptop', 'Lenovo', 'ThinkPad X1 Carbon', 'TP-X1C-SN003', 'user-hr-manager',
 date('now', '-160 days'), date('now', '+1105 days'), 'active', 'HR Department', 'HR Manager laptop',
 datetime('now', '-160 days'), datetime('now', '-160 days')),

('asset-004', 'LAP-004', 'laptop', 'Dell', 'Latitude 5530', 'DL5530-SN004', 'user-finance-manager',
 date('now', '-150 days'), date('now', '+1115 days'), 'active', 'Finance Department', 'Finance Manager laptop',
 datetime('now', '-150 days'), datetime('now', '-150 days')),

('asset-005', 'LAP-005', 'laptop', 'HP', 'EliteBook 840 G9', 'HP840-SN005', 'user-it-manager',
 date('now', '-140 days'), date('now', '+1125 days'), 'active', 'IT Department', 'IT Manager laptop',
 datetime('now', '-140 days'), datetime('now', '-140 days')),

-- Desktops
('asset-006', 'DESK-001', 'desktop', 'Dell', 'OptiPlex 7090', 'OP7090-SN006', 'user-accountant',
 date('now', '-200 days'), date('now', '+1065 days'), 'active', 'Finance Department', 'Accounting workstation',
 datetime('now', '-200 days'), datetime('now', '-200 days')),

('asset-007', 'DESK-002', 'desktop', 'HP', 'ProDesk 600 G9', 'PD600-SN007', 'user-it-support',
 date('now', '-190 days'), date('now', '+1075 days'), 'active', 'IT Department', 'IT Support workstation',
 datetime('now', '-190 days'), datetime('now', '-190 days')),

-- Mobile Phones
('asset-008', 'PHONE-001', 'phone', 'Apple', 'iPhone 14 Pro', 'IP14P-SN008', 'user-executive',
 date('now', '-120 days'), date('now', '+610 days'), 'active', 'Executive Office', 'Executive mobile',
 datetime('now', '-120 days'), datetime('now', '-120 days')),

('asset-009', 'PHONE-002', 'phone', 'Samsung', 'Galaxy S23', 'GS23-SN009', 'user-sales-manager',
 date('now', '-110 days'), date('now', '+620 days'), 'active', 'Sales Department', 'Sales Manager mobile',
 datetime('now', '-110 days'), datetime('now', '-110 days')),

('asset-010', 'PHONE-003', 'phone', 'Apple', 'iPhone 14', 'IP14-SN010', 'user-marketing-manager',
 date('now', '-100 days'), date('now', '+630 days'), 'active', 'Marketing Department', 'Marketing Manager mobile',
 datetime('now', '-100 days'), datetime('now', '-100 days')),

-- Servers
('asset-011', 'SRV-001', 'server', 'Dell', 'PowerEdge R750', 'PE-R750-SN011', NULL,
 date('now', '-365 days'), date('now', '+1460 days'), 'active', 'Data Center', 'Primary application server',
 datetime('now', '-365 days'), datetime('now', '-365 days')),

('asset-012', 'SRV-002', 'server', 'HPE', 'ProLiant DL380 Gen10', 'PL-DL380-SN012', NULL,
 date('now', '-350 days'), date('now', '+1475 days'), 'active', 'Data Center', 'Database server',
 datetime('now', '-350 days'), datetime('now', '-350 days')),

-- In Maintenance
('asset-013', 'LAP-006', 'laptop', 'Dell', 'Latitude 5520', 'DL5520-SN013', NULL,
 date('now', '-400 days'), date('now', '+865 days'), 'maintenance', 'IT Department', 'Screen replacement in progress',
 datetime('now', '-400 days'), datetime('now', '-5 days')),

-- Retired Asset
('asset-014', 'DESK-003', 'desktop', 'Dell', 'OptiPlex 7070', 'OP7070-SN014', NULL,
 date('now', '-1200 days'), date('now', '-100 days'), 'retired', 'Storage', 'Retired - replaced with newer model',
 datetime('now', '-1200 days'), datetime('now', '-30 days'));

-- ============================================================================================================
-- VERIFICATION QUERIES
-- ============================================================================================================

-- Summary of seeded data
SELECT '=== SEEDED DATA SUMMARY ===' as section;

SELECT 
    (SELECT COUNT(*) FROM teams) as total_teams,
    (SELECT COUNT(*) FROM user_teams) as total_team_assignments,
    (SELECT COUNT(*) FROM delegations) as total_delegations,
    (SELECT COUNT(*) FROM delegations WHERE active = 1) as active_delegations,
    (SELECT COUNT(*) FROM workflows) as total_workflows,
    (SELECT COUNT(*) FROM workflow_instances) as total_workflow_instances,
    (SELECT COUNT(*) FROM workflow_instances WHERE status = 'in_progress') as active_workflows,
    (SELECT COUNT(*) FROM workflow_tasks) as total_workflow_tasks,
    (SELECT COUNT(*) FROM workflow_tasks WHERE status = 'pending') as pending_tasks,
    (SELECT COUNT(*) FROM knowledge_items) as total_knowledge_items,
    (SELECT COUNT(*) FROM it_assets) as total_assets,
    (SELECT COUNT(*) FROM it_assets WHERE status = 'active') as active_assets;
