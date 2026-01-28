#!/bin/bash

# Linux Enterprise Deployment Script for UOP Platform

set -e

INSTALL_PATH="/opt/uop-platform"
LICENSE_KEY=""
SILENT=false

# Parse arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --install-path)
            INSTALL_PATH="$2"
            shift 2
            ;;
        --license-key)
            LICENSE_KEY="$2"
            shift 2
            ;;
        --silent)
            SILENT=true
            shift
            ;;
        *)
            echo "Unknown option: $1"
            exit 1
            ;;
    esac
done

echo "UOP Platform Enterprise Installer"
echo "================================="

# Check for root privileges
if [ "$EUID" -ne 0 ]; then
    echo "Error: This script must be run as root"
    exit 1
fi

# Create installation directory
echo "Creating installation directory..."
mkdir -p "$INSTALL_PATH"

# Install application
echo "Installing application files..."
if [ -f "./uop-platform.AppImage" ]; then
    cp "./uop-platform.AppImage" "$INSTALL_PATH/uop-platform"
    chmod +x "$INSTALL_PATH/uop-platform"
else
    echo "Error: uop-platform.AppImage not found"
    exit 1
fi

# Create desktop entry
echo "Creating desktop entry..."
cat > /usr/share/applications/uop-platform.desktop <<EOF
[Desktop Entry]
Name=UOP Platform
Comment=Unified Operations Platform
Exec=$INSTALL_PATH/uop-platform
Icon=uop-platform
Terminal=false
Type=Application
Categories=Office;Business;
EOF

# Create symbolic link
ln -sf "$INSTALL_PATH/uop-platform" /usr/local/bin/uop-platform

# Configure license key
if [ -n "$LICENSE_KEY" ]; then
    echo "Configuring license key..."
    mkdir -p /etc/uop-platform
    echo "$LICENSE_KEY" > /etc/uop-platform/license.key
    chmod 600 /etc/uop-platform/license.key
fi

# Create systemd service for auto-updates (optional)
echo "Configuring auto-update service..."
cat > /etc/systemd/system/uop-platform-updater.service <<EOF
[Unit]
Description=UOP Platform Auto Update Service
After=network.target

[Service]
Type=oneshot
ExecStart=$INSTALL_PATH/uop-platform --check-updates

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable uop-platform-updater.service

echo ""
echo "Installation completed successfully!"
echo "UOP Platform has been installed to: $INSTALL_PATH"

if [ "$SILENT" = false ]; then
    read -p "Would you like to launch UOP Platform now? (y/n) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        nohup "$INSTALL_PATH/uop-platform" > /dev/null 2>&1 &
    fi
fi
