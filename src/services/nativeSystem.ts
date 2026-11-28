interface FlutterBridgeWindow extends Window {
  flutter_inappwebview?: {
    callHandler: (name: string, ...args: unknown[]) => Promise<unknown>;
  };
  __arenHandleBack?: () => boolean;
}

export async function triggerLightHaptic(
  style: 'light' | 'medium' | 'heavy' = 'light'
): Promise<void> {
  if (typeof window === 'undefined') return;
  const win = window as FlutterBridgeWindow;

  if (win.flutter_inappwebview?.callHandler) {
    try {
      await win.flutter_inappwebview.callHandler('haptic', style);
      return;
    } catch {
      // Fallback ke navigator.vibrate
    }
  }

  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate(style === 'heavy' ? 24 : style === 'medium' ? 16 : 10);
  }
}

export function syncNativeThemeBar(mode: 'day' | 'night'): void {
  if (typeof window === 'undefined') return;
  const win = window as FlutterBridgeWindow;
  if (win.flutter_inappwebview?.callHandler) {
    void win.flutter_inappwebview.callHandler('setTheme', mode);
  }
}

export function registerAndroidBackHandler(handler: () => boolean): () => void {
  if (typeof window === 'undefined') return () => {};
  const win = window as FlutterBridgeWindow;
  win.__arenHandleBack = handler;
  return () => {
    if (win.__arenHandleBack === handler) {
      delete win.__arenHandleBack;
    }
  };
}
