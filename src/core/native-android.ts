import { Capacitor, registerPlugin } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";
import { StatusBar, Style } from "@capacitor/status-bar";

interface SystemBarsPluginInterface {
  setTheme(options: { isDark: boolean; backgroundColor: string }): Promise<void>;
}

const SystemBars = registerPlugin<SystemBarsPluginInterface>("SystemBars");

export interface InstalledAppInfo {
  version: string;
  build: string | null;
  isNative: boolean;
}

/**
 * Baca informasi versi aplikasi terpasang dari shell Android native (atau fallback versi bundle web).
 */
export async function getNativeAppInfo(fallbackVersion: string): Promise<InstalledAppInfo> {
  if (!Capacitor.isNativePlatform()) {
    return {
      version: fallbackVersion,
      build: null,
      isNative: false,
    };
  }
  try {
    const info = await CapApp.getInfo();
    return {
      version: info.version?.trim() || fallbackVersion,
      build: info.build?.trim() || null,
      isNative: true,
    };
  } catch {
    return {
      version: fallbackVersion,
      build: null,
      isNative: true,
    };
  }
}

/**
 * Sinkronkan warna latar dan gaya teks Status Bar Android dengan tema Kertas/Malam.
 * Aman dipanggil di browser desktop maupun PWA (langsung no-op di non-native).
 */
export async function syncAndroidStatusBar(isDark: boolean): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const color = isDark ? "#121721" : "#F7F3EB";
  try {
    await SystemBars.setTheme({ isDark, backgroundColor: color });
  } catch {
    // Abaikan jika plugin custom belum tersedia
  }
  try {
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setBackgroundColor({ color });
    await StatusBar.setStyle({
      style: isDark ? Style.Dark : Style.Light,
    });
  } catch {
    // Abaikan di perangkat Android versi tertentu yang mengunci status bar sistem
  }
}

/**
 * Daftarkan penangan tombol Back perangkat keras/gestur Android.
 * Jika handler mengembalikan false, aplikasi keluar secara normal.
 */
export function registerAndroidBackHandler(handler: () => boolean): () => void {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  let removed = false;
  let listenerHandle: { remove: () => Promise<void> } | null = null;

  CapApp.addListener("backButton", ({ canGoBack }) => {
    const handled = handler();
    if (handled) return;
    if (canGoBack) {
      window.history.back();
      return;
    }
    void CapApp.exitApp();
  }).then((handle) => {
    if (removed) {
      void handle.remove();
    } else {
      listenerHandle = handle;
    }
  });

  return () => {
    removed = true;
    if (listenerHandle) {
      void listenerHandle.remove();
      listenerHandle = null;
    }
  };
}
