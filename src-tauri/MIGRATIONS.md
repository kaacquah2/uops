# Database Migration Guide

## Overview

This project uses a custom migration system built on SQLx for SQLite. All migrations are tracked in the `schema_migrations` table to ensure idempotency.

## Migration System Features

1. **Migration Tracking**: The `schema_migrations` table tracks which migrations have been applied
2. **Idempotent ALTERs**: ALTER TABLE ADD COLUMN statements gracefully handle duplicate columns
3. **Automatic Recovery**: If a migration partially fails, it can be safely re-run
4. **Foreign Key Safety**: Foreign keys are temporarily disabled during migrations

## Current Migrations

### Initial Schema
- Location: `src/db/mod.rs` (inline migrations)
- Creates core tables: users, roles, permissions, departments, etc.

### Merged Database Migration (v1)
- Location: `src-tauri/migrations/merged_database.sql`
- Consolidates migrations 006-016
- Includes: HR, Finance, IT, Legal, Operations, Sales, Marketing modules
- Version: `merged_database_v1`

## Adding New Migrations

### Option 1: Add to merged_database.sql (Recommended)

1. Edit `src-tauri/migrations/merged_database.sql`
2. Add your changes at the end of the file
3. Increment the version in `src/db/mod.rs`:
   ```rust
   // Change from 'merged_database_v1' to 'merged_database_v2'
   let migration_exists: Option<(String,)> = sqlx::query_as(
       "SELECT version FROM schema_migrations WHERE version = 'merged_database_v2'"
   )
   ```

### Option 2: Create a New Migration File

1. Create a new SQL file in `src-tauri/migrations/`
2. Add execution logic in `run_corporate_migrations()`:
   ```rust
   // Check if migration applied
   let v2_exists: Option<(String,)> = sqlx::query_as(
       "SELECT version FROM schema_migrations WHERE version = 'my_new_migration_v1'"
   )
   .fetch_optional(pool)
   .await?;
   
   if v2_exists.is_none() {
       let my_migration = include_str!("../../migrations/my_new_migration.sql");
       execute_migration(pool, my_migration, "my_new_migration").await?;
       
       sqlx::query(
           "INSERT INTO schema_migrations (version, applied_at) VALUES ('my_new_migration_v1', datetime('now'))"
       )
       .execute(pool)
       .await?;
   }
   ```

## Best Practices

### 1. Use CREATE TABLE IF NOT EXISTS
Always use `IF NOT EXISTS` when creating tables:
```sql
CREATE TABLE IF NOT EXISTS my_table (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL
);
```

### 2. Use INSERT OR IGNORE for Seed Data
Always use `OR IGNORE` when inserting default data:
```sql
INSERT OR IGNORE INTO roles (id, name, created_at)
VALUES ('admin', 'Administrator', datetime('now'));
```

### 3. Handle ALTER TABLE Safely
The migration system automatically handles duplicate columns in ALTER TABLE statements, but you can also add explicit checks:

```sql
-- This is safe - duplicate column errors are caught automatically
ALTER TABLE users ADD COLUMN phone TEXT;
```

### 4. Create Indexes with IF NOT EXISTS
```sql
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
```

### 5. Test Migrations Locally First
1. Delete your local database: `Remove-Item $env:APPDATA\com.uop.platform\uop.db`
2. Run the app: `npm run tauri dev`
3. Verify all tables and columns are created correctly

## Troubleshooting

### "duplicate column name" Error
- **Cause**: Trying to add a column that already exists
- **Solution**: The system now handles this automatically. If you still see this error, delete the database and restart.

### "Foreign key constraint failed"
- **Cause**: Inserting data that references non-existent records
- **Solution**: Ensure foreign key references are created in the correct order

### "Migration failed at statement X"
- **Cause**: SQL syntax error or constraint violation
- **Solution**: Check the error message for the specific statement. Fix the SQL and re-run.

## Database Location

Development database is located at:
- **Windows**: `C:\Users\{USERNAME}\AppData\Roaming\com.uop.platform\uop.db`
- **macOS**: `~/Library/Application Support/com.uop.platform/uop.db`
- **Linux**: `~/.local/share/com.uop.platform/uop.db`

## Resetting the Database

To completely reset your database during development:

```powershell
# Windows PowerShell
Remove-Item -Path "$env:APPDATA\com.uop.platform\uop.db" -ErrorAction SilentlyContinue
npm run tauri dev
```

```bash
# macOS/Linux
rm -f ~/Library/Application\ Support/com.uop.platform/uop.db
npm run tauri dev
```

## Production Considerations

1. **Backup First**: Always backup the database before running migrations in production
2. **Test Rollback**: Have a rollback plan for each migration
3. **Version Control**: Track all migration files in git
4. **Downtime**: Some migrations may require brief downtime
5. **Data Validation**: Verify data integrity after migrations

## Viewing Applied Migrations

Query the migrations table to see what's been applied:

```sql
SELECT * FROM schema_migrations ORDER BY applied_at DESC;
```

You can run this in any SQLite client or add a Tauri command to expose it.
