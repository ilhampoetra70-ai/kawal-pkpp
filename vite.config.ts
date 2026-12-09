import fs from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

const pkg = JSON.parse(
  fs.readFileSync(new URL("./package.json", import.meta.url), "utf-8")
) as { version: string };

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: null,
      includeAssets: ["favicon.png", "apple-touch-icon.png", "icon-192.png", "icon-512.png"],
      manifest: {
        name: "Kawal PKPP — Belajar & Pengawasan Pemilu",
        short_name: "Kawal PKPP",
        description:
          "Aplikasi belajar terarah, simulasi kasus, retensi flashcard, dan referensi pasal untuk PKPP Bawaslu.",
        theme_color: "#F7F3EB",
        background_color: "#F7F3EB",
        display: "standalone",
        lang: "id",
        icons: [
          {
            src: "icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        globPatterns: ["**/*.{js,css,html,svg,json,woff2}"],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) {
            if (id.includes("react") || id.includes("dexie") || id.includes("minisearch")) {
              return "vendor";
            }
          }
          if (id.includes("content/regulations/")) {
            return "regulations-data";
          }
        },
      },
    },
  },
  server: {
    port: 5185,
  },
  preview: {
    port: 4185,
  },
});
