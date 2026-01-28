@echo off
REM ============================================================================================================
REM Apply Enterprise Leave System Migration (Batch version)
REM ============================================================================================================

echo.
echo =====================================================================
echo   APPLY ENTERPRISE LEAVE SYSTEM MIGRATION
echo =====================================================================
echo.

REM Find the database file
set "DBPATH=%APPDATA%\com.uop.platform\uop.db"

if not exist "%DBPATH%" (
    echo WARNING: Database not found at: %DBPATH%
    echo.
    echo Please run the application first to create the database
    echo Or use the PowerShell version: .\apply-leave-migration.ps1
    echo.
    pause
    exit /b 1
)

echo Database: %DBPATH%
echo.

REM Check for sqlite3
where sqlite3 >nul 2>nul
if errorlevel 1 (
    echo ERROR: SQLite3 not found in PATH
    echo.
    echo Manual Steps:
    echo    1. Open DB Browser for SQLite
    echo    2. Open database: %DBPATH%
    echo    3. Go to 'Execute SQL' tab
    echo    4. Open: src-tauri\migrations\018_enterprise_leave_system.sql
    echo    5. Click Execute and Save
    echo.
    pause
    exit /b 1
)

echo =====================================================================
echo   APPLYING MIGRATION
echo =====================================================================
echo.

if not exist "src-tauri\migrations\018_enterprise_leave_system.sql" (
    echo ERROR: Migration file not found
    echo Please run this script from the project root directory
    pause
    exit /b 1
)

echo Applying enterprise leave system migration...
echo This adds: leave_balances table, leave_type_id, activated_at, etc.
echo.

sqlite3 "%DBPATH%" < src-tauri\migrations\018_enterprise_leave_system.sql
if errorlevel 1 (
    echo ERROR: Failed to apply migration
    pause
    exit /b 1
)

echo SUCCESS: Migration applied!
echo.

echo =====================================================================
echo   MIGRATION COMPLETE!
echo =====================================================================
echo.

echo What was added:
echo    - 8 new tables (leave_types, leave_balances, etc.)
echo    - 13 new columns to leave_requests
echo    - 10 default leave types
echo    - Initial leave balances for employees
echo.

echo Next Steps:
echo    1. Restart your application
echo    2. Background job errors should be resolved
echo    3. Leave system is now fully functional
echo.

echo If you haven't run seed data yet:
echo    .\run-seed-data.ps1
echo.

pause
