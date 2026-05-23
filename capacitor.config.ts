import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ashish.meditrack',
  appName: 'MediTrack',
  webDir: 'www',
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_meditrack',
      iconColor: '#047857',
      presentationOptions: ['badge', 'sound', 'banner', 'list'],
    },
  },
};

export default config;
