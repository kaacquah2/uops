import { useEffect, useState } from "react";
import { complianceApi } from "../../lib/tauri";
import { FileText, Plus } from "lucide-react";

interface Contract {
  id: string;
  name: string;
  parties: string;
  start_date: string;
  end_date: string | null;
  status: string;
}

export default function CompliancePage() {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadContracts();
  }, []);

  const loadContracts = async () => {
    try {
      const data = await complianceApi.getContracts();
      setContracts(data as Contract[]);
    } catch (error) {
      console.error("Failed to load contracts:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-full"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Compliance & Contracts</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Manage contracts and compliance requirements</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors">
          <Plus size={20} />
          New Contract
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {contracts.map((contract) => (
          <div key={contract.id} className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-start justify-between mb-4">
              <FileText className="text-primary-500" size={24} />
              <span className={`text-xs px-2 py-1 rounded ${contract.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                {contract.status}
              </span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{contract.name}</h3>
            <div className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
              <p>Parties: {contract.parties}</p>
              <p>Start: {new Date(contract.start_date).toLocaleDateString()}</p>
              {contract.end_date && <p>End: {new Date(contract.end_date).toLocaleDateString()}</p>}
            </div>
          </div>
        ))}
      </div>

      {contracts.length === 0 && (
        <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow">
          <FileText className="mx-auto text-gray-400 mb-4" size={48} />
          <p className="text-gray-600 dark:text-gray-400">No contracts yet. Add your first one!</p>
        </div>
      )}
    </div>
  );
}
