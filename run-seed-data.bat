@echo off
REM ============================================================================================================
REM UOP Platform - Seed Data Installation Script (Batch version)
REM ============================================================================================================

echo.
echo =====================================================================
echo   UOP PLATFORM - SEED DATA INSTALLER
echo =====================================================================
echo.

REM Find the database file
set "DBPATH=%APPDATA%\com.uop.platform\uop.db"

if not exist "%DBPATH%" (
    echo WARNING: Database not found at: %DBPATH%
    echo.
    echo Please run the application first to create the database
    echo Or use the PowerShell version: .\run-seed-data.ps1
    echo.
    echo Manual Installation:
    echo    1. Open DB Browser for SQLite
    echo    2. Open database: %DBPATH%
    echo    3. Go to 'Execute SQL' tab
    echo    4. Open and run: PERMISSIONS_SEED_FINAL.sql
    echo    5. Click 'Write Changes' (Ctrl+S^)
    echo    6. Open and run: COMPREHENSIVE_SEED_DATA.sql
    echo    7. Click 'Write Changes' (Ctrl+S^)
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
    echo Please use DB Browser for SQLite:
    echo    Download from: https://sqlitebrowser.org/
    echo.
    echo Or run the PowerShell version for more options:
    echo    .\run-seed-data.ps1
    echo.
    pause
    exit /b 1
)

echo =====================================================================
echo   STEP 1: PERMISSIONS SEED
echo =====================================================================
echo.

if not exist "PERMISSIONS_SEED_FINAL.sql" (
    echo ERROR: PERMISSIONS_SEED_FINAL.sql not found
    echo Please run this script from the project root directory
    pause
    exit /b 1
)

echo Running permissions seed...
sqlite3 "%DBPATH%" < PERMISSIONS_SEED_FINAL.sql
if errorlevel 1 (
    echo ERROR: Failed to run permissions seed
    pause
    exit /b 1
)
echo SUCCESS: Permissions seeded
echo.

echo =====================================================================
echo   STEP 2: COMPREHENSIVE DATA SEED
echo =====================================================================
echo.

if not exist "COMPREHENSIVE_SEED_DATA.sql" (
    echo ERROR: COMPREHENSIVE_SEED_DATA.sql not found
    echo Please run this script from the project root directory
    pause
    exit /b 1
)

echo Running comprehensive data seed...
sqlite3 "%DBPATH%" < COMPREHENSIVE_SEED_DATA.sql
if errorlevel 1 (
    echo ERROR: Failed to run data seed
    pause
    exit /b 1
)
echo SUCCESS: Comprehensive data seeded
echo.

echo =====================================================================
echo   SEED DATA INSTALLATION COMPLETE!
echo =====================================================================
echo.

echo Summary:
echo    - 24 users with various roles
echo    - 10 departments
echo    - 24 employee records
echo    - Sample data across all modules
echo.

echo Quick Test Logins:
echo    Admin:           admin@uop.com           / Admin123!
echo    Executive:       executive@uop.com       / Executive123!
echo    HR Manager:      hr.manager@uop.com      / HR123!
echo    Finance Manager: finance.manager@uop.com / Finance123!
echo.

echo For complete credentials list, see: SEED_DATA_README.md
echo.

echo Next Steps:
echo    1. Restart your application
echo    2. Login with any of the credentials above
echo    3. Test approval workflows
echo.

pause
