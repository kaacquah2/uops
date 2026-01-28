@echo off
echo ============================================================================================================
echo                         COMPLETE UOP PLATFORM SETUP
echo ============================================================================================================
echo.
echo This will seed ALL data in the correct order:
echo   1. Leave System Migration
echo   2. Users, Departments, Roles, Permissions
echo   3. Teams, Workflows, Knowledge, Assets, Delegations
echo.
echo ============================================================================================================
pause

set "DB_PATH=%APPDATA%\com.uop.platform\uop.db"

if not exist "%DB_PATH%" (
    echo ERROR: Database not found at: %DB_PATH%
    echo.
    echo Please run the application at least once first: npm run tauri dev
    echo Then close it and run this script.
    pause
    exit /b 1
)

echo.
echo [STEP 1/3] Opening DB Browser for LEAVE SYSTEM MIGRATION...
echo ============================================================================================================
echo.
echo INSTRUCTIONS FOR STEP 1:
echo 1. In DB Browser, go to "Execute SQL" tab
echo 2. Click "Open SQL file"
echo 3. Select: SAFE_LEAVE_MIGRATION.sql
echo 4. Click "Execute" (Play button)
echo 5. Click "Write Changes" (Ctrl+S)
echo 6. KEEP DB Browser open for the next steps!
echo.
pause

start "" "C:\Program Files\DB Browser for SQLite\DB Browser for SQLite.exe" "%DB_PATH%"

echo.
echo After completing STEP 1, press any key to continue...
pause > nul

echo.
echo [STEP 2/3] COMPREHENSIVE USER DATA
echo ============================================================================================================
echo.
echo INSTRUCTIONS FOR STEP 2:
echo 1. In the SAME DB Browser window
echo 2. Click "Open SQL file" again
echo 3. Select: COMPREHENSIVE_SEED_DATA.sql
echo 4. Click "Execute" (Play button)
echo 5. Click "Write Changes" (Ctrl+S)
echo 6. KEEP DB Browser open!
echo.
pause

echo.
echo After completing STEP 2, press any key to continue...
pause > nul

echo.
echo [STEP 3/3] ADDITIONAL DATA (Teams, Workflows, Knowledge, Assets)
echo ============================================================================================================
echo.
echo INSTRUCTIONS FOR STEP 3:
echo 1. In the SAME DB Browser window
echo 2. Click "Open SQL file" one more time
echo 3. Select: SEED_ADDITIONAL_DATA.sql
echo 4. Click "Execute" (Play button)
echo 5. Click "Write Changes" (Ctrl+S)
echo 6. NOW you can close DB Browser
echo.
pause

echo.
echo After completing STEP 3, press any key to continue...
pause > nul

echo.
echo ============================================================================================================
echo                              SETUP COMPLETE!
echo ============================================================================================================
echo.
echo Your database is now fully seeded with:
echo   - 26 Users (including admin, managers, executives)
echo   - 10 Departments
echo   - 16 Teams
echo   - 23 Roles
echo   - Full permissions system
echo   - 6 Delegations (4 active, 2 expired)
echo   - 5 Workflows with 6 instances
echo   - 10 Knowledge base articles
echo   - 14 IT Assets
echo   - Sample leave requests, expenses, budgets, IT tickets
echo.
echo NEXT STEPS:
echo   1. CLOSE DB Browser completely
echo   2. Restart your application: npm run tauri dev
echo   3. Login with: admin@company.com / Admin123!
echo.
echo Check ADDITIONAL_SEED_README.md for login credentials and testing guide!
echo.
pause
