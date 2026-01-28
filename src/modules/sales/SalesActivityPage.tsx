import { useState } from "react";
import { useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import ActivityTimeline from "./ActivityTimeline";

export default function SalesActivityPage() {
  const { id, type } = useParams<{ id: string; type: "lead" | "deal" }>();
  const navigate = useNavigate();
  const [entityName, setEntityName] = useState("Sales Entity");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Activity Timeline
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              {type === "lead" ? "Lead" : "Deal"}: {entityName}
            </p>
          </div>
        </div>
      </div>

      {/* Timeline */}
      <ActivityTimeline
        leadId={type === "lead" ? id : undefined}
        dealId={type === "deal" ? id : undefined}
        showCreateForm={true}
      />
    </div>
  );
}
