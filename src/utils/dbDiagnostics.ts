import { invoke } from "../lib/tauriSafe";

export interface DatabaseDiagnostics {
  tables_count: number;
  users_count: number;
  roles_count: number;
  roles_list: string[];
  user_roles_count: number;
  has_admin_role: boolean;
  foreign_keys_enabled: boolean;
  orphaned_user_roles: OrphanedRecord[];
  missing_role_references: string[];
  issues: string[];
}

export interface OrphanedRecord {
  user_id: string;
  role_id: string;
  issue: string;
}

export async function runDatabaseDiagnostics(): Promise<DatabaseDiagnostics> {
  return await invoke("run_database_diagnostics");
}

export function printDiagnosticsReport(diagnostics: DatabaseDiagnostics): string {
  let report = "=== DATABASE DIAGNOSTICS REPORT ===\n\n";
  
  report += "📊 Database Statistics:\n";
  report += `- Tables: ${diagnostics.tables_count}\n`;
  report += `- Users: ${diagnostics.users_count}\n`;
  report += `- Roles: ${diagnostics.roles_count}\n`;
  report += `- User-Role Assignments: ${diagnostics.user_roles_count}\n`;
  report += `- Foreign Keys: ${diagnostics.foreign_keys_enabled ? "✅ ENABLED" : "❌ DISABLED"}\n`;
  report += `- Admin Role Exists: ${diagnostics.has_admin_role ? "✅ YES" : "❌ NO"}\n\n`;
  
  report += "🔑 Available Roles:\n";
  if (diagnostics.roles_list.length > 0) {
    diagnostics.roles_list.forEach(role => {
      report += `  - ${role}\n`;
    });
  } else {
    report += "  ⚠️ No roles found!\n";
  }
  report += "\n";
  
  if (diagnostics.orphaned_user_roles.length > 0) {
    report += "⚠️ Orphaned User-Role Records:\n";
    diagnostics.orphaned_user_roles.forEach(orphan => {
      report += `  - User: ${orphan.user_id}, Role: ${orphan.role_id} (${orphan.issue})\n`;
    });
    report += "\n";
  }
  
  if (diagnostics.missing_role_references.length > 0) {
    report += "❌ Missing Role References:\n";
    diagnostics.missing_role_references.forEach(role => {
      report += `  - ${role}\n`;
    });
    report += "\n";
  }
  
  if (diagnostics.issues.length > 0) {
    report += "🚨 ISSUES DETECTED:\n";
    diagnostics.issues.forEach((issue, index) => {
      report += `${index + 1}. ${issue}\n`;
    });
    report += "\n";
  } else {
    report += "✅ No issues detected - database is healthy!\n\n";
  }
  
  if (diagnostics.issues.length > 0) {
    report += "💡 RECOMMENDATION:\n";
    if (!diagnostics.has_admin_role || diagnostics.missing_role_references.length > 0) {
      report += "❌ Critical issues found. Database reset is REQUIRED.\n";
      report += "Run: Remove-Item \"$env:APPDATA\\com.uop.platform\\uop.db\" -Force\n";
    } else if (diagnostics.orphaned_user_roles.length > 0) {
      report += "⚠️ Database has orphaned records but may be fixable.\n";
    } else {
      report += "⚠️ Minor issues detected. Monitor or consider reset.\n";
    }
  }
  
  return report;
}

export function analyzeDatabaseHealth(diagnostics: DatabaseDiagnostics): {
  status: "healthy" | "warning" | "critical";
  canContinue: boolean;
  recommendReset: boolean;
  summary: string;
} {
  let status: "healthy" | "warning" | "critical" = "healthy";
  let canContinue = true;
  let recommendReset = false;
  let summary = "";

  // Critical issues
  if (!diagnostics.has_admin_role) {
    status = "critical";
    canContinue = false;
    recommendReset = true;
    summary = "Missing 'admin' role - cannot assign administrators. Database reset required.";
  } else if (diagnostics.missing_role_references.length > 0) {
    status = "critical";
    canContinue = false;
    recommendReset = true;
    summary = `Foreign key violations: ${diagnostics.missing_role_references.length} user-role assignments reference missing roles. Database reset required.`;
  } else if (!diagnostics.foreign_keys_enabled) {
    status = "critical";
    canContinue = false;
    recommendReset = true;
    summary = "Foreign keys are disabled - data integrity cannot be guaranteed. Database reset required.";
  } else if (diagnostics.tables_count < 10) {
    status = "critical";
    canContinue = false;
    recommendReset = true;
    summary = `Incomplete database: only ${diagnostics.tables_count} tables found. Database reset required.`;
  }
  // Warning issues
  else if (diagnostics.orphaned_user_roles.length > 0) {
    status = "warning";
    canContinue = true;
    recommendReset = true;
    summary = `Found ${diagnostics.orphaned_user_roles.length} orphaned records. Application may work but database reset recommended.`;
  } else if (diagnostics.roles_count < 7) {
    status = "warning";
    canContinue = true;
    recommendReset = false;
    summary = `Only ${diagnostics.roles_count} roles found (expected 7 defaults). Some features may be limited.`;
  }
  // Healthy
  else {
    status = "healthy";
    canContinue = true;
    recommendReset = false;
    summary = "Database appears healthy with no critical issues detected.";
  }

  return { status, canContinue, recommendReset, summary };
}
