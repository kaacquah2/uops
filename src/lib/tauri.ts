import { invoke } from "./tauriSafe";

// Auth API
export const authApi = {
  login: async (email: string, password: string, deviceFingerprint: string) => {
    return invoke("login_user", { email, password, deviceFingerprint });
  },
  logout: async (token: string) => {
    return invoke("logout_user", { token });
  },
  setupMfa: async (userId: string) => {
    return invoke("setup_mfa", { userId });
  },
  verifyMfa: async (userId: string, code: string) => {
    return invoke("verify_mfa", { userId, code });
  },
  
  // Initial setup commands
  checkSetupStatus: async () => {
    return invoke("check_setup_status");
  },
  createInitialAdminUser: async (email: string, password: string) => {
    return invoke("create_initial_admin_user", { email, password });
  },
  completeInitialSetup: async (userId: string) => {
    return invoke("complete_initial_setup", { userId });
  },
  
  // Admin-only user creation
  adminCreateUser: async (
    adminToken: string,
    email: string,
    fullName: string,
    password: string,
    roles: string[],
    departmentId: string | null,
    mustChangePassword: boolean
  ) => {
    return invoke("admin_create_user", {
      adminToken,
      email,
      fullName,
      password,
      roles,
      departmentId,
      mustChangePassword,
    });
  },
  
  // Password reset flow (admin-controlled)
  requestPasswordReset: async (email: string, reason: string) => {
    return invoke("request_password_reset", { email, reason });
  },
  adminListPasswordResetRequests: async (adminToken: string, status: string | null) => {
    return invoke("admin_list_password_reset_requests", { adminToken, status });
  },
  adminApprovePasswordReset: async (adminToken: string, requestId: string) => {
    return invoke("admin_approve_password_reset", { adminToken, requestId });
  },
  adminRejectPasswordReset: async (adminToken: string, requestId: string, reason: string) => {
    return invoke("admin_reject_password_reset", { adminToken, requestId, reason });
  },
  completePasswordReset: async (resetToken: string, newPassword: string) => {
    return invoke("complete_password_reset", { resetToken, newPassword });
  },
  
  // Account creation requests
  submitAccountCreationRequest: async (
    email: string,
    fullName: string,
    department: string | null,
    position: string | null,
    managerEmail: string | null,
    businessJustification: string
  ) => {
    return invoke("submit_account_creation_request", {
      email,
      fullName,
      department,
      position,
      managerEmail,
      businessJustification,
    });
  },
  adminListAccountCreationRequests: async (adminToken: string, status: string | null) => {
    return invoke("admin_list_account_creation_requests", { adminToken, status });
  },
};

// Request Tracking API (Self-Service Portal)
export const requestTrackingApi = {
  getMyRequests: async (token: string) => {
    return invoke("get_my_requests", { token });
  },
  cancelRequest: async (
    token: string,
    requestId: string,
    requestType: string,
    cancellationReason: string
  ) => {
    return invoke("cancel_request", {
      token,
      requestId,
      requestType,
      cancellationReason,
    });
  },
  getRequestHistory: async (token: string, requestId: string, requestType: string) => {
    return invoke("get_request_history", { token, requestId, requestType });
  },
};

// Approval Rules API
export const approvalRulesApi = {
  create: async (
    adminToken: string,
    ruleName: string,
    ruleType: string,
    entityType: string,
    conditions: string,
    priority: number
  ) => {
    return invoke("create_approval_rule", {
      adminToken,
      ruleName,
      ruleType,
      entityType,
      conditions,
      priority,
    });
  },
  getAll: async (token: string, entityType: string | null) => {
    return invoke("get_approval_rules", { token, entityType });
  },
  update: async (
    adminToken: string,
    ruleId: string,
    ruleName: string | null,
    conditions: string | null,
    priority: number | null,
    active: boolean | null
  ) => {
    return invoke("update_approval_rule", {
      adminToken,
      ruleId,
      ruleName,
      conditions,
      priority,
      active,
    });
  },
  delete: async (adminToken: string, ruleId: string) => {
    return invoke("delete_approval_rule", { adminToken, ruleId });
  },
};

