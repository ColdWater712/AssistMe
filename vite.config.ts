import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'AssistMe',
        short_name: 'AssistMe',
        description: 'Tugas, jadwal, dan deadline LMS dalam satu tempat',
        lang: 'id',
        display: 'standalone',
        start_url: '/',
        background_color: '#f6f7f6',
        theme_color: '#f6f7f6',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
