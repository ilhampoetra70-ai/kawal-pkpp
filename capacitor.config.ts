import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "id.bawaslu.kawalpkpp",
  appName: "Kawal PKPP",
  webDir: "dist",
  server: {
    androidScheme: "https",
  },
  plugins: {
    StatusBar: {
      overlaysWebView: false,
      backgroundColor: "#F7F3EB",
      style: "LIGHT",
    },
  },
};

export default config;