// Bulk Operations API
export const bulkOperationsApi = {
  bulkCreateUsers: async (adminToken: string, usersData: any[]) => {
    return invoke("bulk_create_users", { adminToken, usersData });
  },
  bulkPasswordReset: async (
    adminToken: string,
    userEmails: string[],
    notifyUsers: boolean
  ) => {
    return invoke("bulk_password_reset", { adminToken, userEmails, notifyUsers });
  },
  bulkAssignRoles: async (adminToken: string, userIds: string[], roles: string[]) => {
    return invoke("bulk_assign_roles", { adminToken, userIds, roles });
  },
  getBulkOperations: async (adminToken: string, operationType: string | null) => {
    return invoke("get_bulk_operations", { adminToken, operationType });
  },
};

// Manager Approvals API
export const managerApprovalsApi = {
  getMyApprovals: async (token: string) => {
    return invoke("get_my_manager_approvals", { token });
  },
  approve: async (token: string, approvalId: string, comments: string | null) => {
    return invoke("manager_approve_request", { token, approvalId, comments });
  },
  reject: async (token: string, approvalId: string, comments: string) => {
    return invoke("manager_reject_request", { token, approvalId, comments });
  },
  assignManager: async (
    adminToken: string,
    userId: string,
    managerId: string,
    effectiveFrom: string | null
  ) => {
    return invoke("assign_manager_to_user", {
      adminToken,
      userId,
      managerId,
      effectiveFrom,
    });
  },
};

// Knowledge API
export const knowledgeApi = {
  create: async (data: any) => {
    return invoke("create_knowledge_item", data);
  },
  getAll: async () => {
    return invoke("get_knowledge_items");
  },
  update: async (data: any) => {
    return invoke("update_knowledge_item", data);
  },
  delete: async (id: string) => {
    return invoke("delete_knowledge_item", { id });
  },
  search: async (query: string) => {
    return invoke("search_knowledge", { query });
  },
  createDecision: async (data: any) => {
    return invoke("create_decision", data);
  },
  getDecisions: async () => {
    return invoke("get_decisions");
  },
};

// Assets API
export const assetsApi = {
  create: async (data: any) => {
    return invoke("create_asset", data);
  },
  getAll: async () => {
    return invoke("get_assets");
  },
  update: async (data: any) => {
    return invoke("update_asset", data);
  },
  delete: async (id: string) => {
    return invoke("delete_asset", { id });
  },
  addMaintenanceLog: async (data: any) => {
    return invoke("add_maintenance_log", data);
  },
  getMaintenanceLogs: async (assetId: string) => {
    return invoke("get_maintenance_logs", { assetId });
  },
};

// Analytics API
export const analyticsApi = {
  createDashboard: async (data: any) => {
    return invoke("create_dashboard", data);
  },
  getDashboards: async () => {
    return invoke("get_dashboards");
  },
  updateDashboard: async (data: any) => {
    return invoke("update_dashboard", data);
  },
  generateReport: async (name: string, reportType: string) => {
    return invoke("generate_report", { name, reportType });
  },
  getKpis: async (token: string) => {
    return invoke("get_kpis", { token });
  },
};

// Compliance API
export const complianceApi = {
  createContract: async (data: any) => {
    return invoke("create_contract", data);
  },
  getContracts: async () => {
    return invoke("get_contracts");
  },
  updateContract: async (data: any) => {
    return invoke("update_contract", data);
  },
  createPolicy: async (data: any) => {
    return invoke("create_policy", data);
  },
  getPolicies: async () => {
    return invoke("get_policies");
  },
  checkCompliance: async (policyId: string) => {
    return invoke("check_compliance", { policyId });
  },
};

// Risk API
export const riskApi = {
  createIncident: async (data: any) => {
    return invoke("create_incident", data);
  },
  getIncidents: async () => {
    return invoke("get_incidents");
  },
  updateIncident: async (data: any) => {
    return invoke("update_incident", data);
  },
  createRisk: async (data: any) => {
    return invoke("create_risk", data);
  },
  getRisks: async () => {
    return invoke("get_risks");
  },
  calculateRiskScore: async (probability: number, impact: number) => {
    return invoke("calculate_risk_score", { probability, impact });
  },
};

