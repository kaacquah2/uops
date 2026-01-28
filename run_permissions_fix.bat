@echo off
echo ========================================
echo UOP Platform - Permission Fix Script
echo ========================================
echo.

REM Check for database in AppData (correct location)
set DB_PATH=%APPDATA%\com.uop.platform\uop.db
if exist "%DB_PATH%" (
    echo Found database at: %DB_PATH%
    goto :run_script
)

REM Check for database in AppData (old location)
set DB_PATH=%APPDATA%\uop-platform\database.db
if exist "%DB_PATH%" (
    echo Found database at: %DB_PATH%
    goto :run_script
)

REM Check for database in src-tauri
set DB_PATH=%~dp0src-tauri\uop.db
if exist "%DB_PATH%" (
    echo Found database at: %DB_PATH%
    goto :run_script
)

REM Check for database in src-tauri (old name)
set DB_PATH=%~dp0src-tauri\database.db
if exist "%DB_PATH%" (
    echo Found database at: %DB_PATH%
    goto :run_script
)

REM Check for database in root
set DB_PATH=%~dp0uop.db
if exist "%DB_PATH%" (
    echo Found database at: %DB_PATH%
    goto :run_script
)

REM Check for database in root (old name)
set DB_PATH=%~dp0database.db
if exist "%DB_PATH%" (
    echo Found database at: %DB_PATH%
    goto :run_script
)

echo ERROR: Database not found!
echo.
echo Please make sure your application has been run at least once.
echo.
echo Checked locations:
echo   - %APPDATA%\com.uop.platform\uop.db
echo   - %APPDATA%\uop-platform\database.db
echo   - %~dp0src-tauri\uop.db
echo   - %~dp0src-tauri\database.db
echo   - %~dp0uop.db
echo   - %~dp0database.db
echo.
pause
exit /b 1

:run_script
echo.
echo Applying permissions...
echo.

REM Check if sqlite3 is available
where sqlite3 >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: sqlite3 command not found!
    echo.
    echo Please install SQLite3:
    echo   1. Download from: https://www.sqlite.org/download.html
    echo   2. Or use scoop: scoop install sqlite
    echo   3. Or use chocolatey: choco install sqlite
    echo.
    echo Alternative: Use DB Browser for SQLite
    echo   Download from: https://sqlitebrowser.org/
    echo.
    pause
    exit /b 1
)

REM Run the SQL script
sqlite3 "%DB_PATH%" < "%~dp0PERMISSIONS_SEED.sql"

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo SUCCESS! Permissions applied!
    echo ========================================
    echo.
    echo Now restart your application:
    echo   npm run tauri dev
    echo.
) else (
    echo.
    echo ERROR: Failed to apply permissions!
    echo.
)

pause
