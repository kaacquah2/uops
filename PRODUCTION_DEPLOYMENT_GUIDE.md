# 🚀 Production Deployment Guide

**Version:** 1.0.0  
**Date:** January 24, 2026  
**System:** UOP Platform (Enterprise)

---

## 📋 Table of Contents

1. [Pre-Deployment Checklist](#pre-deployment-checklist)
2. [Database Configuration](#database-configuration)
3. [Environment Setup](#environment-setup)
4. [Backup and Disaster Recovery](#backup-and-disaster-recovery)
5. [Security Hardening](#security-hardening)
6. [Performance Optimization](#performance-optimization)
7. [Monitoring Setup](#monitoring-setup)
8. [Post-Deployment Verification](#post-deployment-verification)

---

## 1. Pre-Deployment Checklist

### ✅ Code Quality
- [ ] All unit tests passing
- [ ] Integration tests passing
- [ ] No critical linter errors
- [ ] Code review completed
- [ ] Security audit passed
- [ ] Performance benchmarks met

### ✅ Configuration
- [ ] Production environment variables configured
- [ ] Database connection strings secured
- [ ] API keys and secrets in secure vault
- [ ] SSL/TLS certificates obtained
- [ ] Domain DNS configured

### ✅ Infrastructure
- [ ] Production servers provisioned
- [ ] Load balancer configured (if applicable)
- [ ] CDN set up (if applicable)
- [ ] Firewall rules configured
- [ ] Backup systems in place

### ✅ Documentation
- [ ] User manuals updated
- [ ] API documentation current
- [ ] Deployment runbook prepared
- [ ] Rollback procedures documented
- [ ] Support contacts established

---

## 2. Database Configuration

### 🗄️ Production Database Setup

The UOP Platform uses SQLite for development, but should migrate to PostgreSQL or MySQL for production deployments with multiple users.

#### Option A: PostgreSQL (Recommended for Enterprise)

**Installation:**

```bash
# Ubuntu/Debian
sudo apt update
sudo apt install postgresql postgresql-contrib

# Start PostgreSQL
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

**Create Database:**

```sql
-- Connect as postgres user
sudo -u postgres psql

-- Create database
CREATE DATABASE uop_platform_prod;

-- Create dedicated user
CREATE USER uop_admin WITH ENCRYPTED PASSWORD 'CHANGE_THIS_SECURE_PASSWORD';

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE uop_platform_prod TO uop_admin;

-- Exit
\q
```

**Connection String:**

```bash
# Format
postgresql://username:password@host:port/database

# Example
DATABASE_URL=postgresql://uop_admin:SECURE_PASSWORD@localhost:5432/uop_platform_prod
```

#### Option B: MySQL (Alternative)

**Installation:**

```bash
# Ubuntu/Debian
sudo apt update
sudo apt install mysql-server

# Secure installation
sudo mysql_secure_installation
```

**Create Database:**

```sql
-- Connect to MySQL
sudo mysql

-- Create database
CREATE DATABASE uop_platform_prod CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create user
CREATE USER 'uop_admin'@'localhost' IDENTIFIED BY 'CHANGE_THIS_SECURE_PASSWORD';

-- Grant privileges
GRANT ALL PRIVILEGES ON uop_platform_prod.* TO 'uop_admin'@'localhost';
FLUSH PRIVILEGES;

-- Exit
EXIT;
```

**Connection String:**

```bash
# Format
mysql://username:password@host:port/database

# Example
DATABASE_URL=mysql://uop_admin:SECURE_PASSWORD@localhost:3306/uop_platform_prod
```

#### Database Migration

**Run Migrations:**

```bash
# Set production database URL
export DATABASE_URL="postgresql://uop_admin:SECURE_PASSWORD@localhost:5432/uop_platform_prod"

# Run migrations (adapt for your migration tool)
sqlx migrate run

# Or manually apply schema
psql -U uop_admin -d uop_platform_prod -f src-tauri/migrations/merged_database.sql
psql -U uop_admin -d uop_platform_prod -f src-tauri/migrations/018_enterprise_leave_system.sql
```

**Seed Permissions:**

```bash
# Apply permissions
psql -U uop_admin -d uop_platform_prod -f PERMISSIONS_SEED_FINAL.sql
```

**Verify Schema:**

```sql
-- Check tables
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;

-- Check indexes
SELECT indexname, tablename FROM pg_indexes 
WHERE schemaname = 'public' 
ORDER BY tablename, indexname;

-- Verify permissions table
SELECT COUNT(*) FROM permissions;
-- Should return 150+

-- Verify roles table
SELECT * FROM roles ORDER BY name;
```

---

## 3. Environment Setup

### 📝 Environment Variables

Create `.env.production` file:

```bash
# Application
APP_ENV=production
APP_DEBUG=false
APP_URL=https://yourdomain.com

# Database
DATABASE_URL=postgresql://uop_admin:SECURE_PASSWORD@localhost:5432/uop_platform_prod
DATABASE_POOL_SIZE=20
DATABASE_TIMEOUT=30

# Security
JWT_SECRET=GENERATE_STRONG_RANDOM_SECRET_HERE
JWT_EXPIRATION=86400
MFA_ISSUER=UOP_Platform
ENCRYPTION_KEY=GENERATE_STRONG_ENCRYPTION_KEY

# Email (for notifications)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@domain.com
SMTP_PASSWORD=your-app-password
SMTP_FROM=noreply@yourdomain.com

# Banking Integration (if using real bank API)
BANK_API_URL=https://api.bank.com
BANK_API_KEY=your-bank-api-key
BANK_API_SECRET=your-bank-api-secret

# Logging
LOG_LEVEL=info
LOG_FILE=/var/log/uop-platform/app.log

# Backup
BACKUP_DIR=/var/backups/uop-platform
BACKUP_RETENTION_DAYS=90

# Monitoring
SENTRY_DSN=your-sentry-dsn-here
METRICS_ENABLED=true
```

**Generate Secure Secrets:**

```bash
# Generate JWT secret (64 bytes)
openssl rand -base64 64

# Generate encryption key (32 bytes)
openssl rand -hex 32

# Generate API key
openssl rand -hex 32
```

### 🔒 Secure Secret Management

**Using Environment Variables (Simple):**

```bash
# Set in system environment
export JWT_SECRET="your-secret-here"
```

**Using Docker Secrets (Docker Deployment):**

```yaml
# docker-compose.yml
version: '3.8'
services:
  app:
    image: uop-platform:latest
    secrets:
      - jwt_secret
      - database_password
    environment:
      JWT_SECRET_FILE: /run/secrets/jwt_secret
      DATABASE_PASSWORD_FILE: /run/secrets/database_password

secrets:
  jwt_secret:
    file: ./secrets/jwt_secret.txt
  database_password:
    file: ./secrets/database_password.txt
```

**Using HashiCorp Vault (Enterprise):**

```bash
# Store secrets in Vault
vault kv put secret/uop-platform \
  jwt_secret="your-secret" \
  database_url="postgresql://..." \
  smtp_password="your-password"

# Retrieve in application
vault kv get secret/uop-platform
```

---

## 4. Backup and Disaster Recovery

### 💾 Automated Backup Strategy

**Daily Database Backups:**

Create `/usr/local/bin/backup-uop-database.sh`:

```bash
#!/bin/bash

# Configuration
DB_NAME="uop_platform_prod"
DB_USER="uop_admin"
BACKUP_DIR="/var/backups/uop-platform/database"
RETENTION_DAYS=90
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/uop_db_$DATE.sql.gz"

# Create backup directory
mkdir -p $BACKUP_DIR

# Perform backup
echo "[$(date)] Starting database backup..."
pg_dump -U $DB_USER -d $DB_NAME | gzip > $BACKUP_FILE

# Check if backup succeeded
if [ $? -eq 0 ]; then
    echo "[$(date)] Backup successful: $BACKUP_FILE"
    
    # Calculate backup size
    SIZE=$(du -h $BACKUP_FILE | cut -f1)
    echo "[$(date)] Backup size: $SIZE"
    
    # Delete old backups
    find $BACKUP_DIR -name "uop_db_*.sql.gz" -mtime +$RETENTION_DAYS -delete
    echo "[$(date)] Deleted backups older than $RETENTION_DAYS days"
else
    echo "[$(date)] ERROR: Backup failed!"
    exit 1
fi

# Optional: Upload to cloud storage
# aws s3 cp $BACKUP_FILE s3://your-bucket/backups/
# rclone copy $BACKUP_FILE remote:backups/

echo "[$(date)] Backup process completed"
```

**Make Executable:**

```bash
chmod +x /usr/local/bin/backup-uop-database.sh
```

**Schedule with Cron:**

```bash
# Edit crontab
crontab -e

# Add daily backup at 2 AM
0 2 * * * /usr/local/bin/backup-uop-database.sh >> /var/log/uop-platform/backup.log 2>&1

# Add weekly full backup (Sunday 3 AM)
0 3 * * 0 /usr/local/bin/backup-uop-database.sh >> /var/log/uop-platform/backup-weekly.log 2>&1
```

### 🔄 Disaster Recovery Procedures

**Restore from Backup:**

```bash
#!/bin/bash
# restore-database.sh

BACKUP_FILE=$1
DB_NAME="uop_platform_prod"
DB_USER="uop_admin"

if [ -z "$BACKUP_FILE" ]; then
    echo "Usage: ./restore-database.sh <backup-file.sql.gz>"
    exit 1
fi

# Confirm restoration
read -p "This will OVERWRITE the current database. Continue? (yes/no): " confirm
if [ "$confirm" != "yes" ]; then
    echo "Restoration cancelled"
    exit 0
fi

# Create backup of current state before restoration
echo "Creating safety backup of current database..."
pg_dump -U $DB_USER -d $DB_NAME | gzip > "/tmp/pre_restore_backup_$(date +%Y%m%d_%H%M%S).sql.gz"

# Drop and recreate database
echo "Dropping current database..."
dropdb -U $DB_USER $DB_NAME
createdb -U $DB_USER $DB_NAME

# Restore from backup
echo "Restoring from backup..."
gunzip -c $BACKUP_FILE | psql -U $DB_USER -d $DB_NAME

if [ $? -eq 0 ]; then
    echo "Restoration successful!"
else
    echo "ERROR: Restoration failed!"
    exit 1
fi
```

### 📦 Application Files Backup

```bash
#!/bin/bash
# backup-app-files.sh

APP_DIR="/opt/uop-platform"
BACKUP_DIR="/var/backups/uop-platform/files"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/uop_files_$DATE.tar.gz"

mkdir -p $BACKUP_DIR

# Backup application files (excluding logs and temp files)
tar -czf $BACKUP_FILE \
    --exclude='$APP_DIR/logs/*' \
    --exclude='$APP_DIR/tmp/*' \
    --exclude='$APP_DIR/node_modules/*' \
    $APP_DIR

echo "Files backup completed: $BACKUP_FILE"
```

---

## 5. Security Hardening

### 🔐 SSL/TLS Configuration

**Obtain SSL Certificate:**

```bash
# Using Let's Encrypt (free)
sudo apt install certbot python3-certbot-nginx

# Get certificate
sudo certbot certonly --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal (cron)
0 0 1 * * /usr/bin/certbot renew --quiet
```

### 🛡️ Firewall Configuration

```bash
# UFW (Ubuntu)
sudo ufw default deny incoming
sudo ufw default allow outgoing

# Allow SSH
sudo ufw allow 22/tcp

# Allow HTTP/HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Allow PostgreSQL (only from app server if separate)
sudo ufw allow from 10.0.0.10 to any port 5432

# Enable firewall
sudo ufw enable
sudo ufw status
```

### 🔒 Database Security

```sql
-- Disable remote root access
DELETE FROM mysql.user WHERE User='root' AND Host NOT IN ('localhost', '127.0.0.1', '::1');

-- Create read-only user for reporting
CREATE USER 'uop_readonly'@'localhost' IDENTIFIED BY 'secure_password';
GRANT SELECT ON uop_platform_prod.* TO 'uop_readonly'@'localhost';

-- Enable audit logging
-- (PostgreSQL)
ALTER SYSTEM SET log_statement = 'all';
SELECT pg_reload_conf();
```

---

## 6. Performance Optimization

### ⚡ Database Optimization

**PostgreSQL Configuration (`/etc/postgresql/14/main/postgresql.conf`):**

```ini
# Memory Settings
shared_buffers = 256MB
effective_cache_size = 1GB
maintenance_work_mem = 64MB
work_mem = 16MB

# Connection Settings
max_connections = 200

# Query Performance
random_page_cost = 1.1
effective_io_concurrency = 200

# Write-Ahead Log
wal_buffers = 16MB
checkpoint_completion_target = 0.9

# Logging
log_min_duration_statement = 1000  # Log slow queries (>1s)
log_line_prefix = '%t [%p]: [%l-1] user=%u,db=%d,app=%a,client=%h '
```

**Apply Configuration:**

```bash
sudo systemctl restart postgresql
```

### 📊 Index Optimization

```sql
-- Check missing indexes
SELECT schemaname, tablename, attname, n_distinct, correlation
FROM pg_stats
WHERE schemaname = 'public'
ORDER BY abs(correlation) DESC;

-- Analyze query performance
EXPLAIN ANALYZE SELECT * FROM leave_requests WHERE status = 'pending';

-- Reindex if needed
REINDEX DATABASE uop_platform_prod;

-- Update statistics
ANALYZE;
```

---

## 7. Monitoring Setup

### 📈 Application Monitoring

**Install Monitoring Tools:**

```bash
# Prometheus + Grafana
docker-compose -f monitoring/docker-compose.yml up -d

# Or use managed services
# - Datadog
# - New Relic
# - Application Insights (Azure)
```

**Health Check Endpoint:**

Create `/health` endpoint that checks:
- Database connectivity
- Disk space
- Memory usage
- Service status

### 🔔 Alerting Configuration

**Email Alerts:**

```bash
# Configure email alerts for:
# - Database connection failures
# - High memory/CPU usage
# - Failed backups
# - Security violations
# - Application errors
```

**Monitoring Checklist:**
- [ ] CPU usage alerts (>80%)
- [ ] Memory usage alerts (>85%)
- [ ] Disk space alerts (<20% free)
- [ ] Database connection pool alerts
- [ ] API response time alerts (>2s)
- [ ] Error rate alerts (>1%)
- [ ] Failed login attempts alerts
- [ ] Backup failure alerts

---

## 8. Post-Deployment Verification

### ✅ Smoke Tests

```bash
# 1. Check application is running
curl -I https://yourdomain.com

# 2. Test database connection
psql -U uop_admin -d uop_platform_prod -c "SELECT COUNT(*) FROM users;"

# 3. Test authentication
curl -X POST https://yourdomain.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"test123"}'

# 4. Test API endpoints
curl -H "Authorization: Bearer <token>" \
  https://yourdomain.com/api/leave-requests

# 5. Check logs
tail -f /var/log/uop-platform/app.log
```

### 📋 Functionality Verification

- [ ] User login works
- [ ] Dashboard loads correctly
- [ ] Permission checks enforce access
- [ ] Leave request workflow completes
- [ ] Expense approval workflow completes
- [ ] Notifications are sent
- [ ] Reports generate correctly
- [ ] Audit logs are created
- [ ] Backups are running
- [ ] Monitoring shows metrics

---

## 🚨 Troubleshooting

### Common Issues

**Database Connection Errors:**
```bash
# Check PostgreSQL is running
sudo systemctl status postgresql

# Check connection settings
psql -U uop_admin -d uop_platform_prod

# Check firewall
sudo ufw status
```

**High Memory Usage:**
```bash
# Check application memory
ps aux | grep uop-platform

# Restart application
sudo systemctl restart uop-platform
```

**SSL Certificate Issues:**
```bash
# Verify certificate
sudo certbot certificates

# Renew certificate
sudo certbot renew
```

---

## 📞 Support Contacts

- **Technical Lead:** [Email/Phone]
- **Database Admin:** [Email/Phone]
- **Security Team:** [Email/Phone]
- **24/7 On-Call:** [Phone/Pager]

---

## 📚 Additional Resources

- [Application Documentation](./README.md)
- [API Documentation](./API_DOCS.md)
- [User Manual](./USER_MANUAL.md)
- [Enterprise Verification Report](./ENTERPRISE_VERIFICATION_REPORT.md)

---

**Last Updated:** January 24, 2026  
**Next Review:** February 24, 2026