// Governance API
export const governanceApi = {
  scanFiles: async (directory: string) => {
    return invoke("scan_files", { directory });
  },
  classifyFile: async (data: any) => {
    return invoke("classify_file", data);
  },
  getClassifications: async () => {
    return invoke("get_classifications");
  },
  createRule: async (data: any) => {
    return invoke("create_rule", data);
  },
  getRules: async () => {
    return invoke("get_rules");
  },
};

// Sync API
export const syncApi = {
  syncNow: async () => {
    return invoke("sync_now");
  },
  getSyncStatus: async () => {
    return invoke("get_sync_status");
  },
  getConflicts: async () => {
    return invoke("get_conflicts");
  },
  resolveConflict: async (conflictId: string, resolution: string) => {
    return invoke("resolve_conflict", { conflictId, resolution });
  },
};

// Roles API
export const rolesApi = {
  create: async (name: string, description: string | null, permissionIds: string[], token: string) => {
    return invoke("create_role", { name, description, permissionIds, token });
  },
  getAll: async (token: string) => {
    return invoke("get_roles", { token });
  },
  update: async (roleId: string, name: string, description: string | null, permissionIds: string[], token: string) => {
    return invoke("update_role", { roleId, name, description, permissionIds, token });
  },
  delete: async (roleId: string, token: string) => {
    return invoke("delete_role", { roleId, token });
  },
  assignToUser: async (userId: string, roleId: string, token: string) => {
    return invoke("assign_role_to_user", { userId, roleId, token });
  },
  removeFromUser: async (userId: string, roleId: string, token: string) => {
    return invoke("remove_role_from_user", { userId, roleId, token });
  },
  getAvailablePermissions: async (token: string) => {
    return invoke("get_available_permissions", { token });
  },
};

// Organization API
export const organizationApi = {
  createDepartment: async (name: string, parentId: string | null, managerId: string | null, description: string | null, token: string) => {
    return invoke("create_department", { name, parentId, managerId, description, token });
  },
  getDepartments: async (token: string) => {
    return invoke("get_departments", { token });
  },
  updateDepartment: async (departmentId: string, name: string, parentId: string | null, managerId: string | null, description: string | null, token: string) => {
    return invoke("update_department", { departmentId, name, parentId, managerId, description, token });
  },
  deleteDepartment: async (departmentId: string, token: string) => {
    return invoke("delete_department", { departmentId, token });
  },
  assignUserToDepartment: async (userId: string, departmentId: string, token: string) => {
    return invoke("assign_user_to_department", { userId, departmentId, token });
  },
  createTeam: async (name: string, departmentId: string, leadId: string | null, description: string | null, token: string) => {
    return invoke("create_team", { name, departmentId, leadId, description, token });
  },
  getTeams: async (departmentId: string | null, token: string) => {
    return invoke("get_teams", { departmentId, token });
  },
  updateTeam: async (teamId: string, name: string, departmentId: string, leadId: string | null, description: string | null, token: string) => {
    return invoke("update_team", { teamId, name, departmentId, leadId, description, token });
  },
  deleteTeam: async (teamId: string, token: string) => {
    return invoke("delete_team", { teamId, token });
  },
  assignUserToTeam: async (userId: string, teamId: string, token: string) => {
    return invoke("assign_user_to_team", { userId, teamId, token });
  },
  getDepartmentUsers: async (departmentId: string, token: string) => {
    return invoke("get_department_users", { departmentId, token });
  },
  getTeamUsers: async (teamId: string, token: string) => {
    return invoke("get_team_users", { teamId, token });
  },
};

// Users API
export const usersApi = {
  getAll: async (token: string) => {
    return invoke("get_all_users", { token });
  },
  getProfile: async (userId: string, token: string) => {
    return invoke("get_user_profile", { userId, token });
  },
};

