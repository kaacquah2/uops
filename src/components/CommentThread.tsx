import { useEffect, useState } from "react";
import { MessageSquare, Send, Trash2, Edit2 } from "lucide-react";
import { useAuthStore } from "../stores/authStore";

interface Comment {
  id: string;
  entity_type: string;
  entity_id: string;
  user_id: string;
  user_email: string;
  content: string;
  parent_id: string | null;
  created_at: string;
  updated_at: string;
}

interface CommentThreadProps {
  entityType: string;
  entityId: string;
}

export default function CommentThread({
  entityType,
  entityId,
}: CommentThreadProps) {
  const { user, token } = useAuthStore();
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadComments();
  }, [entityType, entityId]);

  const loadComments = async () => {
    try {
      const { invoke } = await import("@tauri-apps/api/tauri");
      const data = await invoke("get_comments", {
        entityType,
        entityId,
        token,
      });
      setComments(data as Comment[]);
    } catch (error) {
      console.error("Failed to load comments:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      const { invoke } = await import("@tauri-apps/api/tauri");
      await invoke("create_comment", {
        entityType,
        entityId,
        content: newComment,
        parentId: null,
        token,
      });
      setNewComment("");
      await loadComments();
    } catch (error) {
      console.error("Failed to create comment:", error);
      alert(`Error: ${error}`);
    }
  };

  const handleUpdate = async (commentId: string) => {
    if (!editContent.trim()) return;

    try {
      const { invoke } = await import("@tauri-apps/api/tauri");
      await invoke("update_comment", {
        commentId,
        content: editContent,
        token,
      });
      setEditingId(null);
      setEditContent("");
      await loadComments();
    } catch (error) {
      console.error("Failed to update comment:", error);
      alert(`Error: ${error}`);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!confirm("Delete this comment?")) return;

    try {
      const { invoke } = await import("@tauri-apps/api/tauri");
      await invoke("delete_comment", {
        commentId,
        token,
      });
      await loadComments();
    } catch (error) {
      console.error("Failed to delete comment:", error);
      alert(`Error: ${error}`);
    }
  };

  const startEdit = (comment: Comment) => {
    setEditingId(comment.id);
    setEditContent(comment.content);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditContent("");
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleString();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <MessageSquare size={20} className="text-gray-600 dark:text-gray-400" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Comments ({comments.length})
        </h3>
      </div>

      {/* Comment List */}
      <div className="space-y-3">
        {comments.map((comment) => (
          <div
            key={comment.id}
            className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4"
          >
            <div className="flex justify-between items-start mb-2">
              <div>
                <span className="font-medium text-gray-900 dark:text-white">
                  {comment.user_email}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">
                  {formatTimestamp(comment.created_at)}
                </span>
              </div>
              {user?.id === comment.user_id && (
                <div className="flex gap-2">
                  <button
                    onClick={() => startEdit(comment)}
                    className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                  >
                    <Edit2 size={14} className="text-blue-500" />
                  </button>
                  <button
                    onClick={() => handleDelete(comment.id)}
                    className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                  >
                    <Trash2 size={14} className="text-red-500" />
                  </button>
                </div>
              )}
            </div>

            {editingId === comment.id ? (
              <div className="space-y-2">
                <textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  rows={3}
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => handleUpdate(comment.id)}
                    className="px-3 py-1 bg-primary-500 text-white rounded-lg hover:bg-primary-600 text-sm"
                  >
                    Save
                  </button>
                  <button
                    onClick={cancelEdit}
                    className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                {comment.content}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* New Comment Form */}
      <form onSubmit={handleSubmit} className="mt-4">
        <div className="flex gap-2">
          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Add a comment..."
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
            rows={3}
          />
          <button
            type="submit"
            disabled={!newComment.trim()}
            className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed h-fit"
          >
            <Send size={18} />
          </button>
        </div>
      </form>
    </div>
  );
}
