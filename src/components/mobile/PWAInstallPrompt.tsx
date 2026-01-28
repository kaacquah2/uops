import { useState, useEffect } from 'react';
import { Download, X } from 'lucide-react';
import { canInstall, showInstallPrompt, getInstallInstructions, isAppInstalled } from '../../utils/pwa';
import TouchButton from './TouchButton';

/**
 * PWA install prompt component
 * Shows when app can be installed
 */
export default function PWAInstallPrompt() {
  const [showPrompt, setShowPrompt] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => {
    // Don't show if already installed
    if (isAppInstalled()) {
      return;
    }

    // Listen for install availability
    const handleInstallAvailable = () => {
      // Show prompt after a short delay (better UX)
      setTimeout(() => {
        setShowPrompt(true);
      }, 3000);
    };

    window.addEventListener('pwa-install-available', handleInstallAvailable);

    // Check if already available
    if (canInstall()) {
      handleInstallAvailable();
    }

    return () => {
      window.removeEventListener('pwa-install-available', handleInstallAvailable);
    };
  }, []);

  const handleInstall = async () => {
    setIsInstalling(true);
    const accepted = await showInstallPrompt();
    
    if (accepted) {
      setShowPrompt(false);
    }
    setIsInstalling(false);
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    // Save dismissed state to localStorage
    localStorage.setItem('pwa-install-dismissed', Date.now().toString());
  };

  if (!showPrompt) {
    return null;
  }

  return (
    <div className="fixed bottom-20 left-4 right-4 z-50 md:bottom-4 md:left-auto md:right-4 md:max-w-md">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 w-12 h-12 bg-primary-100 dark:bg-primary-900/30 rounded-xl flex items-center justify-center">
            <Download size={24} className="text-primary-600 dark:text-primary-400" />
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
              Install UOP Platform
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              {getInstallInstructions()}
            </p>

            <div className="flex items-center gap-2">
              <TouchButton
                variant="primary"
                size="sm"
                onClick={handleInstall}
                disabled={isInstalling}
                className="flex-1"
              >
                {isInstalling ? 'Installing...' : 'Install'}
              </TouchButton>
              
              <button
                onClick={handleDismiss}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                aria-label="Dismiss"
              >
                <X size={20} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
