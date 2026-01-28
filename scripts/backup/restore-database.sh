#!/bin/bash

#########################################
# UOP Platform Database Restore Script
# Restore from backup with safety checks
#########################################

# Exit on error
set -e

# Configuration
DB_NAME="${DB_NAME:-uop_platform_prod}"
DB_USER="${DB_USER:-uop_admin}"
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
BACKUP_FILE="$1"
LOG_FILE="/var/log/uop-platform/restore.log"

# Create log directory
mkdir -p $(dirname $LOG_FILE)

# Logging function
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a $LOG_FILE
}

# Error handling
error_exit() {
    log "ERROR: $1"
    exit 1
}

# Validate input
if [ -z "$BACKUP_FILE" ]; then
    echo "Usage: $0 <backup-file.sql.gz>"
    echo "Example: $0 /var/backups/uop-platform/database/uop_db_20260124_020000.sql.gz"
    exit 1
fi

if [ ! -f "$BACKUP_FILE" ]; then
    error_exit "Backup file not found: $BACKUP_FILE"
fi

# Start restoration
log "========================================="
log "Database Restoration"
log "Backup file: $BACKUP_FILE"
log "Target database: $DB_NAME"
log "========================================="

# Confirm restoration
echo ""
echo "⚠️  WARNING: This will OVERWRITE the current database!"
echo "Database: $DB_NAME"
echo "Backup: $BACKUP_FILE"
echo ""
read -p "Type 'YES' to confirm restoration: " confirm

if [ "$confirm" != "YES" ]; then
    log "Restoration cancelled by user"
    exit 0
fi

# Verify backup file integrity
log "Verifying backup file integrity..."
if ! gunzip -t $BACKUP_FILE; then
    error_exit "Backup file is corrupted!"
fi
log "Backup file integrity verified"

# Create safety backup of current database
SAFETY_BACKUP="/tmp/pre_restore_backup_$(date +%Y%m%d_%H%M%S).sql.gz"
log "Creating safety backup of current database..."
if PGPASSWORD=$DB_PASSWORD pg_dump -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -F c | gzip > $SAFETY_BACKUP; then
    log "Safety backup created: $SAFETY_BACKUP"
else
    log "WARNING: Failed to create safety backup. Continue anyway? (yes/no)"
    read continue
    if [ "$continue" != "yes" ]; then
        error_exit "Restoration cancelled"
    fi
fi

# Stop application (optional - uncomment if needed)
# log "Stopping application..."
# sudo systemctl stop uop-platform || log "WARNING: Failed to stop application"

# Drop existing database
log "Dropping current database..."
PGPASSWORD=$DB_PASSWORD dropdb -h $DB_HOST -p $DB_PORT -U $DB_USER --if-exists $DB_NAME || \
    error_exit "Failed to drop database"

# Create new database
log "Creating new database..."
PGPASSWORD=$DB_PASSWORD createdb -h $DB_HOST -p $DB_PORT -U $DB_USER $DB_NAME || \
    error_exit "Failed to create database"

# Restore from backup
log "Restoring from backup..."
if gunzip -c $BACKUP_FILE | PGPASSWORD=$DB_PASSWORD pg_restore -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME; then
    log "Restoration successful!"
else
    error_exit "Restoration failed! Use safety backup to recover: $SAFETY_BACKUP"
fi

# Verify restoration
log "Verifying restoration..."
TABLE_COUNT=$(PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public';")
log "Tables found: $TABLE_COUNT"

if [ "$TABLE_COUNT" -lt 10 ]; then
    log "WARNING: Low table count detected. Database may be incomplete!"
fi

# Restart application (optional - uncomment if needed)
# log "Starting application..."
# sudo systemctl start uop-platform || log "WARNING: Failed to start application"

# Cleanup safety backup after successful restoration
read -p "Delete safety backup? (yes/no): " delete_safety
if [ "$delete_safety" = "yes" ]; then
    rm -f $SAFETY_BACKUP
    log "Safety backup deleted"
else
    log "Safety backup retained: $SAFETY_BACKUP"
fi

log "========================================="
log "Restoration completed successfully"
log "========================================="

# Send notification
if [ -n "$NOTIFICATION_EMAIL" ]; then
    echo "Database restored successfully from backup: $BACKUP_FILE on $(date)" | \
    mail -s "UOP Platform Database Restored" $NOTIFICATION_EMAIL
fi

exit 0