// Statistics API
export const statsApi = {
  getSystemStats: async (token: string) => {
    return invoke("get_system_stats", { token });
  },
  getUserStats: async (token: string) => {
    return invoke("get_user_stats", { token });
  },
  getDepartmentStats: async (departmentId: string, token: string) => {
    return invoke("get_department_stats", { departmentId, token });
  },
  getTeamStats: async (teamId: string, token: string) => {
    return invoke("get_team_stats", { teamId, token });
  },
  getAllDepartmentStats: async (token: string) => {
    return invoke("get_all_department_stats", { token });
  },
  getDepartmentTeamStats: async (departmentId: string, token: string) => {
    return invoke("get_department_team_stats", { departmentId, token });
  },
};

// Activity API
export const activityApi = {
  create: async (entityType: string, entityId: string, action: string, description: string, metadata: string | null, token: string) => {
    return invoke("create_activity", { entityType, entityId, action, description, metadata, token });
  },
  getFeed: async (entityType: string | null, entityId: string | null, limit: number, offset: number, token: string) => {
    return invoke("get_activity_feed", { entityType, entityId, limit, offset, token });
  },
};

// Comments API
export const commentsApi = {
  create: async (entityType: string, entityId: string, content: string, parentId: string | null, token: string) => {
    return invoke("create_comment", { entityType, entityId, content, parentId, token });
  },
  getAll: async (entityType: string, entityId: string, token: string) => {
    return invoke("get_comments", { entityType, entityId, token });
  },
  update: async (commentId: string, content: string, token: string) => {
    return invoke("update_comment", { commentId, content, token });
  },
  delete: async (commentId: string, token: string) => {
    return invoke("delete_comment", { commentId, token });
  },
};

// Notifications API
export const notificationsApi = {
  getAll: async (unreadOnly: boolean, limit: number, token: string) => {
    return invoke("get_notifications", { unreadOnly, limit, token });
  },
  markAsRead: async (notificationId: string, token: string) => {
    return invoke("mark_notification_read", { notificationId, token });
  },
  markAllAsRead: async (token: string) => {
    return invoke("mark_all_notifications_read", { token });
  },
  getUnreadCount: async (token: string) => {
    return invoke("get_unread_notification_count", { token });
  },
};

// Delegation API
export const delegationApi = {
  create: async (toUserId: string, permissions: string[], startDate: string, endDate: string, token: string) => {
    return invoke("create_delegation", { toUserId, permissions, startDate, endDate, token });
  },
  getMy: async (token: string) => {
    return invoke("get_my_delegations", { token });
  },
  getActive: async (token: string) => {
    return invoke("get_active_delegations_to_me", { token });
  },
  revoke: async (delegationId: string, token: string) => {
    return invoke("revoke_delegation", { delegationId, token });
  },
};

// Documents API
export const documentsApi = {
  createVersion: async (documentId: string, content: string, token: string) => {
    return invoke("create_document_version", { documentId, content, token });
  },
  getVersions: async (documentId: string, token: string) => {
    return invoke("get_document_versions", { documentId, token });
  },
  restoreVersion: async (versionId: string, token: string) => {
    return invoke("restore_document_version", { versionId, token });
  },
  createTemplate: async (name: string, content: string, category: string, variables: string[] | null, token: string) => {
    return invoke("create_template", { name, content, category, variables, token });
  },
  getTemplates: async (category: string | null, token: string) => {
    return invoke("get_templates", { category, token });
  },
  createFromTemplate: async (templateId: string, variableValues: Record<string, string>, token: string) => {
    return invoke("create_from_template", { templateId, variableValues, token });
  },
  deleteTemplate: async (templateId: string, token: string) => {
    return invoke("delete_template", { templateId, token });
  },
};

// Custom Fields API
export const customFieldsApi = {
  create: async (entityType: string, fieldName: string, fieldType: string, options: string[] | null, required: boolean, validationRules: string | null, token: string) => {
    return invoke("create_custom_field", { entityType, fieldName, fieldType, options, required, validationRules, token });
  },
  getAll: async (entityType: string, token: string) => {
    return invoke("get_custom_fields", { entityType, token });
  },
  delete: async (fieldId: string, token: string) => {
    return invoke("delete_custom_field", { fieldId, token });
  },
  setValue: async (fieldId: string, entityId: string, value: string, token: string) => {
    return invoke("set_custom_field_value", { fieldId, entityId, value, token });
  },
  getValues: async (entityId: string, token: string) => {
    return invoke("get_custom_field_values", { entityId, token });
  },
};

