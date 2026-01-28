import { useState, useEffect } from "react";
import { invoke } from "../../lib/tauriSafe";
import { useAuthStore } from "../../stores/authStore";
import { Shield, Plus, Edit2, Trash2, AlertCircle, Check } from "lucide-react";

interface ApprovalRule {
  id: string;
  rule_name: string;
  rule_type: string;
  entity_type: string;
  conditions: string;
  priority: number;
  active: boolean;
  created_at: string;
}

export default function ApprovalRulesManager() {
  const { token } = useAuthStore();
  const [rules, setRules] = useState<ApprovalRule[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [newRule, setNewRule] = useState({
    ruleName: "",
    ruleType: "auto_approve",
    entityType: "password_reset",
    conditions: "{}",
    priority: 50,
  });

  useEffect(() => {
    loadRules();
  }, []);

  const loadRules = async () => {
    setLoading(true);
    try {
      const data = await invoke<ApprovalRule[]>("get_approval_rules", {
        token,
        entityType: null,
      });
      setRules(data);
    } catch (err: any) {
      setError(err?.toString() || "Failed to load rules");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await invoke("create_approval_rule", {
        adminToken: token,
        ruleName: newRule.ruleName,
        ruleType: newRule.ruleType,
        entityType: newRule.entityType,
        conditions: newRule.conditions,
        priority: newRule.priority,
      });

      setSuccess("Approval rule created successfully!");
      setShowCreateForm(false);
      setNewRule({
        ruleName: "",
        ruleType: "auto_approve",
        entityType: "password_reset",
        conditions: "{}",
        priority: 50,
      });
      loadRules();
    } catch (err: any) {
      setError(err?.toString() || "Failed to create rule");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (ruleId: string, currentActive: boolean) => {
    try {
      await invoke("update_approval_rule", {
        adminToken: token,
        ruleId,
        ruleName: null,
        conditions: null,
        priority: null,
        active: !currentActive,
      });
      loadRules();
    } catch (err: any) {
      setError(err?.toString() || "Failed to update rule");
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    if (!confirm("Are you sure you want to delete this rule?")) return;

    try {
      await invoke("delete_approval_rule", {
        adminToken: token,
        ruleId,
      });
      setSuccess("Rule deleted successfully");
      loadRules();
    } catch (err: any) {
      setError(err?.toString() || "Failed to delete rule");
    }
  };

  const ruleTypes = [
    { value: "auto_approve", label: "Auto Approve" },
    { value: "require_manager", label: "Require Manager" },
    { value: "require_department_head", label: "Require Department Head" },
    { value: "require_admin", label: "Require Admin" },
  ];

  const entityTypes = [
    { value: "password_reset", label: "Password Reset" },
    { value: "account_creation", label: "Account Creation" },
    { value: "leave_request", label: "Leave Request" },
    { value: "expense", label: "Expense Report" },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Shield size={28} />
            Approval Rules
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Configure automated approval workflows
          </p>
        </div>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors"
        >
          <Plus size={20} />
          Create Rule
        </button>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded">
          {success}
        </div>
      )}

      {showCreateForm && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
            Create Approval Rule
          </h2>

          <form onSubmit={handleCreateRule} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Rule Name *
              </label>
              <input
                type="text"
                value={newRule.ruleName}
                onChange={(e) =>
                  setNewRule({ ...newRule, ruleName: e.target.value })
                }
                required
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-white"
                placeholder="e.g., Auto-approve IT password resets"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Rule Type *
                </label>
                <select
                  value={newRule.ruleType}
                  onChange={(e) =>
                    setNewRule({ ...newRule, ruleType: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-white"
                >
                  {ruleTypes.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Entity Type *
                </label>
                <select
                  value={newRule.entityType}
                  onChange={(e) =>
                    setNewRule({ ...newRule, entityType: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-white"
                >
                  {entityTypes.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Conditions (JSON) *
              </label>
              <textarea
                value={newRule.conditions}
                onChange={(e) =>
                  setNewRule({ ...newRule, conditions: e.target.value })
                }
                rows={4}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-white font-mono text-sm"
                placeholder='{"department": "IT"}'
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Examples: {'{}'} (match all), {'{"department": "IT"}'}, {'{"amount_less_than": 1000}'}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Priority (0-100) *
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={newRule.priority}
                onChange={(e) =>
                  setNewRule({ ...newRule, priority: parseInt(e.target.value) })
                }
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-gray-700 dark:text-white"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Higher priority rules are evaluated first
              </p>
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-2 px-4 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                {loading ? "Creating..." : "Create Rule"}
              </button>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-900">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Rule Name
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Type
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Entity
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Priority
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {rules.map((rule) => (
              <tr key={rule.id}>
                <td className="px-6 py-4">
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {rule.rule_name}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                  {rule.rule_type.replace("_", " ")}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                  {rule.entity_type.replace("_", " ")}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                    {rule.priority}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <button
                    onClick={() => handleToggleActive(rule.id, rule.active)}
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded text-xs font-medium transition-colors ${
                      rule.active
                        ? "bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-900 dark:text-green-200"
                        : "bg-gray-100 text-gray-800 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300"
                    }`}
                  >
                    {rule.active ? (
                      <>
                        <Check size={12} /> Active
                      </>
                    ) : (
                      "Inactive"
                    )}
                  </button>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <button
                    onClick={() => handleDeleteRule(rule.id)}
                    className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rules.length === 0 && (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            No approval rules configured
          </div>
        )}
      </div>

      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 p-4 rounded">
        <h3 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
          How Approval Rules Work
        </h3>
        <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
          <li>• Rules are evaluated in order of priority (highest first)</li>
          <li>• First matching rule determines the action</li>
          <li>• Empty conditions {'{}'} matches all requests</li>
          <li>• Auto-approve rules bypass admin review</li>
          <li>• Manager rules route to user's assigned manager</li>
        </ul>
      </div>
    </div>
  );
}
