import { Trash2, Download, X } from "lucide-react";
import { ProtectedButton } from "./auth/ProtectedRoute";

interface BulkActionBarProps {
  selectedCount: number;
  onDelete: () => void;
  onExport: () => void;
  onClear: () => void;
  entityType: string;
}

export default function BulkActionBar({
  selectedCount,
  onDelete,
  onExport,
  onClear,
  entityType,
}: BulkActionBarProps) {
  if (selectedCount === 0) return null;

  return (
    <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 px-6 py-3 flex items-center gap-4 z-50">
      <span className="text-sm font-medium text-gray-900 dark:text-white">
        {selectedCount} selected
      </span>

      <div className="flex gap-2">
        <ProtectedButton
          permission={`${entityType}:*:delete`}
          onClick={onDelete}
          className="flex items-center gap-2 px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 text-sm"
        >
          <Trash2 size={16} />
          Delete
        </ProtectedButton>

        <button
          onClick={onExport}
          className="flex items-center gap-2 px-3 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 text-sm"
        >
          <Download size={16} />
          Export CSV
        </button>

        <button
          onClick={onClear}
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
          title="Clear selection"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
