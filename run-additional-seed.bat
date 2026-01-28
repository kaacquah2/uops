@echo off
echo ============================================================================================================
echo SEED ADDITIONAL DATA
echo Teams, Delegations, Workflows, Knowledge Items, and IT Assets
echo ============================================================================================================
echo.

set "DB_PATH=%APPDATA%\com.uop.platform\uop.db"

if not exist "%DB_PATH%" (
    echo ERROR: Database not found at: %DB_PATH%
    echo.
    echo Please ensure the application has been run at least once.
    pause
    exit /b 1
)

echo Database found: %DB_PATH%
echo.

echo Opening DB Browser for SQLite...
echo.
echo INSTRUCTIONS:
echo 1. In DB Browser, the database should auto-open
echo 2. Go to "Execute SQL" tab
echo 3. Click "Open SQL file" and select: SEED_ADDITIONAL_DATA.sql
echo 4. Click "Execute" (Play button)
echo 5. IMPORTANT: Click "Write Changes" or press Ctrl+S
echo 6. Close DB Browser
echo 7. Restart your application
echo.

start "" "C:\Program Files\DB Browser for SQLite\DB Browser for SQLite.exe" "%DB_PATH%"

if errorlevel 1 (
    echo.
    echo WARNING: Could not launch DB Browser automatically.
    echo.
    echo MANUAL STEPS:
    echo 1. Open DB Browser for SQLite
    echo 2. Open database: %DB_PATH%
    echo 3. Execute SQL tab - Open SEED_ADDITIONAL_DATA.sql
    echo 4. Click Execute
    echo 5. Write Changes (Ctrl+S)
    echo.
)

echo.
echo After seeding, restart your app with: npm run tauri dev
echo.
pause
