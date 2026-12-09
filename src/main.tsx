import React from "react";
import ReactDOM from "react-dom/client";
import { Capacitor } from "@capacitor/core";
import "./styles/tokens.css";
import { App } from "./App";

if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
  if (Capacitor.isNativePlatform()) {
    // Pada APK Android native, seluruh aset sudah offline di dalam paket APK.
    // Hapus Service Worker lama (jika ada dari versi sebelumnya) agar update APK
    // langsung menampilkan UI terbaru tanpa tertahan cache Workbox.
    void navigator.serviceWorker
      .getRegistrations()
      .then((regs) => Promise.all(regs.map((r) => r.unregister())))
      .catch(() => {});
    if (typeof caches !== "undefined") {
      void caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter((k) => k.includes("workbox") || k.includes("precache"))
              .map((k) => caches.delete(k))
          )
        )
        .catch(() => {});
    }
  } else {
    window.addEventListener("load", () => {
      void navigator.serviceWorker.register("/sw.js").catch(() => {});
    });
  }
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
