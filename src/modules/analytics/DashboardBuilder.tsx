import { useState, useEffect } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Plus,
  Save,
  Trash2,
  GripVertical,
  BarChart3,
  LineChart as LineChartIcon,
  PieChart as PieChartIcon,
  AreaChart as AreaChartIcon,
  Settings,
} from "lucide-react";
import { InteractiveChart, ChartConfig } from "../../components/charts/InteractiveChart";
import { useAuthStore } from "../../stores/authStore";

interface DashboardWidget {
  id: string;
  type: "chart" | "metric" | "table";
  config: ChartConfig;
  size: "small" | "medium" | "large" | "full";
}

interface SavedDashboard {
  id: string;
  name: string;
  widgets: DashboardWidget[];
  layout: string;
  created_at: string;
  updated_at: string;
}

function SortableWidget({
  widget,
  onRemove,
  onEdit,
}: {
  widget: DashboardWidget;
  onRemove: () => void;
  onEdit: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: widget.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const sizeClasses = {
    small: "col-span-1",
    medium: "col-span-2",
    large: "col-span-3",
    full: "col-span-4",
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`${sizeClasses[widget.size]} relative group`}
    >
      {/* Drag Handle */}
      <div
        {...attributes}
        {...listeners}
        className="absolute top-2 left-2 z-10 p-1 bg-white dark:bg-gray-800 rounded-md shadow-md cursor-move opacity-0 group-hover:opacity-100 transition-opacity"
      >
        <GripVertical size={16} className="text-gray-500" />
      </div>

      {/* Edit/Delete Buttons */}
      <div className="absolute top-2 right-2 z-10 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={onEdit}
          className="p-1 bg-white dark:bg-gray-800 rounded-md shadow-md hover:bg-gray-50 dark:hover:bg-gray-700"
        >
          <Settings size={16} className="text-gray-600 dark:text-gray-400" />
        </button>
        <button
          onClick={onRemove}
          className="p-1 bg-white dark:bg-gray-800 rounded-md shadow-md hover:bg-red-50 dark:hover:bg-red-900"
        >
          <Trash2 size={16} className="text-red-600 dark:text-red-400" />
        </button>
      </div>

      {/* Widget Content */}
      <InteractiveChart {...widget.config} />
    </div>
  );
}

