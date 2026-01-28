# Additional Seed Data - Teams, Workflows, Knowledge & Assets

This seed file adds realistic operational data to your UOP platform.

## 📦 What Gets Seeded

### 1. **Teams** (16 teams across all departments)
- **HR:** Recruitment Team, HR Operations
- **Finance:** Accounting Team, Payroll Team, Budget Planning
- **IT:** Infrastructure Team, IT Support Team, Development Team
- **Legal:** Contracts Team, Compliance Team
- **Operations:** Process Improvement, Facilities Management
- **Sales:** Enterprise Sales, SMB Sales
- **Marketing:** Digital Marketing, Content Team

**Team assignments:** 24 user-to-team assignments

### 2. **Delegations** (6 delegations)
- ✅ **4 Active:**
  - CFO → Finance Manager (budget & expense approval)
  - CEO → Executive (admin & approval permissions)
  - HR Manager → Recruiter (leave & application approval)
  - IT Manager → IT Support (ticket management)
  
- 📅 **2 Expired:**
  - Legal Counsel → Paralegal (historical)
  - Sales Manager → Sales Rep (historical)

### 3. **Workflows** (5 workflows)
- **Expense Approval** (3-step: Manager → Finance → CFO)
- **Leave Request** (2-step: Manager → HR)
- **Budget Request** (3-step: Manager → Finance → Executive)
- **IT Ticket Resolution** (3-step task workflow)
- **Contract Review** (3-step: Legal → Finance → Executive)

### 4. **Workflow Instances** (6 instances)
- **4 In Progress:**
  - Expense approval (at Finance review)
  - Leave request (awaiting manager)
  - Budget request (at Finance review)
  - IT ticket (under investigation)
  
- **2 Completed:**
  - Expense approval (fully approved)
  - Leave request (fully approved)

### 5. **Workflow Tasks** (9 tasks)
- **4 Pending:**
  - Finance manager expense review
  - HR manager leave approval
  - Finance manager budget review
  - IT support ticket investigation
  
- **5 Completed:**
  - Historical tasks from completed workflows

### 6. **Knowledge Items** (10 articles)
- **IT:** Password reset, VPN setup, troubleshooting
- **HR:** Leave process, remote work policy
- **Finance:** Expense guidelines
- **Security:** Best practices
- **Sales:** Sales process
- **Marketing:** Brand guidelines
- **Operations:** Process improvement

### 7. **IT Assets** (14 assets)
- **Laptops:** 5 (Dell, Apple, Lenovo, HP)
- **Desktops:** 2 (Dell, HP)
- **Phones:** 3 (Apple, Samsung)
- **Servers:** 2 (Dell, HPE)
- **Maintenance:** 1 laptop
- **Retired:** 1 desktop

---

## 🚀 Installation

### Option 1: Using the Batch Script (Easiest)

1. **Double-click:** `run-additional-seed.bat`
2. DB Browser will open automatically
3. In DB Browser:
   - Go to **"Execute SQL"** tab
   - Click **"Open SQL file"**
   - Select **`SEED_ADDITIONAL_DATA.sql`**
   - Click **"Execute"** (▶️ button)
   - Click **"Write Changes"** (💾 or Ctrl+S)
4. Close DB Browser
5. Restart your app: `npm run tauri dev`

### Option 2: Manual DB Browser

1. Open **DB Browser for SQLite**
2. Open database: `%APPDATA%\com.uop.platform\uop.db`
3. Go to **"Execute SQL"** tab
4. Open **`SEED_ADDITIONAL_DATA.sql`**
5. Click **"Execute"**
6. Click **"Write Changes"** (Ctrl+S)
7. Close DB Browser
8. Restart app: `npm run tauri dev`

---

## ✅ Verification

After seeding, the SQL file automatically runs verification queries. You should see:

```
total_teams: 16
total_team_assignments: 24
total_delegations: 6
active_delegations: 4
total_workflows: 5
total_workflow_instances: 6
active_workflows: 4
total_workflow_tasks: 9
pending_tasks: 4
total_knowledge_items: 10
total_assets: 14
active_assets: 12
```

**In the Admin Dashboard:**
- Total Users: **26**
- Departments: **10**
- Teams: **16** ✨ (was 0)
- Active Roles: **23**
- Knowledge Items: **10** ✨ (was 0)
- Assets: **14** ✨ (was 0)
- Active Workflows: **4** ✨ (was 0)
- Active Delegations: **4** ✨ (was 0)

---

## 📊 What Can You Test Now?

### 1. **Teams Management**
- View teams by department
- See team members
- Check team leads

### 2. **Delegations**
- View active delegations
- See who's delegating to whom
- Check delegated permissions

### 3. **Workflows**
- View active workflow instances
- See pending tasks
- Check workflow progress
- Test approval flows

### 4. **Knowledge Base**
- Browse knowledge articles
- Search by tags
- View by category (IT, HR, Finance, etc.)

### 5. **IT Assets**
- View asset inventory
- See who's assigned what
- Check warranty status
- Filter by status (active, maintenance, retired)

---

## 🔐 Key Users for Testing

Use these accounts to test different workflows:

**Approvers:**
- **Finance Manager:** `finance.manager@company.com` / `FinanceManager123!`
- **HR Manager:** `hr.manager@company.com` / `HRManager123!`
- **CFO:** `cfo@company.com` / `CFO123!`

**Task Owners:**
- **IT Support:** `it.support@company.com` / `ITSupport123!`
- **Accountant:** `accountant@company.com` / `Accountant123!`

**Delegators:**
- **CEO:** `ceo@company.com` / `CEO123!`
- **IT Manager:** `it.manager@company.com` / `ITManager123!`

---

## 🎯 Next Steps

After seeding this data:

1. **Restart the app** to see updated stats
2. **Navigate to:**
   - Admin Dashboard (see all stats)
   - Teams page (view teams structure)
   - Workflows page (see active workflows)
   - Knowledge Base (browse articles)
   - IT Assets (view inventory)
3. **Test workflows:**
   - Complete pending tasks
   - Approve/reject requests
4. **Test delegations:**
   - Login as a delegated user
   - Try using delegated permissions

---

## 🔧 Troubleshooting

**Stats still show 0?**
- Make sure you clicked "Write Changes" in DB Browser
- Close DB Browser completely
- Delete temp files: `%APPDATA%\com.uop.platform\uop.db-shm` and `uop.db-wal`
- Restart the app

**Errors during seeding?**
- Ensure `COMPREHENSIVE_SEED_DATA.sql` was run first
- Check that all users and departments exist
- Verify the database path is correct

---

## 📝 Notes

- All dates are relative to "now" so data stays fresh
- Workflow instances have realistic status and progress
- Delegations include both active and expired for testing
- Assets have various statuses (active, maintenance, retired)
- Knowledge items cover common use cases

**Enjoy your fully seeded UOP platform!** 🎉
