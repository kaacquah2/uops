# ============================================================================================================
# UOP Platform - Seed Data Installation Script
# This script automates the installation of comprehensive seed data
# ============================================================================================================

Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host "  UOP PLATFORM - SEED DATA INSTALLER" -ForegroundColor Cyan
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host ""

# Find the database file
$dbPath = "$env:APPDATA\com.uop.platform\uop.db"

if (-not (Test-Path $dbPath)) {
    Write-Host "⚠️  Database not found at: $dbPath" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Checking alternative locations..." -ForegroundColor Yellow
    
    # Try local appdata
    $altPath = "$env:LOCALAPPDATA\com.uop.platform\uop.db"
    if (Test-Path $altPath) {
        $dbPath = $altPath
        Write-Host "✅ Found database at: $dbPath" -ForegroundColor Green
    } else {
        Write-Host ""
        Write-Host "❌ Database not found. Please:" -ForegroundColor Red
        Write-Host "   1. Run the application first to create the database" -ForegroundColor Red
        Write-Host "   2. Or specify the database path manually" -ForegroundColor Red
        Write-Host ""
        $manualPath = Read-Host "Enter database path (or press Enter to exit)"
        
        if ([string]::IsNullOrWhiteSpace($manualPath)) {
            exit 1
        }
        
        if (Test-Path $manualPath) {
            $dbPath = $manualPath
        } else {
            Write-Host "❌ Path not found: $manualPath" -ForegroundColor Red
            exit 1
        }
    }
}

Write-Host "📁 Database: $dbPath" -ForegroundColor Cyan
Write-Host ""

# Check if sqlite3 is available
$sqlite3Path = "sqlite3"
try {
    $null = Get-Command sqlite3 -ErrorAction Stop
    Write-Host "✅ SQLite3 found" -ForegroundColor Green
} catch {
    Write-Host "⚠️  SQLite3 command not found in PATH" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Please install SQLite3 or use DB Browser for SQLite:" -ForegroundColor Yellow
    Write-Host "   - Download from: https://www.sqlite.org/download.html" -ForegroundColor Cyan
    Write-Host "   - Or use DB Browser: https://sqlitebrowser.org/" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Manual Installation:" -ForegroundColor Yellow
    Write-Host "   1. Open DB Browser for SQLite" -ForegroundColor White
    Write-Host "   2. Open database: $dbPath" -ForegroundColor White
    Write-Host "   3. Go to 'Execute SQL' tab" -ForegroundColor White
    Write-Host "   4. Open and run: PERMISSIONS_SEED_FINAL.sql" -ForegroundColor White
    Write-Host "   5. Click 'Write Changes' (Ctrl+S)" -ForegroundColor White
    Write-Host "   6. Open and run: COMPREHENSIVE_SEED_DATA.sql" -ForegroundColor White
    Write-Host "   7. Click 'Write Changes' (Ctrl+S)" -ForegroundColor White
    Write-Host ""
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host "  STEP 1: PERMISSIONS SEED" -ForegroundColor Cyan
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host ""

$permissionsFile = "PERMISSIONS_SEED_FINAL.sql"
if (-not (Test-Path $permissionsFile)) {
    Write-Host "❌ File not found: $permissionsFile" -ForegroundColor Red
    Write-Host "   Please run this script from the project root directory" -ForegroundColor Red
    exit 1
}

Write-Host "Running permissions seed..." -ForegroundColor Yellow
try {
    Get-Content $permissionsFile -Raw | sqlite3 $dbPath 2>&1 | Out-Null
    Write-Host "✅ Permissions seeded successfully" -ForegroundColor Green
} catch {
    Write-Host "❌ Error running permissions seed: $_" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host "  STEP 2: COMPREHENSIVE DATA SEED" -ForegroundColor Cyan
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host ""

$dataFile = "COMPREHENSIVE_SEED_DATA.sql"
if (-not (Test-Path $dataFile)) {
    Write-Host "❌ File not found: $dataFile" -ForegroundColor Red
    Write-Host "   Please run this script from the project root directory" -ForegroundColor Red
    exit 1
}

Write-Host "Running comprehensive data seed..." -ForegroundColor Yellow
try {
    Get-Content $dataFile -Raw | sqlite3 $dbPath
    Write-Host "✅ Comprehensive data seeded successfully" -ForegroundColor Green
} catch {
    Write-Host "❌ Error running data seed: $_" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Green
Write-Host "  ✅ SEED DATA INSTALLATION COMPLETE!" -ForegroundColor Green
Write-Host "=====================================================================" -ForegroundColor Green
Write-Host ""

Write-Host "📊 Summary:" -ForegroundColor Cyan
Write-Host "   • 24 users with various roles" -ForegroundColor White
Write-Host "   • 10 departments" -ForegroundColor White
Write-Host "   • 24 employee records" -ForegroundColor White
Write-Host "   • Sample data across all modules" -ForegroundColor White
Write-Host ""

Write-Host "🔐 Quick Test Logins:" -ForegroundColor Cyan
Write-Host "   Admin:           admin@uop.com           / Admin123!" -ForegroundColor White
Write-Host "   Executive:       executive@uop.com       / Executive123!" -ForegroundColor White
Write-Host "   HR Manager:      hr.manager@uop.com      / HR123!" -ForegroundColor White
Write-Host "   Finance Manager: finance.manager@uop.com / Finance123!" -ForegroundColor White
Write-Host "   IT Manager:      it.manager@uop.com      / IT123!" -ForegroundColor White
Write-Host ""

Write-Host "📖 For complete credentials list, see: SEED_DATA_README.md" -ForegroundColor Yellow
Write-Host ""

Write-Host "🚀 Next Steps:" -ForegroundColor Cyan
Write-Host "   1. Restart your application" -ForegroundColor White
Write-Host "   2. Login with any of the credentials above" -ForegroundColor White
Write-Host "   3. Verify role assignments and permissions" -ForegroundColor White
Write-Host "   4. Test approval workflows" -ForegroundColor White
Write-Host ""

Write-Host "✨ Happy testing!" -ForegroundColor Green
Write-Host ""
