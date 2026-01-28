import { useEffect, useState } from "react";
import { Plus, FileText, Calendar, DollarSign, Trash2 } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { legalApi } from "../../lib/tauri";
import { toast } from "../../lib/toast";
import { usePermission } from "../../hooks/usePermission";
import { ProtectedButton } from "../../components/auth/ProtectedRoute";

interface Contract {
  id: string;
  contract_number: string;
  title: string;
  contract_type: string;
  party_name: string;
  start_date: string;
  end_date: string | null;
  value: number | null;
  currency: string;
  status: string;
  document_url: string | null;
  created_by: string;
  reviewed_by: string | null;
  signed_at: string | null;
  created_at: string;
}

export default function Contracts() {
  const { token } = useAuthStore();
  const { hasPermission } = usePermission();
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newContract, setNewContract] = useState({
    title: "",
    contractType: "service",
    partyName: "",
    startDate: "",
    endDate: "",
    value: "",
    currency: "USD",
    documentUrl: "",
  });

  useEffect(() => {
    loadContracts();
  }, []);

  const loadContracts = async () => {
    if (!token) return;
    try {
      const data = await legalApi.getContracts(token);
      setContracts(data as Contract[]);
    } catch (error) {
      console.error("Failed to load contracts:", error);
      toast.error("Failed to load contracts");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      await toast.promise(
        legalApi.createContract(
          token,
          newContract.title,
          newContract.contractType,
          newContract.partyName,
          newContract.startDate,
          newContract.endDate || null,
          newContract.value ? parseFloat(newContract.value) : null,
          newContract.currency || "USD",
          newContract.documentUrl || null
        ),
        {
          pending: "Creating contract...",
          success: "Contract created successfully!",
          error: "Failed to create contract",
        }
      );
      setShowModal(false);
      setNewContract({
        title: "",
        contractType: "service",
        partyName: "",
        startDate: "",
        endDate: "",
        value: "",
        currency: "USD",
        documentUrl: "",
      });
      loadContracts();
    } catch (error) {
      console.error("Failed to create contract:", error);
    }
  };

  const handleStatusChange = async (contractId: string, status: string) => {
    if (!token) return;
    try {
      await toast.promise(
        legalApi.updateContractStatus(token, contractId, status),
        {
          pending: "Updating status...",
          success: `Contract marked as ${status}!`,
          error: "Failed to update status",
        }
      );
      loadContracts();
    } catch (error) {
      console.error("Failed to update status:", error);
    }
  };

  const handleDelete = async (contractId: string) => {
    if (!token) return;
    if (!confirm("Are you sure you want to delete this contract?")) return;

    try {
      await toast.promise(legalApi.deleteContract(token, contractId), {
        pending: "Deleting contract...",
        success: "Contract deleted!",
        error: "Failed to delete contract",
      });
      loadContracts();
    } catch (error) {
      console.error("Failed to delete:", error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "text-green-600 bg-green-100 dark:bg-green-900/20 dark:text-green-400";
      case "expired":
      case "terminated":
        return "text-red-600 bg-red-100 dark:bg-red-900/20 dark:text-red-400";
      case "review":
        return "text-yellow-600 bg-yellow-100 dark:bg-yellow-900/20 dark:text-yellow-400";
      default:
        return "text-gray-600 bg-gray-100 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Contracts
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage legal contracts and agreements
          </p>
        </div>
        <ProtectedButton
          permission="legal:contracts:write"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
        >
          <Plus size={20} className="mr-2" />
          New Contract
        </ProtectedButton>
      </div>

      {/* Contracts Grid */}
      <div className="grid gap-4">
        {contracts.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow">
            <FileText size={48} className="mx-auto text-gray-400 mb-3" />
            <p className="text-gray-600 dark:text-gray-400">No contracts yet</p>
          </div>
        ) : (
          contracts.map((contract) => (
            <div
              key={contract.id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow p-6"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <FileText className="text-blue-500" size={24} />
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {contract.title}
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {contract.contract_number}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Party
                      </p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {contract.party_name}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Type
                      </p>
                      <p className="font-medium text-gray-900 dark:text-white capitalize">
                        {contract.contract_type}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Period
                      </p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {new Date(contract.start_date).toLocaleDateString()} -{" "}
                        {contract.end_date
                          ? new Date(contract.end_date).toLocaleDateString()
                          : "Ongoing"}
                      </p>
                    </div>
                    {contract.value && (
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Value
                        </p>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {contract.currency} {contract.value.toLocaleString()}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span
                    className={`px-3 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                      contract.status
                    )}`}
                  >
                    {contract.status}
                  </span>
                  <div className="flex gap-2 mt-2">
                    {contract.status === "draft" && (
                      <button
                        onClick={() => handleStatusChange(contract.id, "review")}
                        className="text-sm px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
                      >
                        Submit for Review
                      </button>
                    )}
                    {contract.status === "review" && hasPermission("legal:contracts:approve") && (
                      <button
                        onClick={() => handleStatusChange(contract.id, "active")}
                        className="text-sm px-3 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors"
                      >
                        Activate
                      </button>
                    )}
                    {contract.status === "active" && (
                      <button
                        onClick={() =>
                          handleStatusChange(contract.id, "terminated")
                        }
                        className="text-sm px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors"
                      >
                        Terminate
                      </button>
                    )}
                    <ProtectedButton
                      permission="legal:contracts:delete"
                      onClick={() => handleDelete(contract.id)}
                      className="text-sm px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors"
                    >
                      <Trash2 size={14} />
                    </ProtectedButton>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Contract Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                Create New Contract
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Contract Title *
                    </label>
                    <input
                      type="text"
                      value={newContract.title}
                      onChange={(e) =>
                        setNewContract({ ...newContract, title: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Type *
                    </label>
                    <select
                      value={newContract.contractType}
                      onChange={(e) =>
                        setNewContract({
                          ...newContract,
                          contractType: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value="service">Service Agreement</option>
                      <option value="employment">Employment Contract</option>
                      <option value="nda">NDA</option>
                      <option value="vendor">Vendor Agreement</option>
                      <option value="partnership">Partnership Agreement</option>
                      <option value="lease">Lease Agreement</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Party Name *
                    </label>
                    <input
                      type="text"
                      value={newContract.partyName}
                      onChange={(e) =>
                        setNewContract({ ...newContract, partyName: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Start Date *
                    </label>
                    <input
                      type="date"
                      value={newContract.startDate}
                      onChange={(e) =>
                        setNewContract({ ...newContract, startDate: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      End Date
                    </label>
                    <input
                      type="date"
                      value={newContract.endDate}
                      onChange={(e) =>
                        setNewContract({ ...newContract, endDate: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Value
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={newContract.value}
                      onChange={(e) =>
                        setNewContract({ ...newContract, value: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Currency
                    </label>
                    <select
                      value={newContract.currency}
                      onChange={(e) =>
                        setNewContract({ ...newContract, currency: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                      <option value="GBP">GBP</option>
                      <option value="CAD">CAD</option>
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Document URL
                    </label>
                    <input
                      type="url"
                      value={newContract.documentUrl}
                      onChange={(e) =>
                        setNewContract({ ...newContract, documentUrl: e.target.value })
                      }
                      placeholder="https://..."
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
                  >
                    Create Contract
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
