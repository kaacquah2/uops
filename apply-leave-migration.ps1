# ============================================================================================================
# Apply Enterprise Leave System Migration
# This fixes the missing columns: leave_type_id, activated_at, current_approval_stage
# And creates the missing leave_balances table
# ============================================================================================================

Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host "  APPLY ENTERPRISE LEAVE SYSTEM MIGRATION" -ForegroundColor Cyan
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host ""

# Find the database file
$dbPath = "$env:APPDATA\com.uop.platform\uop.db"

if (-not (Test-Path $dbPath)) {
    Write-Host "⚠️  Database not found at: $dbPath" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Checking alternative locations..." -ForegroundColor Yellow
    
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
try {
    $null = Get-Command sqlite3 -ErrorAction Stop
    Write-Host "✅ SQLite3 found" -ForegroundColor Green
} catch {
    Write-Host "⚠️  SQLite3 command not found in PATH" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Using DB Browser for SQLite instead:" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Manual Steps:" -ForegroundColor Yellow
    Write-Host "   1. Open DB Browser for SQLite" -ForegroundColor White
    Write-Host "   2. Open database: $dbPath" -ForegroundColor White
    Write-Host "   3. Go to 'Execute SQL' tab" -ForegroundColor White
    Write-Host "   4. Open file: src-tauri\migrations\018_enterprise_leave_system.sql" -ForegroundColor White
    Write-Host "   5. Click 'Execute' (▶️ button)" -ForegroundColor White
    Write-Host "   6. Click 'Write Changes' (Ctrl+S)" -ForegroundColor White
    Write-Host ""
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host "  APPLYING MIGRATION" -ForegroundColor Cyan
Write-Host "=====================================================================" -ForegroundColor Cyan
Write-Host ""

$migrationFile = "src-tauri\migrations\018_enterprise_leave_system.sql"
if (-not (Test-Path $migrationFile)) {
    Write-Host "❌ Migration file not found: $migrationFile" -ForegroundColor Red
    Write-Host "   Please run this script from the project root directory" -ForegroundColor Red
    exit 1
}

Write-Host "Applying enterprise leave system migration..." -ForegroundColor Yellow
Write-Host "This will add:" -ForegroundColor White
Write-Host "  • leave_balances table" -ForegroundColor White
Write-Host "  • leave_type_id column" -ForegroundColor White
Write-Host "  • activated_at column" -ForegroundColor White
Write-Host "  • current_approval_stage column" -ForegroundColor White
Write-Host "  • 8 new tables for leave management" -ForegroundColor White
Write-Host "  • 10 default leave types" -ForegroundColor White
Write-Host ""

try {
    Get-Content $migrationFile -Raw | sqlite3 $dbPath
    Write-Host "✅ Migration applied successfully!" -ForegroundColor Green
} catch {
    Write-Host "❌ Error applying migration: $_" -ForegroundColor Red
    Write-Host ""
    Write-Host "Try manual application using DB Browser for SQLite" -ForegroundColor Yellow
    exit 1
}

Write-Host ""
Write-Host "=====================================================================" -ForegroundColor Green
Write-Host "  ✅ MIGRATION COMPLETE!" -ForegroundColor Green
Write-Host "=====================================================================" -ForegroundColor Green
Write-Host ""

Write-Host "📊 What was added:" -ForegroundColor Cyan
Write-Host "   • 8 new tables (leave_types, leave_balances, etc.)" -ForegroundColor White
Write-Host "   • 13 new columns to leave_requests table" -ForegroundColor White
Write-Host "   • 10 default leave types (Annual, Sick, Emergency, etc.)" -ForegroundColor White
Write-Host "   • Initial leave balances for all employees" -ForegroundColor White
Write-Host "   • Performance indexes" -ForegroundColor White
Write-Host ""

Write-Host "🚀 Next Steps:" -ForegroundColor Cyan
Write-Host "   1. Restart your application" -ForegroundColor White
Write-Host "   2. The background job errors should be resolved" -ForegroundColor White
Write-Host "   3. Leave management system is now fully functional" -ForegroundColor White
Write-Host ""

Write-Host "📝 Note:" -ForegroundColor Yellow
Write-Host "   If you haven't run the seed data yet, run:" -ForegroundColor Yellow
Write-Host "   .\run-seed-data.ps1" -ForegroundColor White
Write-Host ""

Write-Host "✨ Done!" -ForegroundColor Green
Write-Host ""
