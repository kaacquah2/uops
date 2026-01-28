import { useEffect, useState } from "react";
import { Plus, Building2, Users, ChevronDown, ChevronRight, Edit2, Trash2 } from "lucide-react";
import { organizationApi } from "../../lib/tauri";
import { useAuthStore } from "../../stores/authStore";
import { usePermission } from "../../hooks/usePermission";

interface Department {
  id: string;
  name: string;
  parent_id: string | null;
  manager_id: string | null;
  description: string | null;
  created_at: string;
  updated_at: string;
}

interface Team {
  id: string;
  name: string;
  department_id: string;
  lead_id: string | null;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export default function OrganizationTree() {
  const { token } = useAuthStore();
  const { isAdmin } = usePermission();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [expandedDepts, setExpandedDepts] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [showCreateDeptModal, setShowCreateDeptModal] = useState(false);
  const [showCreateTeamModal, setShowCreateTeamModal] = useState(false);
  const [selectedDeptForTeam, setSelectedDeptForTeam] = useState<string | null>(null);

  const [deptFormData, setDeptFormData] = useState({
    name: "",
    parentId: null as string | null,
    managerId: null as string | null,
    description: "",
  });

  const [teamFormData, setTeamFormData] = useState({
    name: "",
    departmentId: "",
    leadId: null as string | null,
    description: "",
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [deptsData, teamsData] = await Promise.all([
        organizationApi.getDepartments(token!),
        organizationApi.getTeams(null, token!),
      ]);
      setDepartments(deptsData as Department[]);
      setTeams(teamsData as Team[]);
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDepartment = async () => {
    try {
      await organizationApi.createDepartment(
        deptFormData.name,
        deptFormData.parentId,
        deptFormData.managerId,
        deptFormData.description || null,
        token!
      );
      await loadData();
      setShowCreateDeptModal(false);
      resetDeptForm();
    } catch (error) {
      console.error("Failed to create department:", error);
      alert(`Error: ${error}`);
    }
  };

  const handleCreateTeam = async () => {
    try {
      await organizationApi.createTeam(
        teamFormData.name,
        teamFormData.departmentId,
        teamFormData.leadId,
        teamFormData.description || null,
        token!
      );
      await loadData();
      setShowCreateTeamModal(false);
      resetTeamForm();
    } catch (error) {
      console.error("Failed to create team:", error);
      alert(`Error: ${error}`);
    }
  };

  const handleDeleteDepartment = async (deptId: string) => {
    if (!confirm("Are you sure? This will delete all teams in this department.")) return;
    try {
      await organizationApi.deleteDepartment(deptId, token!);
      await loadData();
    } catch (error) {
      console.error("Failed to delete department:", error);
      alert(`Error: ${error}`);
    }
  };

  const handleDeleteTeam = async (teamId: string) => {
    if (!confirm("Are you sure you want to delete this team?")) return;
    try {
      await organizationApi.deleteTeam(teamId, token!);
      await loadData();
    } catch (error) {
      console.error("Failed to delete team:", error);
      alert(`Error: ${error}`);
    }
  };

  const resetDeptForm = () => {
    setDeptFormData({
      name: "",
      parentId: null,
      managerId: null,
      description: "",
    });
  };

  const resetTeamForm = () => {
    setTeamFormData({
      name: "",
      departmentId: "",
      leadId: null,
      description: "",
    });
  };

  const toggleDepartment = (deptId: string) => {
    setExpandedDepts((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(deptId)) {
        newSet.delete(deptId);
      } else {
        newSet.add(deptId);
      }
      return newSet;
    });
  };

  const openTeamModal = (deptId: string) => {
    setSelectedDeptForTeam(deptId);
    setTeamFormData({ ...teamFormData, departmentId: deptId });
    setShowCreateTeamModal(true);
  };

  const buildDepartmentTree = () => {
    const deptMap = new Map(departments.map((d) => [d.id, d]));
    const roots: Department[] = [];
    const children = new Map<string, Department[]>();

    departments.forEach((dept) => {
      if (!dept.parent_id) {
        roots.push(dept);
      } else {
        if (!children.has(dept.parent_id)) {
          children.set(dept.parent_id, []);
        }
        children.get(dept.parent_id)!.push(dept);
      }
    });

    const renderDepartment = (dept: Department, level: number = 0): JSX.Element => {
      const isExpanded = expandedDepts.has(dept.id);
      const childDepts = children.get(dept.id) || [];
      const deptTeams = teams.filter((t) => t.department_id === dept.id);

      return (
        <div key={dept.id} style={{ marginLeft: `${level * 24}px` }}>
          <div className="flex items-center gap-2 py-2 px-3 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
            <button onClick={() => toggleDepartment(dept.id)} className="p-1">
              {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </button>
            <Building2 size={18} className="text-blue-500" />
            <span className="flex-1 font-medium text-gray-900 dark:text-white">
              {dept.name}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => openTeamModal(dept.id)}
                className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"
                title="Add Team"
              >
                <Plus size={16} className="text-green-500" />
              </button>
              <button
                onClick={() => handleDeleteDepartment(dept.id)}
                className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"
                title="Delete"
              >
                <Trash2 size={16} className="text-red-500" />
              </button>
            </div>
          </div>

          {isExpanded && (
            <div>
              {/* Render teams */}
              {deptTeams.map((team) => (
                <div
                  key={team.id}
                  className="flex items-center gap-2 py-2 px-3 ml-6 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg"
                >
                  <Users size={16} className="text-green-500" />
                  <span className="flex-1 text-gray-700 dark:text-gray-300">{team.name}</span>
                  <button
                    onClick={() => handleDeleteTeam(team.id)}
                    className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"
                    title="Delete"
                  >
                    <Trash2 size={14} className="text-red-500" />
                  </button>
                </div>
              ))}

              {/* Render child departments */}
              {childDepts.map((childDept) => renderDepartment(childDept, level + 1))}
            </div>
          )}
        </div>
      );
    };

    return roots.map((root) => renderDepartment(root));
  };

  if (!isAdmin()) {
    return (
      <div className="text-center py-12">
        <Building2 className="mx-auto h-12 w-12 text-gray-400" />
        <h2 className="mt-4 text-lg font-medium text-gray-900 dark:text-white">
          Access Denied
        </h2>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          You don't have permission to manage the organization.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Organization Structure
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage departments and teams
          </p>
        </div>
        <button
          onClick={() => {
            resetDeptForm();
            setShowCreateDeptModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600"
        >
          <Plus size={20} />
          Add Department
        </button>
      </div>

      {/* Organization Tree */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        {departments.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            No departments yet. Create one to get started.
          </div>
        ) : (
          <div className="space-y-1">{buildDepartmentTree()}</div>
        )}
      </div>

      {/* Create Department Modal */}
      {showCreateDeptModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
              Create Department
            </h2>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Department Name *
                </label>
                <input
                  type="text"
                  value={deptFormData.name}
                  onChange={(e) =>
                    setDeptFormData({ ...deptFormData, name: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="e.g., Engineering"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Parent Department
                </label>
                <select
                  value={deptFormData.parentId || ""}
                  onChange={(e) =>
                    setDeptFormData({
                      ...deptFormData,
                      parentId: e.target.value || null,
                    })
                  }
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">None (Top Level)</option>
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Description
                </label>
                <textarea
                  value={deptFormData.description}
                  onChange={(e) =>
                    setDeptFormData({ ...deptFormData, description: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  rows={2}
                  placeholder="Optional description"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowCreateDeptModal(false);
                  resetDeptForm();
                }}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateDepartment}
                className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Team Modal */}
      {showCreateTeamModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
              Create Team
            </h2>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Team Name *
                </label>
                <input
                  type="text"
                  value={teamFormData.name}
                  onChange={(e) =>
                    setTeamFormData({ ...teamFormData, name: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="e.g., Frontend Team"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Description
                </label>
                <textarea
                  value={teamFormData.description}
                  onChange={(e) =>
                    setTeamFormData({ ...teamFormData, description: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  rows={2}
                  placeholder="Optional description"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowCreateTeamModal(false);
                  resetTeamForm();
                }}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateTeam}
                className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
