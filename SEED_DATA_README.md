# 🌱 Comprehensive Seed Data Setup Guide

This guide will help you populate your UOP Platform database with realistic test data including users, departments, tasks, and more.

## 📋 What's Included

### Users & Roles (24 Users)
- **1 Admin** - Full system access
- **1 Executive** - CEO level access
- **1 HR Manager** - Full HR module access
- **1 Finance Manager** - Full finance module access  
- **1 IT Manager** - IT and asset management
- **1 Sales Manager** - Sales module access
- **1 Operations Manager** - Operations and workflows
- **1 Marketing Manager** - Marketing campaigns
- **1 Legal Counsel** - Legal and compliance
- **15+ Staff** - Various roles (recruiters, accountants, analysts, contributors)

### Sample Data
- ✅ 10 Departments (HR, Finance, IT, Sales, Operations, Marketing, Legal, Engineering, Support, Executive)
- ✅ 24 Employee Records with full details
- ✅ 4 Leave Requests (pending, approved, various stages)
- ✅ 3 Expense Reports with line items
- ✅ 5 Department Budgets for 2026
- ✅ 3 Fund Requests (different approval stages)
- ✅ 3 IT Tickets (open, in-progress, resolved)
- ✅ 5 IT Assets (laptops, desktops, phones, servers)
- ✅ 3 Job Postings (currently open)
- ✅ 3 Sales Leads & 3 Deals (different pipeline stages)
- ✅ 3 Marketing Campaigns
- ✅ 3 Contracts (vendor and client)
- ✅ 3 Invoices (pending and paid)
- ✅ 3 Business Processes

---

## 🚀 Installation Steps

### Step 1: Run Permissions First

**IMPORTANT:** Run permissions seed before user data:

```bash
# In DB Browser for SQLite or your SQL client
# Run this file first:
PERMISSIONS_SEED_FINAL.sql
```

### Step 2: Run Comprehensive Seed Data

```bash
# Then run the user and data seed:
COMPREHENSIVE_SEED_DATA.sql
```

### Step 3: Verify Installation

The seed script includes verification queries at the end. You should see:
- ✅ 24 total users (excluding system user)
- ✅ 24 employee records
- ✅ 10 departments
- ✅ Critical roles assigned (finance_manager, executive, hr_manager, operations_manager)

---

## 🔐 Login Credentials

All test accounts use simple passwords for easy testing:

### Management Accounts

| Role | Email | Password |
|------|-------|----------|
| **Admin** | admin@uop.com | Admin123! |
| **Executive** | executive@uop.com | Executive123! |
| **HR Manager** | hr.manager@uop.com | HR123! |
| **Finance Manager** | finance.manager@uop.com | Finance123! |
| **IT Manager** | it.manager@uop.com | IT123! |
| **Sales Manager** | sales.manager@uop.com | Manager123! |
| **Operations Manager** | ops.manager@uop.com | Manager123! |
| **Marketing Manager** | marketing.mgr@uop.com | Manager123! |
| **Legal Counsel** | legal@uop.com | Manager123! |

### Staff Accounts

| Role | Email | Password |
|------|-------|----------|
| **Recruiter** | recruiter@uop.com | User123! |
| **Accountant** | accountant@uop.com | User123! |
| **IT Support** | it.support@uop.com | User123! |
| **Sales Rep** | sales.rep@uop.com | User123! |
| **Content Creator** | content@uop.com | User123! |
| **Paralegal** | paralegal@uop.com | User123! |
| **Analyst** | analyst@uop.com | User123! |
| **Auditor** | auditor@uop.com | User123! |
| **Engineering Manager** | eng.manager@uop.com | Manager123! |
| **Supervisor** | supervisor@uop.com | User123! |

### Regular Contributors

| Name | Email | Password |
|------|-------|----------|
| John Doe | john.doe@uop.com | User123! |
| Jane Smith | jane.smith@uop.com | User123! |
| Bob Jones | bob.jones@uop.com | User123! |
| Mary Johnson | mary.johnson@uop.com | User123! |
| Steve Wilson | steve.wilson@uop.com | User123! |

---

## ✅ Testing the Setup

### 1. Test Critical Roles

Login with these accounts to verify the role assignment issues are fixed:

```
✅ Finance Manager: finance.manager@uop.com / Finance123!
✅ Executive: executive@uop.com / Executive123!
✅ HR Manager: hr.manager@uop.com / HR123!
```

These roles are required for approval workflows. You should no longer see the error:
- ❌ "No active finance_manager assigned"
- ❌ "No active executive assigned"
- ❌ "No active hr_manager assigned"

### 2. Test Leave Approval Workflow

1. **Login as Contributor** (john.doe@uop.com / User123!)
   - Navigate to Leave Requests
   - You should see your pending leave request

2. **Login as Manager** (eng.manager@uop.com / Manager123!)
   - Go to Approvals
   - Approve John's leave request
   - It should move to HR approval stage

3. **Login as HR Manager** (hr.manager@uop.com / HR123!)
   - Go to HR Leave Management
   - Approve the leave request
   - It should move to Finance approval (if paid leave)

4. **Login as Finance Manager** (finance.manager@uop.com / Finance123!)
   - Go to Finance Approvals
   - Approve the leave request
   - Status should change to "Fully Approved"

### 3. Test Expense Approval

1. **Login as Sales Rep** (sales.rep@uop.com / User123!)
   - View existing expense reports
   - Create a new expense report

2. **Login as Finance Manager** (finance.manager@uop.com / Finance123!)
   - Review and approve expense reports

### 4. Test Department Views

Each department head should see different dashboards:

- **HR Manager** → HR Dashboard with recruitment, leave management
- **Finance Manager** → Finance Dashboard with expenses, budgets, invoices
- **IT Manager** → IT Dashboard with tickets and assets
- **Sales Manager** → Sales Dashboard with leads and deals
- **Marketing Manager** → Marketing Dashboard with campaigns

