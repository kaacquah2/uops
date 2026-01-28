# 🚀 START HERE - Complete UOP Platform Setup

## 📋 Current Status

You have **TWO** issues to fix:

### ❌ Issue 1: Background Job Errors
```
Balance update job failed: no such column: leave_type_id
Leave activation job failed: no such column: activated_at
Escalation job failed: no such column: current_approval_stage
Carryover processing job failed: no such table: leave_balances
```

### ❌ Issue 2: Missing Users & Role Assignments
```
No active finance_manager assigned. Approvals requiring this role will fail.
No active executive assigned. Approvals requiring this role will fail.
No active hr_manager assigned. Approvals requiring this role will fail.
```

---

## ✅ Complete Fix (3 Simple Steps)

### Step 1: Fix Database Schema (Leave System)

Run this to add missing columns and tables:

```powershell
.\apply-leave-migration.ps1
```

**What this does:**
- Adds `leave_balances` table
- Adds `leave_type_id`, `activated_at`, `current_approval_stage` columns
- Creates 8 new tables for enterprise leave management
- Seeds 10 default leave types
- Creates initial leave balances for employees

---

### Step 2: Create Users & Seed Data

Run this to create 24 users with working credentials:

```powershell
.\run-seed-data.ps1
```

**What this does:**
- Creates 24 users across all roles
- Assigns critical roles: finance_manager, executive, hr_manager
- Creates 10 departments
- Adds sample data (leave requests, expenses, tickets, etc.)
- Populates employee records

---

### Step 3: Restart Application

Stop your app (Ctrl+C) and restart:

```bash
npm run tauri dev
```

---

## 🔐 Test Login

After restart, login with:

```
Email:    admin@uop.com
Password: Admin123!
```

Then test critical roles:
- **Finance Manager:** finance.manager@uop.com / Finance123!
- **HR Manager:** hr.manager@uop.com / HR123!
- **Executive:** executive@uop.com / Executive123!

---

## ✅ Verification Checklist

After completing all steps:

```
□ Step 1: Ran apply-leave-migration.ps1 successfully
□ Step 2: Ran run-seed-data.ps1 successfully
□ Step 3: Restarted application
□ No more "no such column" errors
□ No more "No active [role] assigned" errors
□ Can login as admin
□ Can login as finance manager
□ Can login as HR manager
□ Background jobs running without errors
□ Can view sample leave requests
□ Can view sample expense reports
□ Approval workflows work
```

---

## 📦 Files Created for You

### Setup Scripts
- `apply-leave-migration.ps1` - Fixes background job errors
- `run-seed-data.ps1` - Creates users and data
- `apply-leave-migration.bat` - Batch version
- `run-seed-data.bat` - Batch version

### Documentation
- `FIX_BACKGROUND_JOBS.md` - Detailed fix for schema issues
- `SEED_DATA_INSTALLATION_GUIDE.md` - Complete user setup guide
- `SEED_DATA_README.md` - Full documentation
- `QUICK_START.md` - Quick reference
- `LOGIN_CREDENTIALS.txt` - All login credentials

### Data Files
- `COMPREHENSIVE_SEED_DATA.sql` - Users, departments, sample data
- `PERMISSIONS_SEED_FINAL.sql` - Permissions (already applied)

### Tools
- `generate-more-passwords.html` - Create more password hashes
- `src-tauri/src/bin/generate_password_hash.rs` - Password hasher

---

## 🎯 What You Get

After setup, you'll have:

### Users (24 total)
- ✅ 1 Admin (full access)
- ✅ 1 Executive (CEO)
- ✅ 1 HR Manager ⭐
- ✅ 1 Finance Manager ⭐
- ✅ 1 IT Manager
- ✅ 1 Sales Manager
- ✅ 1 Operations Manager ⭐
- ✅ 1 Marketing Manager
- ✅ 1 Legal Counsel
- ✅ 15+ Staff and Contributors

### Departments (10)
- Executive, HR, Finance, IT, Sales
- Operations, Marketing, Legal, Engineering, Support

### Sample Data
- 4 Leave Requests (various stages)
- 3 Expense Reports
- 5 Department Budgets
- 3 Fund Requests
- 3 IT Tickets
- 5 IT Assets
- 3 Job Postings
- 3 Sales Leads & Deals
- 3 Marketing Campaigns
- 3 Contracts
- 3 Invoices

### Leave System
- 10 Leave Types (Annual, Sick, Emergency, etc.)
- Leave Balances for all employees
- Multi-level approval workflows
- Background automation
- Carryover support

---

## 🆘 If Something Goes Wrong

### Can't run PowerShell scripts?

**Manual Option Using DB Browser:**
1. Download [DB Browser for SQLite](https://sqlitebrowser.org/)
2. Open database: `%APPDATA%\com.uop.platform\uop.db`
3. Execute SQL tab → Run these files in order:
   - `src-tauri\migrations\018_enterprise_leave_system.sql`
   - `PERMISSIONS_SEED_FINAL.sql` (if not done)
   - `COMPREHENSIVE_SEED_DATA.sql`
4. Save changes (Ctrl+S) after each file
5. Restart application

### Still seeing errors?

Check:
1. **Database location:** `%APPDATA%\com.uop.platform\uop.db`
2. **Migrations applied:** Check for `leave_balances` table
3. **Users created:** Check for users in database
4. **App restarted:** Must restart after migrations
5. **Logs:** Check terminal for specific errors

---

## 📖 Detailed Documentation

For more information:

| Topic | Document |
|-------|----------|
| **Quick Start** | `QUICK_START.md` |
| **Background Job Fix** | `FIX_BACKGROUND_JOBS.md` |
| **User Setup** | `SEED_DATA_INSTALLATION_GUIDE.md` |
| **All Credentials** | `LOGIN_CREDENTIALS.txt` |
| **Full Docs** | `SEED_DATA_README.md` |

---

## 🎊 You're Almost There!

Just run these two commands:

```powershell
# 1. Fix database schema
.\apply-leave-migration.ps1

# 2. Create users and data
.\run-seed-data.ps1

# 3. Restart app (Ctrl+C then restart)
npm run tauri dev
```

Then login and enjoy your fully functional UOP Platform! 🚀

---

## 💡 Pro Tips

### Test the Complete Approval Workflow

```
1. Login: john.doe@uop.com / User123!
   View pending leave request

2. Login: eng.manager@uop.com / Manager123!
   Approve → moves to HR

3. Login: hr.manager@uop.com / HR123!
   Approve → moves to Finance

4. Login: finance.manager@uop.com / Finance123!
   Final approval ✓
```

### Add More Users

Use the password hash generator:
```bash
cd src-tauri
cargo run --bin generate_password_hash "YourPassword123!"
```

Or open `generate-more-passwords.html` in a browser.

---

## ✨ Success!

After setup:
- ✅ No background job errors
- ✅ All approval roles assigned
- ✅ 24 working user accounts
- ✅ Complete test data
- ✅ Multi-level workflows
- ✅ Enterprise leave system

**Happy testing! 🎉**

---

*Created: 2026*  
*Scripts: apply-leave-migration.ps1, run-seed-data.ps1*
