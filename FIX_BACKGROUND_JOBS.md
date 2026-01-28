# 🔧 Fix Background Job Errors

## ❌ Current Errors

You're seeing these errors in your terminal:

```
Balance update job failed: no such column: leave_type_id
Leave activation job failed: no such column: activated_at
Escalation job failed: no such column: current_approval_stage
Leave completion job failed: no such column: lr.leave_type_id
Carryover processing job failed: no such table: leave_balances
```

## 🔍 Root Cause

Your database is missing the **Enterprise Leave System** schema. The migration file exists at:
- `src-tauri/migrations/018_enterprise_leave_system.sql`

But it hasn't been applied to your database yet.

---

## ✅ Solution (2 Steps)

### Step 1: Apply the Leave Migration

**Option A: Automated (Recommended)**
```powershell
.\apply-leave-migration.ps1
```

**Option B: Manual (Using DB Browser)**
1. Download [DB Browser for SQLite](https://sqlitebrowser.org/)
2. Open your database: `%APPDATA%\com.uop.platform\uop.db`
3. Go to "Execute SQL" tab
4. Open file: `src-tauri\migrations\018_enterprise_leave_system.sql`
5. Click Execute (▶️)
6. Click "Write Changes" (Ctrl+S)

### Step 2: Run Seed Data (If Not Done Already)

```powershell
.\run-seed-data.ps1
```

This creates users with proper roles and sample data.

### Step 3: Restart Application

Stop your app (Ctrl+C in terminal) and restart:
```bash
npm run tauri dev
```

---

## 📊 What Gets Added

The migration adds:

### New Tables (8)
1. **leave_types** - Configurable leave categories (Annual, Sick, etc.)
2. **leave_balances** - Employee leave balances per type
3. **leave_documents** - Supporting documentation
4. **leave_approval_history** - Detailed audit trail
5. **leave_calendar** - Denormalized calendar view
6. **leave_carryover_history** - Year-over-year tracking
7. **leave_policies** - Company-wide rules
8. **payroll_adjustments** - Unpaid leave impact tracking

### New Columns in `leave_requests` (13)
- `leave_type_id` - Links to leave_types table
- `approved_by_operations` - Operations manager approval
- `operations_approved_at` - Timestamp
- `document_required` - Whether docs needed
- `documents_uploaded` - Upload status
- `current_approval_stage` - MANAGER/HR/FINANCE/OPERATIONS
- `scheduled_at` - When leave is scheduled
- `activated_at` - When leave starts
- `completed_at` - When leave ends
- `payroll_processed` - Payroll integration flag
- `staffing_notified` - Staffing team notification
- `overlap_checked` - Conflict detection
- `balance_deducted` - Balance adjustment flag

### Default Leave Types (10)
1. Annual Leave (21 days)
2. Sick Leave (10 days, requires docs)
3. Unpaid Leave (unlimited)
4. Study Leave (14 days)
5. Emergency Leave (5 days)
6. Maternity Leave (90 days)
7. Paternity Leave (14 days)
8. Compassionate Leave (7 days)
9. Public Holiday (auto-approved)
10. Special Leave (varies)

### Initial Leave Balances
- Automatically creates balances for all active employees
- Based on hire date (rolling 12-month periods)
- Supports carryover rules

---

## 🎯 Verification

After applying the migration and restarting, verify:

```sql
-- Check tables exist
SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'leave%';

-- Check columns exist
PRAGMA table_info(leave_requests);

-- Check leave types
SELECT code, name, max_days_per_year FROM leave_types WHERE active = 1;

-- Check balances created
SELECT COUNT(*) as balance_count FROM leave_balances;
```

Expected results:
- ✅ 8+ tables starting with "leave"
- ✅ leave_requests has 20+ columns
- ✅ 10 leave types
- ✅ Balances for all employees

---

## 🚀 Complete Setup Order

If you're starting fresh, run in this order:

```powershell
# 1. Apply leave migration (fixes background jobs)
.\apply-leave-migration.ps1

# 2. Apply permissions (fixes role-based access)
# Already done if you ran PERMISSIONS_SEED_FINAL.sql

# 3. Create users and sample data
.\run-seed-data.ps1

# 4. Restart application
# Stop with Ctrl+C, then: npm run tauri dev
```

---

## 🔄 What the Background Jobs Do

Once fixed, these jobs will run automatically:

### 1. Balance Update Job (Every hour)
- Updates leave balances after approved requests
- Deducts used days
- Updates available days

### 2. Leave Activation Job (Every 15 minutes)
- Activates leave when start_date arrives
- Updates status from "approved" to "active"
- Sets `activated_at` timestamp

### 3. Escalation Job (Every 30 minutes)
- Sends reminders for pending approvals
- Escalates overdue approvals
- Notifies next level if timeout

### 4. Leave Completion Job (Every hour)
- Completes leave when end_date passes
- Updates status from "active" to "completed"
- Sets `completed_at` timestamp

### 5. Carryover Processing Job (Daily at midnight)
- Processes year-end carryovers
- Creates new balance periods
- Applies carryover limits

---

## 📝 Database Location

Your database is typically at:

**Windows:**
```
C:\Users\[YourUsername]\AppData\Roaming\com.uop.platform\uop.db
```

**Environment Variable:**
```
%APPDATA%\com.uop.platform\uop.db
```

---

## 🆘 Troubleshooting

### Issue: Migration fails with "column already exists"

This means some columns were already added. Safe to ignore - the migration uses `ADD COLUMN` which is idempotent.

### Issue: "no such table: employee_records"

Run the main database migrations first:
```sql
-- Check if table exists
SELECT name FROM sqlite_master WHERE type='table' AND name='employee_records';
```

If missing, you need to run the full migration suite.

### Issue: Background jobs still failing after migration

1. Verify migration applied:
   ```sql
   PRAGMA table_info(leave_requests);
   ```
   Should show `leave_type_id`, `activated_at`, etc.

2. Restart application completely

3. Check logs for new error messages

### Issue: No leave balances created

The migration creates balances for employees in `employee_records`. If you haven't created employees yet:
```sql
-- Check employees
SELECT COUNT(*) FROM employee_records WHERE status = 'active';
```

Run seed data to create employees:
```powershell
.\run-seed-data.ps1
```

---

## ✅ Success Checklist

After applying the fix:

```
□ Migration applied successfully
□ Application restarted
□ No more "no such column" errors in terminal
□ Can view leave requests in UI
□ Background jobs running without errors
□ Leave balances show for employees
□ Can create new leave requests
□ Approval workflow works
```

---

## 🎊 All Fixed!

Once complete, your leave management system will have:
- ✅ Multi-level approval workflows
- ✅ Rolling 12-month leave balances
- ✅ 10 configurable leave types
- ✅ Automatic balance tracking
- ✅ Carryover support
- ✅ Document attachment support
- ✅ Staffing impact tracking
- ✅ Payroll integration hooks
- ✅ Background automation

---

## 📞 Quick Commands

```powershell
# Apply leave migration
.\apply-leave-migration.ps1

# Seed users and data
.\run-seed-data.ps1

# Restart app
# Ctrl+C then: npm run tauri dev

# Check database
sqlite3 "%APPDATA%\com.uop.platform\uop.db" "PRAGMA table_info(leave_requests);"
```

---

**Need more help?** Check:
- `SEED_DATA_INSTALLATION_GUIDE.md` - Full setup guide
- `QUICK_START.md` - Quick reference
- Application logs in terminal

---

*Migration Script: apply-leave-migration.ps1*  
*Seed Data Script: run-seed-data.ps1*
