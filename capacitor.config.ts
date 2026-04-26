import { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.englishtrainer.app",
  appName: "EnglishTrainer",
  webDir: "out",
  server: {
    androidScheme: "https",
  },
};

export default config;