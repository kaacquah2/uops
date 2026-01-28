-- Check which tables exist vs which the stats API needs
-- Run this to see what's missing

-- List all tables in the database
SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;
