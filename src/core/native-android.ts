import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";
import { StatusBar, Style } from "@capacitor/status-bar";

interface SystemBarsPluginInterface {
  setTheme(options: { isDark: boolean; backgroundColor: string }): Promise<void>;
}

const SystemBars = registerPlugin<SystemBarsPluginInterface>("SystemBars");

export interface ApkDownloadProgressEvent {
  percent: number;
  downloadedBytes: number;
  totalBytes: number;
  phase: "downloading" | "installing" | "permission_required";
}

export interface ApkInstallStatus {
  status: "installing" | "permission_required";
  filePath: string;
}

interface ApkInstallerPluginInterface {
  downloadAndInstall(options: { url: string; fileName?: string }): Promise<ApkInstallStatus>;
  installDownloaded(options?: { filePath?: string }): Promise<ApkInstallStatus>;
  addListener(
    eventName: "downloadProgress",
    listenerFunc: (event: ApkDownloadProgressEvent) => void
  ): Promise<PluginListenerHandle>;
}

const ApkInstaller = registerPlugin<ApkInstallerPluginInterface>("ApkInstaller");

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
 * Unduh berkas APK dan luncurkan dialog installer Android secara penuh di dalam aplikasi.
 */
export async function downloadAndInstallApkInApp(
  url: string,
  fileName: string | null,
  onProgress: (event: ApkDownloadProgressEvent) => void
): Promise<ApkInstallStatus> {
  const handle = await ApkInstaller.addListener("downloadProgress", onProgress);
  try {
    return await ApkInstaller.downloadAndInstall({
      url,
      fileName: fileName ?? undefined,
    });
  } finally {
    await handle.remove();
  }
}

/**
 * Luncurkan ulang installer untuk APK yang sudah selesai diunduh (mis. setelah memberi izin unknown sources).
 */
export async function installAlreadyDownloadedApk(
  filePath?: string | null
): Promise<ApkInstallStatus> {
  return ApkInstaller.installDownloaded(filePath ? { filePath } : {});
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

const TEXT_INPUT_TYPES = new Set([
  "",
  "text",
  "search",
  "email",
  "tel",
  "url",
  "number",
  "password",
]);

function isEditableTextElement(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.tagName === "TEXTAREA") return true;
  if (el.tagName === "INPUT") {
    const type = ((el as HTMLInputElement).type || "").toLowerCase();
    return TEXT_INPUT_TYPES.has(type);
  }
  return el.isContentEditable;
}

/**
 * Pantau fokus input teks & visualViewport pada layar mobile (<1024px) agar
 * navigasi bawah / footer tetap tidak ikut terangkat di atas keyboard virtual
 * baik pada Android APK maupun PWA mobile.
 */
export function registerVirtualKeyboardObserver(): () => void {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return () => {};
  }

  const root = document.documentElement;
  let baselineHeight = window.innerHeight;
  let blurTimer: number | null = null;

  const setKeyboardFocus = (open: boolean) => {
    root.setAttribute("data-keyboard-focus", open ? "true" : "false");
  };

  const syncFromState = () => {
    if (window.innerWidth >= 1024) {
      setKeyboardFocus(false);
      return;
    }
    const activeEditable = isEditableTextElement(document.activeElement);
    const vv = window.visualViewport;
    const viewportShrank = vv ? baselineHeight - vv.height > 120 : false;
    setKeyboardFocus(activeEditable || viewportShrank);
  };

  const onFocusIn = (e: FocusEvent) => {
    if (blurTimer !== null) {
      window.clearTimeout(blurTimer);
      blurTimer = null;
    }
    if (window.innerWidth < 1024 && isEditableTextElement(e.target)) {
      setKeyboardFocus(true);
    }
  };

  const onFocusOut = () => {
    if (blurTimer !== null) window.clearTimeout(blurTimer);
    blurTimer = window.setTimeout(() => {
      blurTimer = null;
      syncFromState();
    }, 120);
  };

  const onResize = () => {
    if (!isEditableTextElement(document.activeElement)) {
      baselineHeight = Math.max(baselineHeight, window.innerHeight);
    }
    syncFromState();
  };

  document.addEventListener("focusin", onFocusIn);
  document.addEventListener("focusout", onFocusOut);
  window.addEventListener("resize", onResize);
  window.visualViewport?.addEventListener("resize", syncFromState);

  return () => {
    if (blurTimer !== null) window.clearTimeout(blurTimer);
    document.removeEventListener("focusin", onFocusIn);
    document.removeEventListener("focusout", onFocusOut);
    window.removeEventListener("resize", onResize);
    window.visualViewport?.removeEventListener("resize", syncFromState);
    root.removeAttribute("data-keyboard-focus");
  };
}
