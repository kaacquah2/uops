#!/usr/bin/env node

/**
 * Database Diagnostics CLI Tool
 * Run this to check your database for inconsistencies
 * 
 * Usage: node scripts/check-database.js
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const os = require('os');

// Color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m',
};

function colorize(text, color) {
  return `${color}${text}${colors.reset}`;
}

// Get database path
function getDbPath() {
  const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  return path.join(appData, 'com.uop.platform', 'uop.db');
}

async function runDiagnostics() {
  const dbPath = getDbPath();
  
  console.log(colorize('\n🔍 UOP PLATFORM - DATABASE DIAGNOSTICS\n', colors.bold + colors.cyan));
  console.log(`Database Location: ${colorize(dbPath, colors.blue)}\n`);

  const fs = require('fs');
  if (!fs.existsSync(dbPath)) {
    console.log(colorize('❌ Database file not found!', colors.red));
    console.log(colorize('\nThis could mean:', colors.yellow));
    console.log('  - The application hasn\'t been run yet');
    console.log('  - The database was already deleted');
    console.log('  - Wrong user or path\n');
    process.exit(1);
  }

  const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READONLY, (err) => {
    if (err) {
      console.error(colorize(`❌ Failed to open database: ${err.message}`, colors.red));
      process.exit(1);
    }
  });

  const diagnostics = {
    tablesCount: 0,
    usersCount: 0,
    rolesCount: 0,
    rolesList: [],
    userRolesCount: 0,
    hasAdminRole: false,
    foreignKeysEnabled: false,
    issues: [],
  };

  try {
    // Check foreign keys
    const fkEnabled = await query(db, 'PRAGMA foreign_keys');
    diagnostics.foreignKeysEnabled = fkEnabled[0]['foreign_keys'] === 1;
    if (!diagnostics.foreignKeysEnabled) {
      diagnostics.issues.push('⚠️  Foreign keys are DISABLED');
    }

    // Count tables
    const tables = await query(db, "SELECT COUNT(*) as count FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'");
    diagnostics.tablesCount = tables[0].count;
    if (diagnostics.tablesCount < 10) {
      diagnostics.issues.push(`⚠️  Only ${diagnostics.tablesCount} tables found - database may be incomplete`);
    }

    // Check users
    try {
      const users = await query(db, 'SELECT COUNT(*) as count FROM users');
      diagnostics.usersCount = users[0].count;
    } catch (e) {
      diagnostics.issues.push(`❌ Users table error: ${e.message}`);
    }

    // Check roles
    try {
      const roles = await query(db, 'SELECT COUNT(*) as count FROM roles');
      diagnostics.rolesCount = roles[0].count;
      
      const rolesList = await query(db, 'SELECT id FROM roles');
      diagnostics.rolesList = rolesList.map(r => r.id);
      
      diagnostics.hasAdminRole = diagnostics.rolesList.includes('admin');
      if (!diagnostics.hasAdminRole) {
        diagnostics.issues.push('❌ CRITICAL: \'admin\' role is MISSING from roles table');
      }

      // Check for expected roles
      const expectedRoles = ['admin', 'executive', 'manager', 'supervisor', 'analyst', 'contributor', 'auditor'];
      expectedRoles.forEach(expectedRole => {
        if (!diagnostics.rolesList.includes(expectedRole)) {
          diagnostics.issues.push(`⚠️  Default role '${expectedRole}' is missing`);
        }
      });
    } catch (e) {
      diagnostics.issues.push(`❌ Roles table error: ${e.message}`);
    }

    // Check user_roles
    try {
      const userRoles = await query(db, 'SELECT COUNT(*) as count FROM user_roles');
      diagnostics.userRolesCount = userRoles[0].count;

      // Check for orphaned user_roles
      const orphanedUsers = await query(db, `
        SELECT ur.user_id, ur.role_id
        FROM user_roles ur
        LEFT JOIN users u ON ur.user_id = u.id
        WHERE u.id IS NULL
      `);
      orphanedUsers.forEach(o => {
        diagnostics.issues.push(`❌ Orphaned user_role: user_id='${o.user_id}' does not exist`);
      });

      const orphanedRoles = await query(db, `
        SELECT ur.user_id, ur.role_id
        FROM user_roles ur
        LEFT JOIN roles r ON ur.role_id = r.id
        WHERE r.id IS NULL
      `);
      orphanedRoles.forEach(o => {
        diagnostics.issues.push(`❌ CRITICAL: user_role references missing role '${o.role_id}'`);
      });

      // Check admin count
      const adminCount = await query(db, "SELECT COUNT(*) as count FROM user_roles WHERE role_id = 'admin'");
      if (adminCount[0].count === 0) {
        diagnostics.issues.push('⚠️  No admin users found in the system');
      }
    } catch (e) {
      diagnostics.issues.push(`❌ User_roles table error: ${e.message}`);
    }

    // Print report
    printReport(diagnostics);

  } catch (error) {
    console.error(colorize(`\n❌ Error during diagnostics: ${error.message}`, colors.red));
  } finally {
    db.close();
  }
}

function query(db, sql) {
  return new Promise((resolve, reject) => {
    db.all(sql, [], (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

function printReport(diagnostics) {
  console.log(colorize('📊 DATABASE STATISTICS:', colors.bold + colors.cyan));
  console.log(`  Tables:         ${diagnostics.tablesCount}`);
  console.log(`  Users:          ${diagnostics.usersCount}`);
  console.log(`  Roles:          ${diagnostics.rolesCount}`);
  console.log(`  User-Roles:     ${diagnostics.userRolesCount}`);
  console.log(`  Foreign Keys:   ${diagnostics.foreignKeysEnabled ? colorize('✅ ENABLED', colors.green) : colorize('❌ DISABLED', colors.red)}`);
  console.log(`  Admin Role:     ${diagnostics.hasAdminRole ? colorize('✅ EXISTS', colors.green) : colorize('❌ MISSING', colors.red)}`);

  if (diagnostics.rolesList.length > 0) {
    console.log(colorize('\n🔑 AVAILABLE ROLES:', colors.bold + colors.cyan));
    diagnostics.rolesList.forEach(role => {
      console.log(`  - ${role}`);
    });
  }

  if (diagnostics.issues.length > 0) {
    console.log(colorize('\n🚨 ISSUES DETECTED:', colors.bold + colors.red));
    diagnostics.issues.forEach((issue, index) => {
      console.log(`  ${index + 1}. ${issue}`);
    });

    const health = analyzeHealth(diagnostics);
    console.log(colorize('\n💡 RECOMMENDATION:', colors.bold + colors.yellow));
    if (health.recommendReset) {
      console.log(colorize('  ❌ Database reset is REQUIRED', colors.red));
      console.log('\n  Run this command to reset:');
      console.log(colorize('  Remove-Item "$env:APPDATA\\com.uop.platform\\uop.db" -Force', colors.cyan));
      console.log('\n  Then restart the application:');
      console.log(colorize('  npm run tauri dev', colors.cyan));
    } else {
      console.log(colorize('  ⚠️  Database has minor issues but may work', colors.yellow));
    }
  } else {
    console.log(colorize('\n✅ NO ISSUES DETECTED - Database appears healthy!', colors.bold + colors.green));
  }

  console.log('');
}

function analyzeHealth(diagnostics) {
  let recommendReset = false;

  if (!diagnostics.hasAdminRole ||
      !diagnostics.foreignKeysEnabled ||
      diagnostics.tablesCount < 10 ||
      diagnostics.issues.some(i => i.includes('CRITICAL'))) {
    recommendReset = true;
  }

  return { recommendReset };
}

// Check if sqlite3 is installed
try {
  require.resolve('sqlite3');
  runDiagnostics();
} catch (e) {
  console.log(colorize('\n❌ sqlite3 module not found', colors.red));
  console.log(colorize('\nInstalling sqlite3...', colors.yellow));
  
  const { execSync } = require('child_process');
  try {
    execSync('npm install --no-save sqlite3', { stdio: 'inherit' });
    console.log(colorize('\n✅ sqlite3 installed successfully', colors.green));
    console.log(colorize('Re-running diagnostics...\n', colors.cyan));
    runDiagnostics();
  } catch (installError) {
    console.error(colorize('\n❌ Failed to install sqlite3', colors.red));
    console.log(colorize('Please install it manually: npm install sqlite3', colors.yellow));
    process.exit(1);
  }
}
