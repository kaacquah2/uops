#!/bin/bash

#########################################
# UOP Platform Database Backup Script
# Automated daily backup with retention
#########################################

# Exit on error
set -e

# Configuration
DB_NAME="${DB_NAME:-uop_platform_prod}"
DB_USER="${DB_USER:-uop_admin}"
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/uop-platform/database}"
RETENTION_DAYS="${RETENTION_DAYS:-90}"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/uop_db_$DATE.sql.gz"
LOG_FILE="/var/log/uop-platform/backup.log"

# Cloud storage configuration (optional)
ENABLE_CLOUD_BACKUP="${ENABLE_CLOUD_BACKUP:-false}"
S3_BUCKET="${S3_BUCKET:-}"
AZURE_CONTAINER="${AZURE_CONTAINER:-}"

# Create directories
mkdir -p $BACKUP_DIR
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

# Start backup
log "========================================="
log "Starting database backup"
log "Database: $DB_NAME"
log "Host: $DB_HOST"
log "========================================="

# Check if PostgreSQL is accessible
pg_isready -h $DB_HOST -p $DB_PORT -U $DB_USER > /dev/null 2>&1 || error_exit "PostgreSQL is not accessible"

# Perform backup
log "Creating backup..."
if PGPASSWORD=$DB_PASSWORD pg_dump -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -F c | gzip > $BACKUP_FILE; then
    SIZE=$(du -h $BACKUP_FILE | cut -f1)
    log "Backup successful: $BACKUP_FILE (Size: $SIZE)"
else
    error_exit "Backup failed!"
fi

# Verify backup file
if [ ! -f "$BACKUP_FILE" ]; then
    error_exit "Backup file not found: $BACKUP_FILE"
fi

if [ ! -s "$BACKUP_FILE" ]; then
    error_exit "Backup file is empty: $BACKUP_FILE"
fi

# Test backup integrity
log "Verifying backup integrity..."
if gunzip -t $BACKUP_FILE; then
    log "Backup integrity verified"
else
    error_exit "Backup file is corrupted!"
fi

# Upload to cloud storage
if [ "$ENABLE_CLOUD_BACKUP" = "true" ]; then
    log "Uploading to cloud storage..."
    
    # AWS S3
    if [ -n "$S3_BUCKET" ]; then
        if command -v aws &> /dev/null; then
            aws s3 cp $BACKUP_FILE s3://$S3_BUCKET/backups/database/ && \
            log "Uploaded to S3: s3://$S3_BUCKET/backups/database/"
        else
            log "WARNING: AWS CLI not found, skipping S3 upload"
        fi
    fi
    
    # Azure Blob Storage
    if [ -n "$AZURE_CONTAINER" ]; then
        if command -v az &> /dev/null; then
            az storage blob upload --container-name $AZURE_CONTAINER \
                --file $BACKUP_FILE --name "backups/database/$(basename $BACKUP_FILE)" && \
            log "Uploaded to Azure: $AZURE_CONTAINER"
        else
            log "WARNING: Azure CLI not found, skipping Azure upload"
        fi
    fi
fi

# Delete old backups
log "Cleaning up old backups (retention: $RETENTION_DAYS days)..."
DELETED=$(find $BACKUP_DIR -name "uop_db_*.sql.gz" -mtime +$RETENTION_DAYS -type f -delete -print | wc -l)
log "Deleted $DELETED old backup(s)"

# Backup statistics
TOTAL_BACKUPS=$(find $BACKUP_DIR -name "uop_db_*.sql.gz" -type f | wc -l)
TOTAL_SIZE=$(du -sh $BACKUP_DIR | cut -f1)
log "Total backups: $TOTAL_BACKUPS"
log "Total size: $TOTAL_SIZE"

log "Backup process completed successfully"
log "========================================="

# Send notification (optional)
if [ -n "$NOTIFICATION_EMAIL" ]; then
    echo "Database backup completed successfully on $(date)" | \
    mail -s "UOP Platform Backup Success" $NOTIFICATION_EMAIL
fi

exit 0