export default function DashboardBuilder() {
  const { token } = useAuthStore();
  const [widgets, setWidgets] = useState<DashboardWidget[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingWidget, setEditingWidget] = useState<DashboardWidget | null>(null);
  const [dashboardName, setDashboardName] = useState("My Custom Dashboard");
  const [savedDashboards, setSavedDashboards] = useState<SavedDashboard[]>([]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    loadSavedDashboards();
  }, []);

  const loadSavedDashboards = async () => {
    // TODO: Load from backend
    const saved = localStorage.getItem("customDashboards");
    if (saved) {
      setSavedDashboards(JSON.parse(saved));
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setWidgets((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const addWidget = (type: "line" | "bar" | "area" | "pie") => {
    const newWidget: DashboardWidget = {
      id: `widget-${Date.now()}`,
      type: "chart",
      size: "medium",
      config: {
        type,
        data: generateSampleData(),
        xKey: "name",
        yKeys: ["value"],
        title: `New ${type.charAt(0).toUpperCase() + type.slice(1)} Chart`,
        subtitle: "Click settings to configure",
        showGrid: true,
        showLegend: true,
        enableDrillDown: true,
        predictive: type === "line" || type === "area",
        forecastPeriods: 3,
      },
    };

    setWidgets([...widgets, newWidget]);
    setShowAddModal(false);
  };

  const removeWidget = (id: string) => {
    setWidgets(widgets.filter((w) => w.id !== id));
  };

  const saveDashboard = () => {
    const dashboard: SavedDashboard = {
      id: `dashboard-${Date.now()}`,
      name: dashboardName,
      widgets,
      layout: "grid",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const updated = [...savedDashboards, dashboard];
    setSavedDashboards(updated);
    localStorage.setItem("customDashboards", JSON.stringify(updated));

    alert(`Dashboard "${dashboardName}" saved successfully!`);
  };

  const generateSampleData = () => {
    return Array.from({ length: 8 }, (_, i) => ({
      name: `Q${i + 1}`,
      value: Math.floor(Math.random() * 100) + 50,
      target: Math.floor(Math.random() * 80) + 60,
    }));
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Dashboard Builder
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Create and customize your personalized analytics dashboard
          </p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="text"
            value={dashboardName}
            onChange={(e) => setDashboardName(e.target.value)}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            placeholder="Dashboard name"
          />
          <button
            onClick={saveDashboard}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
          >
            <Save size={18} />
            Save Dashboard
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            <Plus size={18} />
            Add Widget
          </button>
        </div>
      </div>

      {/* Saved Dashboards */}
      {savedDashboards.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
            Saved Dashboards
          </h3>
          <div className="flex gap-2 flex-wrap">
            {savedDashboards.map((dashboard) => (
              <button
                key={dashboard.id}
                onClick={() => setWidgets(dashboard.widgets)}
                className="px-3 py-2 bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300 rounded-md hover:bg-primary-200 dark:hover:bg-primary-800"
              >
                {dashboard.name} ({dashboard.widgets.length} widgets)
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Dashboard Grid */}
      {widgets.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-12 text-center">
          <BarChart3 size={64} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            No widgets yet
          </h3>
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            Click "Add Widget" to start building your custom dashboard
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
          >
            <Plus size={20} />
            Add Your First Widget
          </button>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={widgets.map((w) => w.id)} strategy={rectSortingStrategy}>
            <div className="grid grid-cols-4 gap-6">
              {widgets.map((widget) => (
                <SortableWidget
                  key={widget.id}
                  widget={widget}
                  onRemove={() => removeWidget(widget.id)}
                  onEdit={() => setEditingWidget(widget)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {/* Add Widget Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-96">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Add Widget
            </h3>
            <p className="text-gray-500 dark:text-gray-400 mb-4">
              Choose a chart type to add to your dashboard:
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => addWidget("line")}
                className="flex flex-col items-center gap-2 p-4 border-2 border-gray-300 dark:border-gray-600 rounded-lg hover:border-primary-500 dark:hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900"
              >
                <LineChartIcon size={32} className="text-primary-600" />
                <span className="font-medium text-gray-900 dark:text-white">Line Chart</span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  Trends over time
                </span>
              </button>
              <button
                onClick={() => addWidget("bar")}
                className="flex flex-col items-center gap-2 p-4 border-2 border-gray-300 dark:border-gray-600 rounded-lg hover:border-primary-500 dark:hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900"
              >
                <BarChart3 size={32} className="text-green-600" />
                <span className="font-medium text-gray-900 dark:text-white">Bar Chart</span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  Compare values
                </span>
              </button>
              <button
                onClick={() => addWidget("area")}
                className="flex flex-col items-center gap-2 p-4 border-2 border-gray-300 dark:border-gray-600 rounded-lg hover:border-primary-500 dark:hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900"
              >
                <AreaChartIcon size={32} className="text-purple-600" />
                <span className="font-medium text-gray-900 dark:text-white">Area Chart</span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  Volume trends
                </span>
              </button>
              <button
                onClick={() => addWidget("pie")}
                className="flex flex-col items-center gap-2 p-4 border-2 border-gray-300 dark:border-gray-600 rounded-lg hover:border-primary-500 dark:hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900"
              >
                <PieChartIcon size={32} className="text-amber-600" />
                <span className="font-medium text-gray-900 dark:text-white">Pie Chart</span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  Distributions
                </span>
              </button>
            </div>
            <button
              onClick={() => setShowAddModal(false)}
              className="w-full mt-4 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