// Bulk Operations API
export const bulkApi = {
  updateKnowledge: async (entityIds: string[], updates: any, token: string) => {
    return invoke("bulk_update_knowledge", { entityIds, updates, token });
  },
  delete: async (entityType: string, entityIds: string[], token: string) => {
    return invoke("bulk_delete", { entityType, entityIds, token });
  },
  exportToCsv: async (entityType: string, entityIds: string[] | null, token: string) => {
    return invoke("export_to_csv", { entityType, entityIds, token });
  },
  importFromCsv: async (entityType: string, csvData: string, token: string) => {
    return invoke("import_from_csv", { entityType, csvData, token });
  },
};

// Integrations API
export const integrationsApi = {
  create: async (integrationType: string, name: string, config: any, token: string) => {
    return invoke("create_integration", { integrationType, name, config, token });
  },
  getAll: async (integrationType: string | null, token: string) => {
    return invoke("get_integrations", { integrationType, token });
  },
  update: async (integrationId: string, name: string, config: any, active: boolean, token: string) => {
    return invoke("update_integration", { integrationId, name, config, active, token });
  },
  delete: async (integrationId: string, token: string) => {
    return invoke("delete_integration", { integrationId, token });
  },
  test: async (integrationId: string, token: string) => {
    return invoke("test_integration", { integrationId, token });
  },
};

// Workflows API
export const workflowsApi = {
  create: async (name: string, description: string | null, workflowType: string, triggerType: string, steps: any[], token: string) => {
    return invoke("create_workflow", { name, description, workflowType, triggerType, steps, token });
  },
  getAll: async (token: string) => {
    return invoke("get_workflows", { token });
  },
  startInstance: async (workflowId: string, context: any, token: string) => {
    return invoke("start_workflow_instance", { workflowId, context, token });
  },
  getMyTasks: async (token: string) => {
    return invoke("get_my_workflow_tasks", { token });
  },
  completeTask: async (taskId: string, action: string, token: string) => {
    return invoke("complete_workflow_task", { taskId, action, token });
  },
  getInstances: async (workflowId: string | null, status: string | null, token: string) => {
    return invoke("get_workflow_instances", { workflowId, status, token });
  },
};

// Legal API
export const legalApi = {
  // Contracts
  createContract: async (
    token: string,
    title: string,
    contractType: string,
    partyName: string,
    startDate: string,
    endDate: string | null,
    value: number | null,
    currency: string | null,
    documentUrl: string | null
  ) => {
    return invoke("create_contract", {
      token,
      title,
      contractType,
      partyName,
      startDate,
      endDate,
      value,
      currency,
      documentUrl,
    });
  },
  getContracts: async (token: string) => {
    return invoke("get_contracts", { token });
  },
  updateContractStatus: async (token: string, contractId: string, status: string) => {
    return invoke("update_contract_status", { token, contractId, status });
  },
  deleteContract: async (token: string, contractId: string) => {
    return invoke("delete_contract", { token, contractId });
  },
  
  // Legal Cases
  createLegalCase: async (
    token: string,
    title: string,
    caseType: string,
    description: string | null,
    priority: string | null,
    assignedTo: string | null,
    opposingParty: string | null,
    filingDate: string | null
  ) => {
    return invoke("create_legal_case", {
      token,
      title,
      caseType,
      description,
      priority,
      assignedTo,
      opposingParty,
      filingDate,
    });
  },
  getLegalCases: async (token: string) => {
    return invoke("get_legal_cases", { token });
  },
  updateLegalCase: async (
    token: string,
    caseId: string,
    status: string | null,
    assignedTo: string | null,
    resolution: string | null
  ) => {
    return invoke("update_legal_case", {
      token,
      caseId,
      status,
      assignedTo,
      resolution,
    });
  },
  closeLegalCase: async (token: string, caseId: string, resolution: string) => {
    return invoke("close_legal_case", { token, caseId, resolution });
  },
};

