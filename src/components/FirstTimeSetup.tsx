import { useEffect, useState } from "react";
import { Shield, CheckCircle, AlertCircle } from "lucide-react";
import { useAuthStore } from "../stores/authStore";
import { invoke, waitForTauri } from "../lib/tauriSafe";

interface SetupStatus {
  is_first_run: boolean;
  has_admin: boolean;
  needs_setup: boolean;
}

export default function FirstTimeSetup() {
  const { user, token, logout } = useAuthStore();
  const [setupStatus, setSetupStatus] = useState<SetupStatus | null>(null);
  const [completing, setCompleting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [tauriReady, setTauriReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    initializeTauri();
  }, []);

  const initializeTauri = async () => {
    try {
      const ready = await waitForTauri(5000);
      if (!ready) {
        setInitError("Tauri not ready. Please ensure you're running the app in Tauri.");
        return;
      }
      setTauriReady(true);
      await checkSetup();
    } catch (error) {
      console.error("Failed to initialize Tauri:", error);
      setInitError(`Initialization failed: ${error}`);
    }
  };

  const checkSetup = async () => {
    try {
      const status = await invoke<SetupStatus>("check_setup_status");
      setSetupStatus(status);
    } catch (error) {
      console.error("Failed to check setup status:", error);
      setInitError(`Setup check failed: ${error}`);
    }
  };

  const completeSetup = async () => {
    if (!user || !user.id) {
      setInitError("No user session found. Please log in first.");
      return;
    }

    setCompleting(true);
    setInitError(null);
    try {
      // Verify user exists in database before attempting setup
      await invoke("complete_initial_setup", { userId: user.id });
      
      // Refresh user session to get admin role
      window.location.reload();
    } catch (error) {
      console.error("Failed to complete setup:", error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      
      // Provide more helpful error messages
      if (errorMessage.includes("FOREIGN KEY") || errorMessage.includes("constraint") || errorMessage.includes("not found in database")) {
        setInitError("Setup failed: User account not found in database. This usually happens after a database reset. Logging out...");
        // Auto-logout after 2 seconds
        setTimeout(() => {
          logout();
          window.location.href = "/login";
        }, 2000);
      } else {
        setInitError(`Setup failed: ${errorMessage}`);
      }
    } finally {
      setCompleting(false);
    }
  };

  // Don't show if setup not needed or if Tauri isn't ready yet
  if (!tauriReady && !initError) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Initializing...</p>
        </div>
      </div>
    );
  }

  if (!setupStatus?.needs_setup || completed) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-8">
        <div className="text-center mb-6">
          <div className="mx-auto w-16 h-16 bg-primary-100 dark:bg-primary-900 rounded-full flex items-center justify-center mb-4">
            <Shield className="text-primary-600 dark:text-primary-400" size={32} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Welcome to UOP Platform!
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            First-time setup required
          </p>
        </div>

        {initError && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
            <div className="flex items-start gap-2">
              <AlertCircle className="text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" size={20} />
              <p className="text-sm text-red-800 dark:text-red-200">{initError}</p>
            </div>
          </div>
        )}

        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-6">
          <p className="text-sm text-blue-800 dark:text-blue-200">
            No administrator account exists yet. Would you like to make <strong>{user?.email}</strong> the first administrator?
          </p>
        </div>

        <div className="space-y-3 mb-6 text-sm text-gray-600 dark:text-gray-400">
          <p>As an administrator, you'll be able to:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Manage users and assign roles</li>
            <li>Create custom roles and permissions</li>
            <li>Set up organizational structure</li>
            <li>Configure integrations</li>
            <li>Access all system features</li>
          </ul>
        </div>

        <button
          onClick={completeSetup}
          disabled={completing || !tauriReady}
          className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
        >
          {completing ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              Setting up...
            </>
          ) : (
            <>
              <CheckCircle size={20} />
              Make Me Administrator
            </>
          )}
        </button>

        <p className="text-xs text-gray-500 dark:text-gray-400 text-center mt-4">
          You can create additional administrators later from the Admin section.
        </p>
      </div>
    </div>
  );
}
