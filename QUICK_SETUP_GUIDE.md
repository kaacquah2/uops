# 🚀 Quick Setup Guide - Seed All Data

## ⚡ Super Quick Method

1. **Double-click:** `COMPLETE_SETUP.bat`
2. Follow the on-screen instructions (3 steps)
3. Close DB Browser when done
4. Restart app: `npm run tauri dev`
5. Login: `admin@company.com` / `Admin123!`

**That's it!** ✨

---

## 📊 What You'll Get

After seeding, your **Admin Dashboard** will show:

| Metric | Count |
|--------|-------|
| Total Users | 26 |
| Departments | 10 |
| Teams | 16 |
| Active Roles | 23 |
| Knowledge Items | 10 |
| IT Assets | 14 |
| Active Workflows | 4 |
| Active Delegations | 4 |

---

## 🔐 Login Credentials

### Admin & Executives
- **Admin:** `admin@company.com` / `Admin123!`
- **CEO:** `ceo@company.com` / `CEO123!`
- **CFO:** `cfo@company.com` / `CFO123!`
- **Executive:** `executive@company.com` / `Executive123!`

### Department Managers
- **HR Manager:** `hr.manager@company.com` / `HRManager123!`
- **Finance Manager:** `finance.manager@company.com` / `FinanceManager123!`
- **IT Manager:** `it.manager@company.com` / `ITManager123!`
- **Legal Counsel:** `legal.counsel@company.com` / `LegalCounsel123!`
- **Operations Manager:** `ops.manager@company.com` / `OpsManager123!`
- **Sales Manager:** `sales.manager@company.com` / `SalesManager123!`
- **Marketing Manager:** `marketing.manager@company.com` / `MarketingManager123!`

### Staff Members
- **Accountant:** `accountant@company.com` / `Accountant123!`
- **IT Support:** `it.support@company.com` / `ITSupport123!`
- **Recruiter:** `recruiter@company.com` / `Recruiter123!`
- **Sales Rep:** `sales.rep@company.com` / `SalesRep123!`

**Full list in `LOGIN_CREDENTIALS.txt`**

---

## 📁 Files Created

### Main Seed Scripts
- `COMPLETE_SETUP.bat` - **Run this one!** (All-in-one setup)
- `SAFE_LEAVE_MIGRATION.sql` - Leave system tables
- `COMPREHENSIVE_SEED_DATA.sql` - Users, departments, roles
- `SEED_ADDITIONAL_DATA.sql` - Teams, workflows, knowledge, assets

### Documentation
- `ADDITIONAL_SEED_README.md` - Detailed guide
- `LOGIN_CREDENTIALS.txt` - All user credentials
- `QUICK_SETUP_GUIDE.md` - This file!

### Verification & Debugging
- `VERIFY_DATABASE.sql` - Check main data
- `VERIFY_STATS_FIXED.sql` - Check stats data
- `CHECK_MISSING_TABLES.sql` - List all tables

---

## 🧪 Testing Guide

### Test Workflows
1. Login as **Accountant** (has pending expense approval)
2. Navigate to "Workflows" or "My Tasks"
3. See pending tasks

Login as **Finance Manager** to approve

### Test Delegations
1. Login as **CFO**
2. See active delegation to Finance Manager
3. Login as **Finance Manager**
4. Try using delegated permissions

### Test Knowledge Base
1. Login as any user
2. Navigate to "Knowledge Base"
3. Browse 10 articles
4. Search by tags (password, vpn, security, etc.)

### Test IT Assets
1. Login as **IT Manager** or **IT Support**
2. Navigate to "IT Assets"
3. View 14 assets (laptops, phones, servers)
4. See who has what assigned

### Test Teams
1. Login as **Admin** or manager
2. Navigate to "Teams" or "Organization"
3. View 16 teams across departments
4. See team members and leads

---

## 🔧 Troubleshooting

### Stats show 0 after seeding?

**Fix:**
1. Close DB Browser completely
2. Stop the app (Ctrl+C)
3. Delete: `%APPDATA%\com.uop.platform\uop.db-shm` and `uop.db-wal`
4. Restart: `npm run tauri dev`

### Forgot to click "Write Changes"?

**Fix:**
1. Open DB Browser again
2. Open: `%APPDATA%\com.uop.platform\uop.db`
3. Click "Write Changes" (💾 or Ctrl+S)
4. Close and restart app

### Database locked error?

**Fix:**
1. Close DB Browser
2. Stop the app
3. Restart the app

---

## 📞 Need Help?

Check these files:
- `ADDITIONAL_SEED_README.md` - Full documentation
- `START_HERE_COMPLETE_SETUP.md` - Detailed instructions
- `LOGIN_CREDENTIALS.txt` - All passwords

---

**Enjoy your fully-loaded UOP Platform!** 🎉