---

## 🔧 Troubleshooting

### Issue: "No active [role] assigned" error persists

**Solution:**
```sql
-- Verify roles are assigned
SELECT u.email, r.name as role
FROM users u
JOIN user_roles ur ON u.id = ur.user_id
JOIN roles r ON ur.role_id = r.id
WHERE r.id IN ('finance_manager', 'executive', 'hr_manager');

-- Should show 3 users with these roles
```

### Issue: Can't login with credentials

**Solution:**
1. Verify the email is correct (check for typos)
2. Password is case-sensitive (e.g., `Admin123!` not `admin123!`)
3. Clear browser cache/cookies
4. Check if user exists:
   ```sql
   SELECT id, email, full_name FROM users WHERE email = 'admin@uop.com';
   ```

### Issue: User has no permissions

**Solution:**
```sql
-- Check role assignment
SELECT * FROM user_roles WHERE user_id = 'user-admin';

-- Check role permissions  
SELECT * FROM role_permissions WHERE role_id = 'admin';

-- Re-run PERMISSIONS_SEED_FINAL.sql if needed
```

### Issue: Sample data not showing

**Solution:**
1. Verify seed script ran completely (check last SELECT statements)
2. Check for errors in SQL output
3. Verify database file location is correct
4. Restart application to refresh cache

---

## 📊 Database Statistics After Seeding

Run these queries to verify your data:

```sql
-- User count by role
SELECT r.name as role, COUNT(ur.user_id) as user_count
FROM roles r
LEFT JOIN user_roles ur ON r.id = ur.role_id
GROUP BY r.id, r.name
ORDER BY user_count DESC;

-- Department employee count
SELECT d.name as department, COUNT(er.id) as employees
FROM departments d
LEFT JOIN employee_records er ON d.id = er.department_id
GROUP BY d.id, d.name
ORDER BY employees DESC;

-- Leave requests by status
SELECT status, COUNT(*) as count
FROM leave_requests
GROUP BY status;

-- Expense reports by status
SELECT status, COUNT(*) as count
FROM expense_reports
GROUP BY status;

-- IT tickets by status
SELECT status, COUNT(*) as count
FROM it_tickets
GROUP BY status;
```

---

## 🎯 What to Test Next

Now that you have comprehensive data, test these features:

### 1. **Approval Workflows** ✅
- Multi-level leave approvals (Manager → HR → Finance)
- Expense report approvals
- Fund request approvals

### 2. **Role-Based Access** ✅
- Each role sees appropriate dashboard
- Permissions properly restrict access
- Sidebar items vary by role

### 3. **Department Management** ✅
- Department budgets and tracking
- Employee assignments
- Department-specific views

### 4. **HR Features** ✅
- Leave balance tracking
- Job posting and applications
- Employee records management
- Performance reviews

### 5. **Finance Features** ✅
- Expense tracking and approval
- Budget management and alerts
- Invoice management
- Fund request workflows
- Payment processing

### 6. **IT Features** ✅
- Ticket management
- Asset tracking
- User support workflows

### 7. **Sales Features** ✅
- Lead management
- Deal pipeline
- Sales activities tracking
- Revenue forecasting

### 8. **Marketing Features** ✅
- Campaign management
- Campaign metrics
- Content creation and publishing

---

## 🔄 Resetting Data

If you need to start over:

```sql
-- WARNING: This deletes ALL data except system user

-- Delete user-related data (cascades to most other tables)
DELETE FROM user_roles WHERE user_id != 'system';
DELETE FROM users WHERE id != 'system';

-- Delete remaining data
DELETE FROM departments;
DELETE FROM leave_requests;
DELETE FROM expense_reports;
DELETE FROM budgets;
DELETE FROM it_tickets;
DELETE FROM it_assets;
-- ... add other tables as needed

-- Then re-run both seed scripts:
-- 1. PERMISSIONS_SEED_FINAL.sql
-- 2. COMPREHENSIVE_SEED_DATA.sql
```

---

## 📞 Need Help?

If you encounter issues:

1. ✅ Check the verification queries at the end of the seed script
2. ✅ Verify permissions were seeded first
3. ✅ Check application logs for errors
4. ✅ Try logging in as admin first (admin@uop.com / Admin123!)
5. ✅ Verify database file location matches app configuration

---

## 🎉 Success!

You should now have:
- ✅ 24 working user accounts with proper roles
- ✅ All critical approval roles assigned (finance_manager, executive, hr_manager)
- ✅ Realistic test data across all modules
- ✅ Sample workflows you can test end-to-end
- ✅ Multiple departments with employees
- ✅ Various approval stages to test

**Login and enjoy testing your fully populated UOP Platform! 🚀**

---

## 🔑 Quick Reference Card

Print or save this for quick access:

```
===========================================
UOP PLATFORM - TEST CREDENTIALS
===========================================

👑 ADMIN
   Email: admin@uop.com
   Pass:  Admin123!

💼 DEPARTMENT HEADS
   Executive:  executive@uop.com    / Executive123!
   HR:         hr.manager@uop.com   / HR123!
   Finance:    finance.manager@uop.com / Finance123!
   IT:         it.manager@uop.com   / IT123!
   Sales:      sales.manager@uop.com / Manager123!
   Operations: ops.manager@uop.com  / Manager123!
   Marketing:  marketing.mgr@uop.com / Manager123!
   Legal:      legal@uop.com        / Manager123!

👥 STAFF
   All other accounts: [email] / User123!
   (john.doe@uop.com, jane.smith@uop.com, etc.)

===========================================
```

---

**Ready to start? Run the seed scripts and login!** 🎊
