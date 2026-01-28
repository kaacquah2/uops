# 🚀 UOP Platform - QUICK START

## ⚡ Install Seed Data (Choose One)

### Option 1: Automated (Easiest) ⭐

```powershell
.\run-seed-data.ps1
```

### Option 2: Manual

1. Open [DB Browser for SQLite](https://sqlitebrowser.org/)
2. Open database: `%APPDATA%\com.uop.platform\uop.db`
3. Execute SQL Tab → Open `PERMISSIONS_SEED_FINAL.sql` → Run → Save (Ctrl+S)
4. Execute SQL Tab → Open `COMPREHENSIVE_SEED_DATA.sql` → Run → Save (Ctrl+S)

---

## 🔐 Login & Test

### Step 1: Restart Application

Stop and restart your UOP Platform application.

### Step 2: Login as Admin

```
Email:    admin@uop.com
Password: Admin123!
```

### Step 3: Verify Critical Roles

No more errors! These roles are now assigned:

✅ **Finance Manager:** finance.manager@uop.com / Finance123!  
✅ **Executive:** executive@uop.com / Executive123!  
✅ **HR Manager:** hr.manager@uop.com / HR123!  
✅ **Operations Manager:** ops.manager@uop.com / Manager123!

---

## 🎯 Quick Test Workflow

### Test Leave Approval (4-Level Chain)

```
1. Login: john.doe@uop.com / User123!
   → View pending leave request

2. Login: eng.manager@uop.com / Manager123!
   → Approve leave (moves to HR)

3. Login: hr.manager@uop.com / HR123!
   → Approve leave (moves to Finance)

4. Login: finance.manager@uop.com / Finance123!
   → Final approval ✓
```

---

## 📊 What You Got

- ✅ **24 Users** - All roles covered
- ✅ **10 Departments** - Fully populated
- ✅ **Working Approvals** - Multi-level workflows
- ✅ **Sample Data** - Ready to test

---

## 📖 More Info

- **All Credentials:** `LOGIN_CREDENTIALS.txt`
- **Full Guide:** `SEED_DATA_INSTALLATION_GUIDE.md`
- **Documentation:** `SEED_DATA_README.md`

---

## ✨ You're Ready!

Login and explore your fully populated UOP Platform! 🎊

**Most Common Logins:**

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@uop.com | Admin123! |
| HR Manager | hr.manager@uop.com | HR123! |
| Finance Manager | finance.manager@uop.com | Finance123! |
| Regular User | john.doe@uop.com | User123! |

---

**Need Help?** Check `SEED_DATA_INSTALLATION_GUIDE.md` for troubleshooting.
