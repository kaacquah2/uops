import { useState, useEffect } from "react";
import { invoke } from "../../lib/tauriSafe";
import { useAuthStore } from "../../stores/authStore";
import {
  Box,
  Paper,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Alert,
  Chip,
  Tab,
  Tabs,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Checkbox,
  FormControlLabel,
  CircularProgress,
} from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import WarningIcon from "@mui/icons-material/Warning";
import PersonIcon from "@mui/icons-material/Person";
import BusinessIcon from "@mui/icons-material/Business";

interface WorkflowSetupStatus {
  managers_configured: number;
  managers_missing: number;
  role_holders_configured: string[];
  role_holders_missing: string[];
  is_ready: boolean;
  warnings: string[];
}

interface ManagerRelationship {
  employee_id: string;
  employee_email: string;
  manager_id: string | null;
  manager_email: string | null;
}

interface OrganizationRoleHolder {
  id: string;
  role_id: string;
  role_name: string | null;
  user_id: string;
  user_email: string;
  department_id: string | null;
  department_name: string | null;
  is_primary: boolean;
  active: boolean;
  assigned_at: string;
  assigned_by: string;
  notes: string | null;
}

export default function WorkflowSetup() {
  const { token } = useAuthStore();
  const [tab, setTab] = useState(0);
  const [status, setStatus] = useState<WorkflowSetupStatus | null>(null);
  const [managerRelationships, setManagerRelationships] = useState<ManagerRelationship[]>([]);
  const [roleHolders, setRoleHolders] = useState<OrganizationRoleHolder[]>([]);
  const [potentialManagers, setPotentialManagers] = useState<[string, string][]>([]);
  const [selectedManager, setSelectedManager] = useState<{ [key: string]: string }>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Dialog states
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [newRoleHolder, setNewRoleHolder] = useState({
    role_id: "",
    user_id: "",
    department_id: "",
    is_primary: true,
    notes: "",
  });

  useEffect(() => {
    if (token) {
      loadSetupStatus();
      loadManagerRelationships();
      loadRoleHolders();
      loadPotentialManagers();
    }
  }, [token]);

  const loadSetupStatus = async () => {
    if (!token) {
      setError("Authentication failed: No authentication token provided");
      return;
    }
    try {
      const result = await invoke<WorkflowSetupStatus>("check_workflow_setup_status", { token });
      setStatus(result);
    } catch (err: any) {
      setError(err);
    }
  };

  const loadManagerRelationships = async () => {
    if (!token) {
      setError("Authentication failed: No authentication token provided");
      return;
    }
    try {
      const result = await invoke<ManagerRelationship[]>("get_manager_relationships", { token });
      setManagerRelationships(result);
    } catch (err: any) {
      setError(err);
    }
  };

  const loadRoleHolders = async () => {
    if (!token) {
      setError("Authentication failed: No authentication token provided");
      return;
    }
    try {
      const result = await invoke<OrganizationRoleHolder[]>("get_organization_role_holders", { token });
      setRoleHolders(result);
    } catch (err: any) {
      setError(err);
    }
  };

  const loadPotentialManagers = async () => {
    if (!token) {
      setError("Authentication failed: No authentication token provided");
      return;
    }
    try {
      const result = await invoke<[string, string][]>("get_potential_managers", { token });
      setPotentialManagers(result);
    } catch (err: any) {
      setError(err);
    }
  };

  const handleAssignManager = async (employeeId: string, managerId: string) => {
    if (!token) {
      setError("Authentication failed: No authentication token provided");
      return;
    }
    
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await invoke("assign_manager", {
        employeeId,
        managerId,
        token,
      });

      setSuccess("Manager assigned successfully!");
      loadSetupStatus();
      loadManagerRelationships();
    } catch (err: any) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAssignRoleHolder = async () => {
    if (!token) {
      setError("Authentication failed: No authentication token provided");
      return;
    }
    
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await invoke("assign_organization_role_holder", {
        roleId: newRoleHolder.role_id,
        userId: newRoleHolder.user_id,
        departmentId: newRoleHolder.department_id || null,
        isPrimary: newRoleHolder.is_primary,
        notes: newRoleHolder.notes || null,
        token,
      });

      setSuccess("Role holder assigned successfully!");
      setRoleDialogOpen(false);
      setNewRoleHolder({
        role_id: "",
        user_id: "",
        department_id: "",
        is_primary: true,
        notes: "",
      });
      loadSetupStatus();
      loadRoleHolders();
    } catch (err: any) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleRoleHolder = async (holderId: string, active: boolean) => {
    if (!token) {
      setError("Authentication failed: No authentication token provided");
      return;
    }
    
    setLoading(true);
    setError(null);

    try {
      await invoke("toggle_organization_role_holder", {
        holderId,
        active,
        token,
      });

      setSuccess(`Role holder ${active ? "activated" : "deactivated"} successfully!`);
      loadRoleHolders();
      loadSetupStatus();
    } catch (err: any) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  // Show authentication error if no token
  if (!token) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">
          Authentication failed: No authentication token provided. Please log in again.
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Approval Workflow Setup
      </Typography>
      <Typography variant="body2" color="text.secondary" gutterBottom>
        Configure manager relationships and organizational role holders for approval workflows
      </Typography>

      {/* Setup Status Card */}
      {status && (
        <Paper sx={{ p: 2, mt: 3, mb: 3 }}>
          <Box display="flex" alignItems="center" gap={2} mb={2}>
            {status.is_ready ? (
              <>
                <CheckCircleIcon color="success" fontSize="large" />
                <Typography variant="h6" color="success.main">
                  Workflow Setup Complete
                </Typography>
              </>
            ) : (
              <>
                <WarningIcon color="warning" fontSize="large" />
                <Typography variant="h6" color="warning.main">
                  Setup Required
                </Typography>
              </>
            )}
          </Box>

          <Box display="flex" gap={4} mb={2}>
            <Box>
              <Typography variant="body2" color="text.secondary">
                Managers Configured
              </Typography>
              <Typography variant="h4">
                {status.managers_configured} / {status.managers_configured + status.managers_missing}
              </Typography>
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary">
                Required Roles Assigned
              </Typography>
              <Typography variant="h4">
                {status.role_holders_configured.length} / 3
              </Typography>
            </Box>
          </Box>

          {status.warnings.length > 0 && (
            <Box mt={2}>
              {status.warnings.map((warning, index) => (
                <Alert key={index} severity="warning" sx={{ mt: 1 }}>
                  {warning}
                </Alert>
              ))}
            </Box>
          )}
        </Paper>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
        <Tab icon={<PersonIcon />} label="Manager Relationships" />
        <Tab icon={<BusinessIcon />} label="Organizational Roles" />
      </Tabs>

      {/* Tab 1: Manager Relationships */}
      {tab === 0 && (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Employee</TableCell>
                <TableCell>Current Manager</TableCell>
                <TableCell>Assign Manager</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {managerRelationships.map((rel) => (
                <TableRow key={rel.employee_id}>
                  <TableCell>{rel.employee_email}</TableCell>
                  <TableCell>
                    {rel.manager_email ? (
                      <Chip label={rel.manager_email} size="small" color="primary" />
                    ) : (
                      <Chip label="Not Assigned" size="small" color="error" />
                    )}
                  </TableCell>
                  <TableCell>
                    <FormControl size="small" sx={{ minWidth: 200 }}>
                      <Select
                        value={selectedManager[rel.employee_id] || rel.manager_id || ""}
                        onChange={(e) =>
                          setSelectedManager({ ...selectedManager, [rel.employee_id]: e.target.value })
                        }
                      >
                        <MenuItem value="">
                          <em>Select Manager</em>
                        </MenuItem>
                        {potentialManagers.map(([id, email]) => (
                          <MenuItem key={id} value={id} disabled={id === rel.employee_id}>
                            {email}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="contained"
                      size="small"
                      disabled={
                        !selectedManager[rel.employee_id] ||
                        selectedManager[rel.employee_id] === rel.manager_id ||
                        loading
                      }
                      onClick={() =>
                        handleAssignManager(rel.employee_id, selectedManager[rel.employee_id])
                      }
                    >
                      Assign
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Tab 2: Organizational Roles */}
      {tab === 1 && (
        <>
          <Box display="flex" justifyContent="flex-end" mb={2}>
            <Button variant="contained" onClick={() => setRoleDialogOpen(true)}>
              Add Role Holder
            </Button>
          </Box>

          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Role</TableCell>
                  <TableCell>User</TableCell>
                  <TableCell>Department</TableCell>
                  <TableCell>Primary</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Assigned At</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {roleHolders.map((holder) => (
                  <TableRow key={holder.id}>
                    <TableCell>
                      <Chip label={holder.role_id} size="small" />
                    </TableCell>
                    <TableCell>{holder.user_email}</TableCell>
                    <TableCell>{holder.department_name || "Organization-wide"}</TableCell>
                    <TableCell>{holder.is_primary ? "Yes" : "No"}</TableCell>
                    <TableCell>
                      {holder.active ? (
                        <Chip label="Active" size="small" color="success" />
                      ) : (
                        <Chip label="Inactive" size="small" color="default" />
                      )}
                    </TableCell>
                    <TableCell>
                      {new Date(holder.assigned_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="small"
                        onClick={() => handleToggleRoleHolder(holder.id, !holder.active)}
                        disabled={loading}
                      >
                        {holder.active ? "Deactivate" : "Activate"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </>
      )}

      {/* Add Role Holder Dialog */}
      <Dialog open={roleDialogOpen} onClose={() => setRoleDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Assign Organizational Role Holder</DialogTitle>
        <DialogContent>
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel>Role</InputLabel>
            <Select
              value={newRoleHolder.role_id}
              onChange={(e) => setNewRoleHolder({ ...newRoleHolder, role_id: e.target.value })}
            >
              <MenuItem value="finance_manager">Finance Manager</MenuItem>
              <MenuItem value="executive">Executive</MenuItem>
              <MenuItem value="hr_manager">HR Manager</MenuItem>
              <MenuItem value="legal_counsel">Legal Counsel</MenuItem>
              <MenuItem value="it_manager">IT Manager</MenuItem>
              <MenuItem value="operations_manager">Operations Manager</MenuItem>
              <MenuItem value="marketing_manager">Marketing Manager</MenuItem>
            </Select>
          </FormControl>

          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel>User</InputLabel>
            <Select
              value={newRoleHolder.user_id}
              onChange={(e) => setNewRoleHolder({ ...newRoleHolder, user_id: e.target.value })}
            >
              {potentialManagers.map(([id, email]) => (
                <MenuItem key={id} value={id}>
                  {email}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            fullWidth
            label="Notes"
            multiline
            rows={3}
            sx={{ mt: 2 }}
            value={newRoleHolder.notes}
            onChange={(e) => setNewRoleHolder({ ...newRoleHolder, notes: e.target.value })}
          />

          <FormControlLabel
            control={
              <Checkbox
                checked={newRoleHolder.is_primary}
                onChange={(e) =>
                  setNewRoleHolder({ ...newRoleHolder, is_primary: e.target.checked })
                }
              />
            }
            label="Primary role holder"
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRoleDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleAssignRoleHolder}
            variant="contained"
            disabled={!newRoleHolder.role_id || !newRoleHolder.user_id || loading}
          >
            {loading ? <CircularProgress size={24} /> : "Assign"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
