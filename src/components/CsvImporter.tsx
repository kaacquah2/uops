import { useState } from "react";
import { Upload, FileText, CheckCircle, AlertCircle } from "lucide-react";
import { bulkApi } from "../lib/tauri";
import { useAuthStore } from "../stores/authStore";

interface CsvImporterProps {
  entityType: string;
  onComplete: () => void;
  onClose: () => void;
}

export default function CsvImporter({
  entityType,
  onComplete,
  onClose,
}: CsvImporterProps) {
  const { token } = useAuthStore();
  const [csvData, setCsvData] = useState("");
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setCsvData(event.target?.result as string);
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    if (!csvData.trim()) {
      alert("Please upload a CSV file first");
      return;
    }

    setImporting(true);
    try {
      const importResult = await bulkApi.importFromCsv(
        entityType,
        csvData,
        token!
      );
      setResult(importResult);
      
      if ((importResult as any).imported > 0) {
        onComplete();
      }
    } catch (error) {
      console.error("Failed to import CSV:", error);
      alert(`Import failed: ${error}`);
    } finally {
      setImporting(false);
    }
  };

  const getTemplateFormat = () => {
    switch (entityType) {
      case "knowledge":
        return "Title,Content,Type,Tags\n\"Example Title\",\"Example content\",\"article\",\"tag1,tag2\"";
      case "assets":
        return "Name,Type,Serial,Location,Status\n\"Laptop\",\"equipment\",\"SN12345\",\"Office A\",\"active\"";
      default:
        return "No template available";
    }
  };

  const downloadTemplate = () => {
    const template = getTemplateFormat();
    const blob = new Blob([template], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${entityType}_template.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full p-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
          Import from CSV
        </h2>

        {!result ? (
          <>
            <div className="space-y-4 mb-6">
              {/* Template Download */}
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <p className="text-sm text-blue-800 dark:text-blue-200 mb-2">
                  Need a template? Download the CSV template to see the required format.
                </p>
                <button
                  onClick={downloadTemplate}
                  className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 underline"
                >
                  Download Template
                </button>
              </div>

              {/* File Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Upload CSV File
                </label>
                <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center">
                  <input
                    type="file"
                    accept=".csv"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="csv-upload"
                  />
                  <label
                    htmlFor="csv-upload"
                    className="cursor-pointer flex flex-col items-center gap-2"
                  >
                    <Upload size={32} className="text-gray-400" />
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      Click to upload CSV file
                    </span>
                  </label>
                </div>
              </div>

              {/* Preview */}
              {csvData && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Preview
                  </label>
                  <textarea
                    value={csvData.split("\n").slice(0, 5).join("\n")}
                    readOnly
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white font-mono text-sm"
                    rows={5}
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Showing first 5 lines. Total rows: {csvData.split("\n").length - 1}
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                Cancel
              </button>
              <button
                onClick={handleImport}
                disabled={!csvData || importing}
                className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {importing ? "Importing..." : "Import"}
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Import Results */}
            <div className="space-y-4 mb-6">
              <div className="flex items-center gap-3">
                {(result as any).imported > 0 ? (
                  <CheckCircle size={32} className="text-green-500" />
                ) : (
                  <AlertCircle size={32} className="text-red-500" />
                )}
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    Import Complete
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {(result as any).imported} of {(result as any).total_rows} rows imported successfully
                  </p>
                </div>
              </div>

              {(result as any).skipped > 0 && (
                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                  <p className="text-sm text-yellow-800 dark:text-yellow-200 mb-2">
                    {(result as any).skipped} rows were skipped
                  </p>
                  {(result as any).errors.length > 0 && (
                    <div className="mt-2 max-h-32 overflow-y-auto">
                      <p className="text-xs font-medium text-yellow-800 dark:text-yellow-200 mb-1">
                        Errors:
                      </p>
                      <ul className="text-xs text-yellow-700 dark:text-yellow-300 space-y-1">
                        {(result as any).errors.slice(0, 10).map((error: string, idx: number) => (
                          <li key={idx}>• {error}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => {
                  setResult(null);
                  setCsvData("");
                  onClose();
                }}
                className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600"
              >
                Done
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
