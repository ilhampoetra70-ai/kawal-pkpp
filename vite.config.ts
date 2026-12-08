import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg"],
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
            src: "favicon.svg",
            sizes: "any",
            type: "image/svg+xml",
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
