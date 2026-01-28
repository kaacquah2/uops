import { useState } from "react";
import { Upload, File, X, Download, Trash2, CheckCircle } from "lucide-react";
import { useAuthStore } from "../../../stores/authStore";
import { invoke } from "../../../lib/tauriSafe";
import { toast } from "../../../lib/toast";
import { format, parseISO } from "date-fns";

interface LeaveDocument {
  id: string;
  leave_request_id: string;
  document_type: string;
  file_path: string;
  file_name: string;
  file_size: number | null;
  mime_type: string | null;
  uploaded_at: string;
  uploaded_by: string;
}

interface DocumentUploadProps {
  leaveRequestId: string;
  documentRequired: boolean;
  onUploadComplete?: () => void;
}

export default function DocumentUpload({
  leaveRequestId,
  documentRequired,
  onUploadComplete,
}: DocumentUploadProps) {
  const { token } = useAuthStore();
  const [documents, setDocuments] = useState<LeaveDocument[]>([]);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState("medical_certificate");
  const [loading, setLoading] = useState(false);

  const loadDocuments = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await invoke("get_leave_documents", {
        leaveId: leaveRequestId,
        token,
      });
      setDocuments(data as LeaveDocument[]);
    } catch (error) {
      console.error("Failed to load documents:", error);
      toast.error("Failed to load documents");
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast.error("File size must be less than 10MB");
        return;
      }

      // Validate file type
      const allowedTypes = [
        "application/pdf",
        "image/jpeg",
        "image/png",
        "image/gif",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ];
      
      if (!allowedTypes.includes(file.type)) {
        toast.error("Only PDF, Word, and image files are allowed");
        return;
      }

      setSelectedFile(file);
    }
  };

  const handleUpload = async () => {
    if (!token || !selectedFile) return;

    setUploading(true);
    try {
      // Read file as array buffer
      const arrayBuffer = await selectedFile.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      const fileData = Array.from(uint8Array);

      await toast.promise(
        invoke("upload_leave_document", {
          leaveId: leaveRequestId,
          documentType,
          fileName: selectedFile.name,
          fileData,
          token,
        }),
        {
          pending: "Uploading document...",
          success: "Document uploaded successfully!",
          error: "Failed to upload document",
        }
      );

      setSelectedFile(null);
      setDocumentType("medical_certificate");
      loadDocuments();
      
      if (onUploadComplete) {
        onUploadComplete();
      }
    } catch (error) {
      console.error("Upload failed:", error);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (documentId: string) => {
    if (!token) return;
    if (!confirm("Are you sure you want to delete this document?")) return;

    try {
      await toast.promise(
        invoke("delete_leave_document", { documentId, token }),
        {
          pending: "Deleting document...",
          success: "Document deleted!",
          error: "Failed to delete document",
        }
      );
      loadDocuments();
    } catch (error) {
      console.error("Delete failed:", error);
    }
  };

  const handleDownload = async (doc: LeaveDocument) => {
    if (!token) return;

    try {
      const fileData = await invoke("download_leave_document", {
        documentId: doc.id,
        token,
      }) as number[];

      // Convert array to blob
      const blob = new Blob([new Uint8Array(fileData)], { 
        type: doc.mime_type || "application/octet-stream" 
      });
      
      // Create download link
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = doc.file_name;
      a.click();
      URL.revokeObjectURL(url);

      toast.success("Document downloaded!");
    } catch (error) {
      console.error("Download failed:", error);
      toast.error("Failed to download document");
    }
  };

  const formatFileSize = (bytes: number | null): string => {
    if (!bytes) return "Unknown size";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Load documents on mount
  React.useEffect(() => {
    loadDocuments();
  }, [leaveRequestId]);

  return (
    <div className="space-y-4">
      {documentRequired && documents.length === 0 && (
        <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
          <div className="flex items-start">
            <Upload size={20} className="text-yellow-600 mr-3 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-yellow-800 dark:text-yellow-200">
              <strong>Documents Required:</strong> This leave type requires supporting
              documentation. Please upload relevant documents.
            </div>
          </div>
        </div>
      )}

      {/* Upload Section */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Upload Document
        </h3>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Document Type
            </label>
            <select
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
            >
              <option value="medical_certificate">Medical Certificate</option>
              <option value="birth_certificate">Birth Certificate</option>
              <option value="death_certificate">Death Certificate</option>
              <option value="travel_documents">Travel Documents</option>
              <option value="education_documents">Education Documents</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Select File (PDF, Word, or Image - Max 10MB)
            </label>
            <input
              type="file"
              onChange={handleFileSelect}
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif"
              className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />
          </div>

          {selectedFile && (
            <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <div className="flex items-center">
                <File size={20} className="text-blue-600 mr-2" />
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    {formatFileSize(selectedFile.size)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedFile(null)}
                className="text-red-600 hover:text-red-700"
              >
                <X size={20} />
              </button>
            </div>
          )}

          <button
            onClick={handleUpload}
            disabled={!selectedFile || uploading}
            className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {uploading ? (
              "Uploading..."
            ) : (
              <>
                <Upload size={16} className="mr-2" />
                Upload Document
              </>
            )}
          </button>
        </div>
      </div>

      {/* Documents List */}
      {documents.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Uploaded Documents ({documents.length})
            </h3>
            <CheckCircle size={20} className="text-green-500" />
          </div>

          <div className="space-y-3">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg"
              >
                <div className="flex items-center flex-1">
                  <File size={20} className="text-gray-600 dark:text-gray-400 mr-3" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {doc.file_name}
                    </p>
                    <div className="flex items-center text-xs text-gray-600 dark:text-gray-400 mt-1">
                      <span>{doc.document_type.replace(/_/g, " ")}</span>
                      <span className="mx-2">•</span>
                      <span>{formatFileSize(doc.file_size)}</span>
                      <span className="mx-2">•</span>
                      <span>{format(parseISO(doc.uploaded_at), "MMM dd, yyyy")}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2 ml-4">
                  <button
                    onClick={() => handleDownload(doc)}
                    className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                    title="Download"
                  >
                    <Download size={16} />
                  </button>
                  <button
                    onClick={() => handleDelete(doc.id)}
                    className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                    title="Delete"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading && (
        <div className="text-center py-4">
          <p className="text-gray-600 dark:text-gray-400">Loading documents...</p>
        </div>
      )}
    </div>
  );
}
