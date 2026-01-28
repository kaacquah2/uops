import { useEffect, useState } from "react";
import { Plus, FileText, Eye, Edit2, Trash2, Send } from "lucide-react";
import { useAuthStore } from "../../stores/authStore";
import { marketingApi } from "../../lib/tauri";
import { toast } from "../../lib/toast";
import { usePermission } from "../../hooks/usePermission";
import { ProtectedButton } from "../../components/auth/ProtectedRoute";

interface MarketingContent {
  id: string;
  title: string;
  content_type: string;
  content: string | null;
  author_id: string;
  status: string;
  published_at: string | null;
  tags: string | null;
  created_at: string;
  updated_at: string;
}

export default function MarketingContent() {
  const { token } = useAuthStore();
  const { hasPermission } = usePermission();
  const [contentList, setContentList] = useState<MarketingContent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingContent, setEditingContent] = useState<MarketingContent | null>(null);
  const [newContent, setNewContent] = useState({
    title: "",
    contentType: "blog_post",
    content: "",
    tags: "",
  });

  useEffect(() => {
    loadContent();
  }, []);

  const loadContent = async () => {
    if (!token) return;
    try {
      const data = await marketingApi.getMarketingContent(token);
      setContentList(data as MarketingContent[]);
    } catch (error) {
      console.error("Failed to load content:", error);
      toast.error("Failed to load content");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      if (editingContent) {
        await toast.promise(
          marketingApi.updateMarketingContent(
            token,
            editingContent.id,
            newContent.title || null,
            newContent.content || null,
            newContent.tags || null
          ),
          {
            pending: "Updating content...",
            success: "Content updated successfully!",
            error: "Failed to update content",
          }
        );
      } else {
        await toast.promise(
          marketingApi.createMarketingContent(
            token,
            newContent.title,
            newContent.contentType,
            newContent.content || null,
            newContent.tags || null
          ),
          {
            pending: "Creating content...",
            success: "Content created successfully!",
            error: "Failed to create content",
          }
        );
      }
      setShowModal(false);
      setEditingContent(null);
      setNewContent({
        title: "",
        contentType: "blog_post",
        content: "",
        tags: "",
      });
      loadContent();
    } catch (error) {
      console.error("Failed to save content:", error);
    }
  };

  const handleEdit = (content: MarketingContent) => {
    setEditingContent(content);
    setNewContent({
      title: content.title,
      contentType: content.content_type,
      content: content.content || "",
      tags: content.tags || "",
    });
    setShowModal(true);
  };

  const handlePublish = async (contentId: string) => {
    if (!token) return;
    try {
      await toast.promise(marketingApi.publishMarketingContent(token, contentId), {
        pending: "Publishing content...",
        success: "Content published!",
        error: "Failed to publish content",
      });
      loadContent();
    } catch (error) {
      console.error("Failed to publish:", error);
    }
  };

  const handleDelete = async (contentId: string) => {
    if (!token) return;
    if (!confirm("Are you sure you want to delete this content?")) return;

    try {
      await toast.promise(marketingApi.deleteMarketingContent(token, contentId), {
        pending: "Deleting content...",
        success: "Content deleted!",
        error: "Failed to delete content",
      });
      loadContent();
    } catch (error) {
      console.error("Failed to delete:", error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "published":
        return "text-green-600 bg-green-100 dark:bg-green-900/20 dark:text-green-400";
      case "review":
        return "text-yellow-600 bg-yellow-100 dark:bg-yellow-900/20 dark:text-yellow-400";
      default:
        return "text-gray-600 bg-gray-100 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  const getContentTypeIcon = (type: string) => {
    switch (type) {
      case "blog_post":
        return <FileText className="text-blue-500" size={24} />;
      case "video":
        return <Eye className="text-purple-500" size={24} />;
      case "social_post":
        return <Send className="text-pink-500" size={24} />;
      default:
        return <FileText className="text-gray-500" size={24} />;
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
            Marketing Content
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage blog posts, videos, and marketing assets
          </p>
        </div>
        <ProtectedButton
          permission="marketing:content:write"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
        >
          <Plus size={20} className="mr-2" />
          New Content
        </ProtectedButton>
      </div>

      {/* Content Grid */}
      <div className="grid gap-4">
        {contentList.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow">
            <FileText size={48} className="mx-auto text-gray-400 mb-3" />
            <p className="text-gray-600 dark:text-gray-400">No content yet</p>
          </div>
        ) : (
          contentList.map((content) => (
            <div
              key={content.id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow p-6"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    {getContentTypeIcon(content.content_type)}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {content.title}
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400 capitalize">
                        {content.content_type.replace("_", " ")}
                      </p>
                    </div>
                  </div>
                  {content.content && (
                    <p className="mt-3 text-gray-700 dark:text-gray-300 line-clamp-3">
                      {content.content}
                    </p>
                  )}
                  {content.tags && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {content.tags.split(",").map((tag, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-1 text-xs bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400 rounded"
                        >
                          {tag.trim()}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="mt-4 flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                    <span>
                      Created: {new Date(content.created_at).toLocaleDateString()}
                    </span>
                    {content.published_at && (
                      <span>
                        Published:{" "}
                        {new Date(content.published_at).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span
                    className={`px-3 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                      content.status
                    )}`}
                  >
                    {content.status}
                  </span>
                  <div className="flex flex-col gap-2 mt-2">
                    {content.status === "draft" && (
                      <>
                        <button
                          onClick={() => handleEdit(content)}
                          className="text-sm px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors inline-flex items-center gap-1"
                        >
                          <Edit2 size={14} />
                          Edit
                        </button>
                        <ProtectedButton
                          permission="marketing:content:write"
                          onClick={() => handlePublish(content.id)}
                          className="text-sm px-3 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors inline-flex items-center gap-1"
                        >
                          <Send size={14} />
                          Publish
                        </ProtectedButton>
                      </>
                    )}
                    <ProtectedButton
                      permission="marketing:content:write"
                      onClick={() => handleDelete(content.id)}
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

      {/* Create/Edit Content Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                {editingContent ? "Edit Content" : "Create New Content"}
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Title *
                  </label>
                  <input
                    type="text"
                    value={newContent.title}
                    onChange={(e) =>
                      setNewContent({ ...newContent, title: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Content Type *
                  </label>
                  <select
                    value={newContent.contentType}
                    onChange={(e) =>
                      setNewContent({ ...newContent, contentType: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    disabled={!!editingContent}
                  >
                    <option value="blog_post">Blog Post</option>
                    <option value="video">Video</option>
                    <option value="infographic">Infographic</option>
                    <option value="social_post">Social Media Post</option>
                    <option value="email_template">Email Template</option>
                    <option value="whitepaper">Whitepaper</option>
                    <option value="case_study">Case Study</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Content
                  </label>
                  <textarea
                    value={newContent.content}
                    onChange={(e) =>
                      setNewContent({ ...newContent, content: e.target.value })
                    }
                    rows={10}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none font-mono text-sm"
                    placeholder="Write your content here..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Tags
                  </label>
                  <input
                    type="text"
                    value={newContent.tags}
                    onChange={(e) =>
                      setNewContent({ ...newContent, tags: e.target.value })
                    }
                    placeholder="marketing, product, announcement (comma-separated)"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      setEditingContent(null);
                      setNewContent({
                        title: "",
                        contentType: "blog_post",
                        content: "",
                        tags: "",
                      });
                    }}
                    className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
                  >
                    {editingContent ? "Update Content" : "Create Content"}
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
