# Permission Fix Script for UOP Platform
# This script finds your database and applies the permissions seed

Write-Host "🔍 Searching for database..." -ForegroundColor Cyan

# Check possible database locations
$locations = @(
    "$env:APPDATA\com.uop.platform\uop.db",
    "$env:APPDATA\uop-platform\database.db",
    "$PSScriptRoot\src-tauri\uop.db",
    "$PSScriptRoot\src-tauri\database.db",
    "$PSScriptRoot\uop.db",
    "$PSScriptRoot\database.db"
)

$dbPath = $null
foreach ($loc in $locations) {
    if (Test-Path $loc) {
        $dbPath = $loc
        Write-Host "✅ Found database at: $dbPath" -ForegroundColor Green
        break
    }
}

if (-not $dbPath) {
    Write-Host "❌ Database not found!" -ForegroundColor Red
    Write-Host "Please make sure your application has been run at least once." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Checked locations:" -ForegroundColor Yellow
    foreach ($loc in $locations) {
        Write-Host "  - $loc" -ForegroundColor Gray
    }
    exit 1
}

# Check if sqlite3 is available
$sqlite3 = Get-Command sqlite3 -ErrorAction SilentlyContinue

if (-not $sqlite3) {
    Write-Host "❌ sqlite3 command not found!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please install SQLite3:" -ForegroundColor Yellow
    Write-Host "  1. Download from: https://www.sqlite.org/download.html" -ForegroundColor Cyan
    Write-Host "  2. Or use scoop: scoop install sqlite" -ForegroundColor Cyan
    Write-Host "  3. Or use chocolatey: choco install sqlite" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Alternative: Use DB Browser for SQLite" -ForegroundColor Yellow
    Write-Host "  Download from: https://sqlitebrowser.org/" -ForegroundColor Cyan
    exit 1
}

# Check if SQL file exists
$sqlFile = "$PSScriptRoot\PERMISSIONS_SEED.sql"
if (-not (Test-Path $sqlFile)) {
    Write-Host "❌ PERMISSIONS_SEED.sql not found!" -ForegroundColor Red
    Write-Host "Expected at: $sqlFile" -ForegroundColor Yellow
    exit 1
}

Write-Host ""
Write-Host "🚀 Applying permissions..." -ForegroundColor Cyan
Write-Host "Database: $dbPath" -ForegroundColor Gray
Write-Host "SQL File: $sqlFile" -ForegroundColor Gray
Write-Host ""

# Run the SQL script
try {
    $result = Get-Content $sqlFile | & sqlite3 $dbPath 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Permissions applied successfully!" -ForegroundColor Green
        Write-Host ""
        
        # Verify
        Write-Host "🔍 Verifying installation..." -ForegroundColor Cyan
        $permCount = & sqlite3 $dbPath "SELECT COUNT(*) FROM permissions;" 2>&1
        $rolePermCount = & sqlite3 $dbPath "SELECT COUNT(*) FROM role_permissions;" 2>&1
        
        Write-Host "  Permissions created: $permCount" -ForegroundColor Gray
        Write-Host "  Role mappings created: $rolePermCount" -ForegroundColor Gray
        Write-Host ""
        
        Write-Host "🎉 Success! Now restart your application:" -ForegroundColor Green
        Write-Host "  npm run tauri dev" -ForegroundColor Cyan
    } else {
        Write-Host "❌ Error applying permissions!" -ForegroundColor Red
        Write-Host $result -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "❌ Error: $_" -ForegroundColor Red
    exit 1
}
