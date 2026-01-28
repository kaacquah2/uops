import { useEffect, useState } from "react";
import { governanceApi } from "../../lib/tauri";
import { Shield, Plus } from "lucide-react";

interface Classification {
  id: string;
  file_path: string;
  sensitivity: string;
  tags: string | null;
  scanned_at: string;
}

export default function GovernancePage() {
  const [classifications, setClassifications] = useState<Classification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadClassifications();
  }, []);

  const loadClassifications = async () => {
    try {
      const data = await governanceApi.getClassifications();
      setClassifications(data as Classification[]);
    } catch (error) {
      console.error("Failed to load classifications:", error);
    } finally {
      setLoading(false);
    }
  };

  const getSensitivityColor = (sensitivity: string) => {
    const colors: Record<string, string> = {
      confidential: 'bg-red-100 text-red-700',
      internal: 'bg-yellow-100 text-yellow-700',
      public: 'bg-green-100 text-green-700',
    };
    return colors[sensitivity] || 'bg-gray-100 text-gray-700';
  };

  if (loading) {
    return <div className="flex items-center justify-center h-full"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Data Governance</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Classify and protect sensitive data</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors">
          <Plus size={20} />
          Scan Files
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {classifications.map((classification) => (
          <div key={classification.id} className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-start justify-between mb-4">
              <Shield className="text-primary-500" size={24} />
              <span className={`text-xs px-2 py-1 rounded ${getSensitivityColor(classification.sensitivity)}`}>
                {classification.sensitivity}
              </span>
            </div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2 truncate">{classification.file_path}</h3>
            <div className="text-xs text-gray-500">Scanned: {new Date(classification.scanned_at).toLocaleString()}</div>
            {classification.tags && (
              <div className="mt-3 flex flex-wrap gap-2">
                {classification.tags.split(",").map((tag) => (
                  <span key={tag} className="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded">
                    {tag.trim()}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {classifications.length === 0 && (
        <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow">
          <Shield className="mx-auto text-gray-400 mb-4" size={48} />
          <p className="text-gray-600 dark:text-gray-400">No classified files yet. Start scanning!</p>
        </div>
      )}
    </div>
  );
}
