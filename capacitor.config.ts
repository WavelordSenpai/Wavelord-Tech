import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.wavelord.tech",
  appName: "Wavelord Tech",
  webDir: "dist",
  backgroundColor: "#050510",
  server: {
    androidScheme: "https",
  },
  android: {
    allowMixedContent: true,
  },
};

export default config;
