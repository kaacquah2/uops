import { ReactNode } from "react";
import { usePermission } from "../../hooks/usePermission";
import { Shield } from "lucide-react";

interface ProtectedRouteProps {
  permission?: string;
  role?: string;
  children: ReactNode;
  fallback?: ReactNode;
}

export function ProtectedRoute({
  permission,
  role,
  children,
  fallback,
}: ProtectedRouteProps) {
  const { hasPermission, hasRole } = usePermission();

  const hasAccess = permission
    ? hasPermission(permission)
    : role
    ? hasRole(role)
    : true;

  if (!hasAccess) {
    if (fallback) {
      return <>{fallback}</>;
    }

    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Shield className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            Access Denied
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            You don't have permission to access this content.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

interface ProtectedButtonProps {
  permission?: string;
  role?: string;
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
}

export function ProtectedButton({
  permission,
  role,
  children,
  onClick,
  className = "",
  disabled = false,
}: ProtectedButtonProps) {
  const { hasPermission, hasRole } = usePermission();

  const hasAccess = permission
    ? hasPermission(permission)
    : role
    ? hasRole(role)
    : true;

  if (!hasAccess) {
    return null;
  }

  return (
    <button onClick={onClick} className={className} disabled={disabled}>
      {children}
    </button>
  );
}
