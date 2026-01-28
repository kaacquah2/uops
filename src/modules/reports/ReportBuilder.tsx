import { useState } from "react";
import { Play, Download, Save } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";

interface ReportResult {
  columns: string[];
  rows: any[][];
  row_count: number;
}

export default function ReportBuilder() {
  const { token } = useAuthStore();
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<ReportResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleExecute = async () => {
    if (!query.trim()) {
      alert("Please enter a SQL query");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const { invoke } = await import("@tauri-apps/api/tauri");
      const data = await invoke("execute_report_query", {
        query: query.trim(),
        token,
      });
      setResult(data as ReportResult);
    } catch (err) {
      console.error("Failed to execute query:", err);
      setError(String(err));
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      const { invoke } = await import("@tauri-apps/api/tauri");
      const csv = await invoke("export_report_to_csv", {
        query: query.trim(),
        token,
      });

      // Download CSV
      const blob = new Blob([csv as string], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `report_${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to export:", err);
      alert(`Export failed: ${err}`);
    }
  };

  const exampleQueries = [
    {
      name: "All Knowledge Items",
      query: "SELECT id, title, type, created_at FROM knowledge_items ORDER BY created_at DESC LIMIT 10",
    },
    {
      name: "Assets by Status",
      query: "SELECT status, COUNT(*) as count FROM assets GROUP BY status",
    },
    {
      name: "Incidents by Severity",
      query: "SELECT severity, COUNT(*) as count FROM incidents GROUP BY severity",
    },
    {
      name: "Recent Audit Logs",
      query: "SELECT action, resource, timestamp FROM audit_logs ORDER BY timestamp DESC LIMIT 20",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Report Builder
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Execute SQL queries and export results
        </p>
      </div>

      {/* Example Queries */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <h3 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
          Example Queries
        </h3>
        <div className="flex flex-wrap gap-2">
          {exampleQueries.map((example) => (
            <button
              key={example.name}
              onClick={() => setQuery(example.query)}
              className="px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-lg hover:bg-blue-200 dark:hover:bg-blue-800 text-sm"
            >
              {example.name}
            </button>
          ))}
        </div>
      </div>

      {/* Query Editor */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            SQL Query (SELECT only)
          </label>
          <textarea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white font-mono text-sm"
            rows={8}
            placeholder="SELECT * FROM knowledge_items LIMIT 10"
          />
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleExecute}
            disabled={loading || !query.trim()}
            className="flex items-center gap-2 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Play size={18} />
            {loading ? "Executing..." : "Execute"}
          </button>

          {result && (
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
            >
              <Download size={18} />
              Export CSV
            </button>
          )}
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <h3 className="font-medium text-red-900 dark:text-red-100 mb-2">
            Query Error
          </h3>
          <p className="text-sm text-red-800 dark:text-red-200 font-mono">
            {error}
          </p>
        </div>
      )}

      {/* Results Table */}
      {result && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <h3 className="font-semibold text-gray-900 dark:text-white">
              Results ({result.row_count} rows)
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  {result.columns.map((col) => (
                    <th
                      key={col}
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {result.rows.map((row, rowIdx) => (
                  <tr key={rowIdx}>
                    {row.map((cell, cellIdx) => (
                      <td
                        key={cellIdx}
                        className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white"
                      >
                        {cell === null
                          ? "-"
                          : typeof cell === "object"
                          ? JSON.stringify(cell)
                          : String(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
