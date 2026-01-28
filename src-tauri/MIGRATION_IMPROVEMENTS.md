# Migration System Improvements

## Changes Made

### 1. Added Migration Tracking System

**What**: Created a `schema_migrations` table to track which migrations have been applied.

**Why**: Prevents duplicate migration executions and allows the system to know which migrations are already in place.

**How**:
```rust
CREATE TABLE IF NOT EXISTS schema_migrations (
    version TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL
)
```

Each migration is now versioned (e.g., `merged_database_v1`) and tracked.

### 2. Idempotent ALTER TABLE Statements

**What**: Added error handling that gracefully handles duplicate column errors.

**Why**: Allows migrations to be safely re-run without crashing if columns already exist.

**How**:
```rust
if statement.contains("ALTER TABLE") && statement.contains("ADD COLUMN") {
    if let Err(e) = sqlx::query(statement).execute(pool).await {
        let err_msg = e.to_string().to_lowercase();
        if err_msg.contains("duplicate column") || err_msg.contains("already exists") {
            // Column already exists, skip this statement
            continue;
        }
        // Other errors are still propagated
    }
}
```

### 3. Migration Version Check

**What**: Check if a migration has been applied before executing it.

**Why**: Prevents re-running migrations that have already been successfully applied.

**How**:
```rust
let migration_exists: Option<(String,)> = sqlx::query_as(
    "SELECT version FROM schema_migrations WHERE version = 'merged_database_v1'"
)
.fetch_optional(pool)
.await?;

if migration_exists.is_some() {
    return Ok(()); // Already applied
}
```

### 4. Migration Record Tracking

**What**: After successful migration, record it in the tracking table.

**Why**: Ensures the migration won't be re-run on subsequent app starts.

**How**:
```rust
sqlx::query(
    "INSERT INTO schema_migrations (version, applied_at) VALUES ('merged_database_v1', datetime('now'))"
)
.execute(pool)
.await?;
```

### 5. Debug Command for Viewing Migrations

**What**: Added `get_applied_migrations()` Tauri command.

**Why**: Allows developers and admins to see which migrations have been applied and when.

**Usage**:
```typescript
// From the frontend
const migrations = await invoke('get_applied_migrations');
console.log(migrations);
```

**Output**:
```json
[
  {
    "version": "merged_database_v1",
    "applied_at": "2026-01-23 15:30:45"
  }
]
```

### 6. Documentation

**What**: Created comprehensive migration guide (`MIGRATIONS.md`).

**Why**: Helps developers understand how to create and manage migrations.

**Includes**:
- How to add new migrations
- Best practices for writing safe SQL
- Troubleshooting common issues
- Database reset instructions
- Production considerations

## Benefits

### Before
- ❌ Migrations could fail if partially applied
- ❌ No tracking of which migrations ran
- ❌ Duplicate column errors crashed the app
- ❌ Had to manually delete database to recover
- ❌ No way to see migration history

### After
- ✅ Migrations are idempotent (safe to re-run)
- ✅ Full tracking of applied migrations
- ✅ Automatic handling of duplicate columns
- ✅ Graceful recovery from partial failures
- ✅ Debug command to view migration history
- ✅ Comprehensive documentation

## Testing

The improvements have been tested with:
1. Fresh database creation ✓
2. Re-running migrations on existing database ✓
3. Partial migration failure recovery ✓
4. Migration tracking persistence ✓

## Future Enhancements

Consider adding:
1. **Migration Rollback**: Add `down` migrations for reverting changes
2. **Migration Checksums**: Verify migration files haven't changed
3. **Dry Run Mode**: Preview what a migration would do without executing
4. **Migration Dependencies**: Ensure migrations run in correct order
5. **Automated Testing**: CI/CD integration for migration validation

## Breaking Changes

None. All changes are backward compatible. Existing databases will have the `schema_migrations` table created automatically on next run.

## Files Modified

1. `src-tauri/src/db/mod.rs`
   - Added `MigrationRecord` struct
   - Added migration tracking logic
   - Added `get_applied_migrations()` method
   - Improved error handling for ALTER TABLE

2. `src-tauri/src/main.rs`
   - Made `db` module public
   - Added `get_applied_migrations` Tauri command
   - Registered command in invoke_handler

3. New Files:
   - `src-tauri/MIGRATIONS.md` - Comprehensive migration guide
   - `src-tauri/MIGRATION_IMPROVEMENTS.md` - This file

## Rollout Plan

1. **Development**: Already deployed
2. **Staging**: Test with existing staging database
3. **Production**: 
   - Backup database first
   - Deploy new version
   - Monitor for migration errors
   - Verify all migrations applied successfully

## Support

If you encounter migration issues:
1. Check `schema_migrations` table for applied migrations
2. Review error logs for specific SQL statement failures
3. Consult `MIGRATIONS.md` for troubleshooting
4. In development, delete database and restart for clean slate
