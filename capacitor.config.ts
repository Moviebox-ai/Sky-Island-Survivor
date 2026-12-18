import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.movieboxai.skyislandsurvivor',
  appName: 'Sky Island Survivor',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
};

export default config;
