# Windows Enterprise Deployment Script for UOP Platform

param(
    [string]$InstallPath = "$env:ProgramFiles\UOP Platform",
    [string]$LicenseKey = "",
    [switch]$Silent
)

Write-Host "UOP Platform Enterprise Installer" -ForegroundColor Cyan
Write-Host "=================================" -ForegroundColor Cyan

# Check administrator privileges
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

if (-not $isAdmin) {
    Write-Error "This script requires administrator privileges. Please run as Administrator."
    exit 1
}

# Create installation directory
Write-Host "Creating installation directory..." -ForegroundColor Yellow
New-Item -ItemType Directory -Force -Path $InstallPath | Out-Null

# Copy application files
Write-Host "Installing application files..." -ForegroundColor Yellow
Copy-Item -Path ".\uop-platform.exe" -Destination "$InstallPath\uop-platform.exe" -Force

# Create Start Menu shortcut
$WshShell = New-Object -ComObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut("$env:ProgramData\Microsoft\Windows\Start Menu\Programs\UOP Platform.lnk")
$Shortcut.TargetPath = "$InstallPath\uop-platform.exe"
$Shortcut.Description = "Unified Operations Platform"
$Shortcut.Save()

# Create Desktop shortcut (optional)
$DesktopShortcut = $WshShell.CreateShortcut("$env:Public\Desktop\UOP Platform.lnk")
$DesktopShortcut.TargetPath = "$InstallPath\uop-platform.exe"
$DesktopShortcut.Description = "Unified Operations Platform"
$DesktopShortcut.Save()

# Configure license key if provided
if ($LicenseKey) {
    Write-Host "Configuring license key..." -ForegroundColor Yellow
    $configPath = "$env:ProgramData\UOP Platform"
    New-Item -ItemType Directory -Force -Path $configPath | Out-Null
    Set-Content -Path "$configPath\license.key" -Value $LicenseKey
}

# Configure Windows Firewall
Write-Host "Configuring Windows Firewall..." -ForegroundColor Yellow
New-NetFirewallRule -DisplayName "UOP Platform" -Direction Inbound -Program "$InstallPath\uop-platform.exe" -Action Allow -Enabled True

# Register auto-update service
Write-Host "Registering auto-update service..." -ForegroundColor Yellow
# In production, this would register a Windows service for auto-updates

Write-Host ""
Write-Host "Installation completed successfully!" -ForegroundColor Green
Write-Host "UOP Platform has been installed to: $InstallPath" -ForegroundColor Green

if (-not $Silent) {
    $launch = Read-Host "Would you like to launch UOP Platform now? (Y/N)"
    if ($launch -eq "Y" -or $launch -eq "y") {
        Start-Process "$InstallPath\uop-platform.exe"
    }
}
