# UOP Platform - Database Reset Script
# This script deletes the existing database to force a fresh initialization

Write-Host "================================================" -ForegroundColor Cyan
Write-Host "UOP Platform - Database Reset Script" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""

$dbPath = "$env:APPDATA\com.uop.platform\uop.db"
$dbDir = "$env:APPDATA\com.uop.platform"

Write-Host "Database location: $dbPath" -ForegroundColor Yellow
Write-Host ""

# Check if database exists
if (Test-Path $dbPath) {
    Write-Host "✓ Database file found" -ForegroundColor Green
    
    # Confirm before deletion
    $confirmation = Read-Host "Are you sure you want to delete the database? This cannot be undone. (yes/no)"
    
    if ($confirmation -eq "yes") {
        try {
            Remove-Item $dbPath -ErrorAction Stop
            Write-Host "✓ Database deleted successfully!" -ForegroundColor Green
            Write-Host ""
            Write-Host "Next steps:" -ForegroundColor Cyan
            Write-Host "1. Restart the application with: npm run tauri dev" -ForegroundColor White
            Write-Host "2. The database will be recreated automatically with all tables and seed data" -ForegroundColor White
            Write-Host "3. Complete the First-Time Setup when prompted" -ForegroundColor White
        }
        catch {
            Write-Host "✗ Error deleting database: $_" -ForegroundColor Red
            Write-Host ""
            Write-Host "The application might be running. Please:" -ForegroundColor Yellow
            Write-Host "1. Close the application" -ForegroundColor White
            Write-Host "2. Run this script again" -ForegroundColor White
        }
    }
    else {
        Write-Host "Database deletion cancelled." -ForegroundColor Yellow
    }
}
else {
    Write-Host "ℹ Database file not found - it will be created when you start the application" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "To start the application, run:" -ForegroundColor White
    Write-Host "npm run tauri dev" -ForegroundColor Green
}

Write-Host ""
Write-Host "================================================" -ForegroundColor Cyan
Write-Host "For more information, see FIXES_APPLIED.md" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""

# Pause to keep window open
Read-Host "Press Enter to exit"
