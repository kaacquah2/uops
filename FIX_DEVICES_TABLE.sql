-- ============================================================================================================
-- QUICK FIX: Devices Table Unique Constraint
-- Run this in DB Browser to fix the devices table schema
-- ============================================================================================================

-- Step 1: Create a temporary table with the correct schema
CREATE TABLE IF NOT EXISTS devices_new (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    fingerprint TEXT NOT NULL,
    trust_level INTEGER NOT NULL DEFAULT 0,
    last_seen TEXT NOT NULL,
    created_at TEXT NOT NULL,
    UNIQUE(user_id, fingerprint),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Step 2: Copy existing data (if any)
INSERT OR IGNORE INTO devices_new (id, user_id, fingerprint, trust_level, last_seen, created_at)
SELECT id, user_id, fingerprint, trust_level, last_seen, created_at
FROM devices;

-- Step 3: Drop the old table
DROP TABLE IF EXISTS devices;

-- Step 4: Rename the new table
ALTER TABLE devices_new RENAME TO devices;

-- Verification
SELECT 'Devices table fixed! The UNIQUE constraint is now on (user_id, fingerprint) instead of just fingerprint.' as status;
