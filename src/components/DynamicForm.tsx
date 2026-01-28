import { useEffect, useState } from "react";
import { customFieldsApi } from "../lib/tauri";
import { useAuthStore } from "../stores/authStore";

interface CustomField {
  id: string;
  entity_type: string;
  field_name: string;
  field_type: string;
  options: string[] | null;
  required: boolean;
  validation_rules: string | null;
}

interface DynamicFormProps {
  entityType: string;
  entityId?: string;
  onSubmit: (values: Record<string, string>) => void;
}

export default function DynamicForm({
  entityType,
  entityId,
  onSubmit,
}: DynamicFormProps) {
  const { token } = useAuthStore();
  const [fields, setFields] = useState<CustomField[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFields();
  }, [entityType, entityId]);

  const loadFields = async () => {
    try {
      const fieldsData = await customFieldsApi.getAll(entityType, token!);
      setFields(fieldsData as CustomField[]);

      // Load existing values if entityId is provided
      if (entityId) {
        const valuesData = await customFieldsApi.getValues(entityId, token!);
        const valuesMap: Record<string, string> = {};
        (valuesData as any[]).forEach((v) => {
          valuesMap[v.field_id] = v.value;
        });
        setValues(valuesMap);
      }
    } catch (error) {
      console.error("Failed to load custom fields:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validate required fields
    const missingFields = fields
      .filter((field) => field.required && !values[field.id])
      .map((field) => field.field_name);

    if (missingFields.length > 0) {
      alert(`Please fill in required fields: ${missingFields.join(", ")}`);
      return;
    }

    onSubmit(values);
  };

  const handleChange = (fieldId: string, value: string) => {
    setValues((prev) => ({ ...prev, [fieldId]: value }));
  };

  const renderField = (field: CustomField) => {
    const value = values[field.id] || "";

    switch (field.field_type) {
      case "text":
        return (
          <input
            type="text"
            value={value}
            onChange={(e) => handleChange(field.id, e.target.value)}
            required={field.required}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
        );

      case "textarea":
        return (
          <textarea
            value={value}
            onChange={(e) => handleChange(field.id, e.target.value)}
            required={field.required}
            rows={4}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
        );

      case "number":
        return (
          <input
            type="number"
            value={value}
            onChange={(e) => handleChange(field.id, e.target.value)}
            required={field.required}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
        );

      case "date":
        return (
          <input
            type="date"
            value={value}
            onChange={(e) => handleChange(field.id, e.target.value)}
            required={field.required}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
        );

      case "select":
        return (
          <select
            value={value}
            onChange={(e) => handleChange(field.id, e.target.value)}
            required={field.required}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="">Select...</option>
            {field.options?.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        );

      case "checkbox":
        return (
          <input
            type="checkbox"
            checked={value === "true"}
            onChange={(e) =>
              handleChange(field.id, e.target.checked ? "true" : "false")
            }
            className="h-4 w-4 rounded text-primary-600"
          />
        );

      default:
        return (
          <input
            type="text"
            value={value}
            onChange={(e) => handleChange(field.id, e.target.value)}
            required={field.required}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          />
        );
    }
  };

  if (loading) {
    return <div className="text-sm text-gray-500">Loading custom fields...</div>;
  }

  if (fields.length === 0) {
    return null;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
        Custom Fields
      </h3>

      {fields.map((field) => (
        <div key={field.id}>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {field.field_name}
            {field.required && <span className="text-red-500 ml-1">*</span>}
          </label>
          {renderField(field)}
        </div>
      ))}
    </form>
  );
}
