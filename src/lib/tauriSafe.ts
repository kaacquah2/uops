import { invoke as tauriInvoke } from "@tauri-apps/api/tauri";

/**
 * Safe wrapper for Tauri invoke that handles initialization timing issues
 */
export async function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  // Check if we're in a Tauri context
  if (typeof window === 'undefined') {
    throw new Error('Cannot use Tauri commands outside of browser context');
  }

  // Wait for Tauri to be ready
  if (!(window as any).__TAURI_IPC__) {
    // Give Tauri time to initialize (max 5 seconds)
    let attempts = 0;
    const maxAttempts = 50; // 50 * 100ms = 5 seconds
    
    while (!(window as any).__TAURI_IPC__ && attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 100));
      attempts++;
    }
    
    if (!(window as any).__TAURI_IPC__) {
      throw new Error('Tauri IPC not available. Are you running this in the Tauri app?');
    }
  }

  // Now safely invoke the command
  return tauriInvoke<T>(cmd, args);
}

/**
 * Check if we're running in a Tauri context
 */
export function isTauriContext(): boolean {
  return typeof window !== 'undefined' && !!(window as any).__TAURI_IPC__;
}

/**
 * Wait for Tauri to be ready
 */
export async function waitForTauri(timeoutMs: number = 5000): Promise<boolean> {
  if (isTauriContext()) {
    return true;
  }

  const startTime = Date.now();
  while (Date.now() - startTime < timeoutMs) {
    if (isTauriContext()) {
      return true;
    }
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  return false;
}