// Operations API
export const operationsApi = {
  // Processes
  createProcess: async (
    token: string,
    name: string,
    description: string | null,
    category: string,
    steps: string | null
  ) => {
    return invoke("create_process", {
      token,
      name,
      description,
      category,
      steps,
    });
  },
  getProcesses: async (token: string) => {
    return invoke("get_processes", { token });
  },
  updateProcess: async (
    token: string,
    processId: string,
    name: string | null,
    description: string | null,
    steps: string | null,
    status: string | null
  ) => {
    return invoke("update_process", {
      token,
      processId,
      name,
      description,
      steps,
      status,
    });
  },
  activateProcess: async (token: string, processId: string) => {
    return invoke("activate_process", { token, processId });
  },
  deprecateProcess: async (token: string, processId: string) => {
    return invoke("deprecate_process", { token, processId });
  },
  
  // Process Improvements
  createProcessImprovement: async (
    token: string,
    processId: string,
    title: string,
    description: string,
    expectedBenefit: string | null
  ) => {
    return invoke("create_process_improvement", {
      token,
      processId,
      title,
      description,
      expectedBenefit,
    });
  },
  getProcessImprovements: async (token: string) => {
    return invoke("get_process_improvements", { token });
  },
  approveProcessImprovement: async (token: string, improvementId: string) => {
    return invoke("approve_process_improvement", { token, improvementId });
  },
  rejectProcessImprovement: async (token: string, improvementId: string) => {
    return invoke("reject_process_improvement", { token, improvementId });
  },
  implementProcessImprovement: async (token: string, improvementId: string) => {
    return invoke("implement_process_improvement", { token, improvementId });
  },
};

// Marketing API
export const marketingApi = {
  // Campaigns
  createCampaign: async (
    token: string,
    name: string,
    campaignType: string,
    description: string | null,
    startDate: string,
    endDate: string | null,
    budget: number | null,
    targetAudience: string | null
  ) => {
    return invoke("create_campaign", {
      token,
      name,
      campaignType,
      description,
      startDate,
      endDate,
      budget,
      targetAudience,
    });
  },
  getCampaigns: async (token: string) => {
    return invoke("get_campaigns", { token });
  },
  updateCampaignStatus: async (token: string, campaignId: string, status: string) => {
    return invoke("update_campaign_status", { token, campaignId, status });
  },
  deleteCampaign: async (token: string, campaignId: string) => {
    return invoke("delete_campaign", { token, campaignId });
  },
  
  // Campaign Metrics
  addCampaignMetrics: async (
    token: string,
    campaignId: string,
    metricDate: string,
    impressions: number,
    clicks: number,
    conversions: number,
    cost: number,
    revenue: number
  ) => {
    return invoke("add_campaign_metrics", {
      token,
      campaignId,
      metricDate,
      impressions,
      clicks,
      conversions,
      cost,
      revenue,
    });
  },
  getCampaignMetrics: async (token: string, campaignId: string) => {
    return invoke("get_campaign_metrics", { token, campaignId });
  },
  
  // Marketing Content
  createMarketingContent: async (
    token: string,
    title: string,
    contentType: string,
    content: string | null,
    tags: string | null
  ) => {
    return invoke("create_marketing_content", {
      token,
      title,
      contentType,
      content,
      tags,
    });
  },
  getMarketingContent: async (token: string) => {
    return invoke("get_marketing_content", { token });
  },
  publishMarketingContent: async (token: string, contentId: string) => {
    return invoke("publish_marketing_content", { token, contentId });
  },
  updateMarketingContent: async (
    token: string,
    contentId: string,
    title: string | null,
    content: string | null,
    tags: string | null
  ) => {
    return invoke("update_marketing_content", {
      token,
      contentId,
      title,
      content,
      tags,
    });
  },
  deleteMarketingContent: async (token: string, contentId: string) => {
    return invoke("delete_marketing_content", { token, contentId });
  },
};
