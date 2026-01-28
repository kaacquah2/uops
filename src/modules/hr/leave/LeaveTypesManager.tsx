import { useEffect, useState } from "react";
import { Plus, Edit2, XCircle, Save, Calendar, Palette } from "lucide-react";
import { useAuthStore } from "../../../stores/authStore";
import { invoke } from "../../../lib/tauriSafe";
import { toast } from "../../../lib/toast";
import { ProtectedButton } from "../../../components/auth/ProtectedRoute";

interface LeaveType {
  id: string;
  name: string;
  code: string;
  is_paid: boolean;
  requires_documents: boolean;
  max_days_per_year: number | null;
  carryover_max_days: number;
  approval_flow_json: string;
  description: string | null;
  color: string;
  icon: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

const DEFAULT_COLORS = [
  "#10B981", "#EF4444", "#6B7280", "#8B5CF6", "#F59E0B",
  "#EC4899", "#3B82F6", "#6366F1", "#14B8A6", "#A855F7"
];

export default function LeaveTypesManager() {
  const { token } = useAuthStore();
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingType, setEditingType] = useState<LeaveType | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    is_paid: true,
    requires_documents: false,
    max_days_per_year: "",
    carryover_max_days: "0",
    approval_flow: ["MANAGER", "HR", "FINANCE", "OPERATIONS"],
    description: "",
    color: "#3B82F6",
    icon: "calendar",
  });

  useEffect(() => {
    loadLeaveTypes();
  }, []);

  const loadLeaveTypes = async () => {
    if (!token) return;
    try {
      const data = await invoke("get_leave_types", { token });
      setLeaveTypes(data as LeaveType[]);
    } catch (error) {
      console.error("Failed to load leave types:", error);
      toast.error("Failed to load leave types");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (type?: LeaveType) => {
    if (type) {
      setEditingType(type);
      const flow = JSON.parse(type.approval_flow_json || "[]");
      setFormData({
        name: type.name,
        code: type.code,
        is_paid: type.is_paid,
        requires_documents: type.requires_documents,
        max_days_per_year: type.max_days_per_year?.toString() || "",
        carryover_max_days: type.carryover_max_days.toString(),
        approval_flow: flow,
        description: type.description || "",
        color: type.color,
        icon: type.icon,
      });
    } else {
      setEditingType(null);
      setFormData({
        name: "",
        code: "",
        is_paid: true,
        requires_documents: false,
        max_days_per_year: "",
        carryover_max_days: "0",
        approval_flow: ["MANAGER", "HR", "FINANCE", "OPERATIONS"],
        description: "",
        color: "#3B82F6",
        icon: "calendar",
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      const payload = {
        name: formData.name,
        code: formData.code.toUpperCase(),
        isPaid: formData.is_paid,
        requiresDocuments: formData.requires_documents,
        maxDaysPerYear: formData.max_days_per_year ? parseFloat(formData.max_days_per_year) : null,
        carryoverMaxDays: parseFloat(formData.carryover_max_days),
        approvalFlowJson: JSON.stringify(formData.approval_flow),
        description: formData.description || null,
        color: formData.color,
        icon: formData.icon,
        token,
      };

      if (editingType) {
        await toast.promise(
          invoke("update_leave_type", {
            leaveTypeId: editingType.id,
            ...payload,
          }),
          {
            pending: "Updating leave type...",
            success: "Leave type updated successfully!",
            error: "Failed to update leave type",
          }
        );
      } else {
        await toast.promise(invoke("create_leave_type", payload), {
          pending: "Creating leave type...",
          success: "Leave type created successfully!",
          error: "Failed to create leave type",
        });
      }

      setShowModal(false);
      loadLeaveTypes();
    } catch (error) {
      console.error("Failed to save leave type:", error);
    }
  };

  const handleDeactivate = async (typeId: string) => {
    if (!token) return;
    if (!confirm("Are you sure you want to deactivate this leave type?")) return;

    try {
      await toast.promise(
        invoke("deactivate_leave_type", { leaveTypeId: typeId, token }),
        {
          pending: "Deactivating leave type...",
          success: "Leave type deactivated!",
          error: "Failed to deactivate leave type",
        }
      );
      loadLeaveTypes();
    } catch (error) {
      console.error("Failed to deactivate leave type:", error);
    }
  };

  const toggleApprovalStage = (stage: string) => {
    setFormData(prev => ({
      ...prev,
      approval_flow: prev.approval_flow.includes(stage)
        ? prev.approval_flow.filter(s => s !== stage)
        : [...prev.approval_flow, stage],
    }));
  };

  if (loading) {
    return <div className="p-6 text-center">Loading leave types...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Leave Types Configuration
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Configure and manage leave types for your organization
          </p>
        </div>
        <ProtectedButton permission="hr:leave:admin" onClick={() => handleOpenModal()}>
          <Plus className="mr-2" size={16} />
          Add Leave Type
        </ProtectedButton>
      </div>

      {/* Leave Types Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {leaveTypes.map((type) => (
          <div
            key={type.id}
            className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border-l-4"
            style={{ borderLeftColor: type.color }}
          >
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center mr-3"
                  style={{ backgroundColor: type.color + "20" }}
                >
                  <Calendar size={20} style={{ color: type.color }} />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    {type.name}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {type.code}
                  </p>
                </div>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => handleOpenModal(type)}
                  className="text-blue-600 hover:text-blue-700"
                >
                  <Edit2 size={16} />
                </button>
                <button
                  onClick={() => handleDeactivate(type.id)}
                  className="text-red-600 hover:text-red-700"
                >
                  <XCircle size={16} />
                </button>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-gray-600 dark:text-gray-400">Type:</span>
                <span className={type.is_paid ? "text-green-600" : "text-gray-600"}>
                  {type.is_paid ? "Paid" : "Unpaid"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600 dark:text-gray-400">Max Days:</span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {type.max_days_per_year || "Unlimited"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600 dark:text-gray-400">Carryover:</span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {type.carryover_max_days} days
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600 dark:text-gray-400">Requires Docs:</span>
                <span className={type.requires_documents ? "text-yellow-600" : "text-gray-600"}>
                  {type.requires_documents ? "Yes" : "No"}
                </span>
              </div>
            </div>

            {type.description && (
              <p className="mt-3 text-xs text-gray-500 dark:text-gray-400 italic">
                {type.description}
              </p>
            )}

            <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
              <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">
                Approval Flow:
              </p>
              <div className="flex flex-wrap gap-1">
                {JSON.parse(type.approval_flow_json || "[]").map((stage: string) => (
                  <span
                    key={stage}
                    className="px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded"
                  >
                    {stage}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                {editingType ? "Edit Leave Type" : "Create Leave Type"}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Leave Type Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Code *
                  </label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                    placeholder="ANNUAL"
                    required
                    disabled={!!editingType}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Max Days Per Year
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={formData.max_days_per_year}
                    onChange={(e) => setFormData({ ...formData, max_days_per_year: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                    placeholder="Leave empty for unlimited"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Carryover Max Days
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={formData.carryover_max_days}
                    onChange={(e) => setFormData({ ...formData, carryover_max_days: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.is_paid}
                    onChange={(e) => setFormData({ ...formData, is_paid: e.target.checked })}
                    className="mr-2"
                  />
                  <label className="text-sm text-gray-700 dark:text-gray-300">
                    Paid Leave
                  </label>
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.requires_documents}
                    onChange={(e) => setFormData({ ...formData, requires_documents: e.target.checked })}
                    className="mr-2"
                  />
                  <label className="text-sm text-gray-700 dark:text-gray-300">
                    Requires Documents
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Color
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="color"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="w-16 h-10 border rounded cursor-pointer"
                  />
                  <div className="flex flex-wrap gap-2">
                    {DEFAULT_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setFormData({ ...formData, color })}
                        className="w-8 h-8 rounded border-2 border-gray-300 hover:border-gray-500"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Approval Flow *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {["MANAGER", "HR", "FINANCE", "OPERATIONS"].map((stage) => (
                    <div key={stage} className="flex items-center">
                      <input
                        type="checkbox"
                        checked={formData.approval_flow.includes(stage)}
                        onChange={() => toggleApprovalStage(stage)}
                        className="mr-2"
                      />
                      <label className="text-sm text-gray-700 dark:text-gray-300">
                        {stage}
                      </label>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Select the approval stages required for this leave type
                </p>
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
                >
                  <Save size={16} className="mr-2" />
                  {editingType ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
