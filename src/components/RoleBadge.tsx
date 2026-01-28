interface RoleBadgeProps {
  role: string;
  size?: "sm" | "md" | "lg";
}

export default function RoleBadge({ role, size = "sm" }: RoleBadgeProps) {
  const sizeClasses = {
    sm: "text-xs px-2 py-0.5",
    md: "text-sm px-3 py-1",
    lg: "text-base px-4 py-2",
  };

  const getRoleColor = (role: string) => {
    switch (role.toLowerCase()) {
      case "admin":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      case "executive":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200";
      case "manager":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
      case "supervisor":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "analyst":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
      case "contributor":
        return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200";
      case "auditor":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200";
      default:
        return "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200";
    }
  };

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium ${getRoleColor(
        role
      )} ${sizeClasses[size]}`}
    >
      {role.charAt(0).toUpperCase() + role.slice(1)}
    </span>
  );
}
