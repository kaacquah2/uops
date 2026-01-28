import { useAuthStore } from "../stores/authStore";

export const usePermission = () => {
  const { user } = useAuthStore();

  const hasPermission = (permission: string): boolean => {
    if (!user?.permissions) return false;

    // Check for exact match or wildcard permissions
    return user.permissions.some((p) => {
      // Exact match
      if (p === permission) return true;

      // Full wildcard
      if (p === "*") return true;

      // Module wildcard (e.g., "knowledge:*" matches "knowledge:items:read")
      const [pModule, pResource, pAction] = p.split(":");
      const [rModule, rResource, rAction] = permission.split(":");

      if (pModule === "*") return true;
      if (pModule !== rModule) return false;

      if (pResource === "*") return true;
      if (pResource !== rResource) return false;

      if (pAction === "*") return true;
      if (pAction !== rAction) return false;

      return true;
    });
  };

  const canAccess = (module: string, action: string): boolean => {
    return hasPermission(`${module}:*:${action}`);
  };

  const hasRole = (role: string): boolean => {
    return user?.roles?.includes(role) || false;
  };

  const hasAnyRole = (roles: string[]): boolean => {
    return roles.some((role) => hasRole(role));
  };

  const isAdmin = (): boolean => {
    return hasRole("admin");
  };

  return {
    hasPermission,
    canAccess,
    hasRole,
    hasAnyRole,
    isAdmin,
  };
};
