import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt', // la nouvelle version ne s'applique que sur demande, jamais en pleine saisie
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png}'], cleanupOutdatedCaches: true },
      manifest: {
        name: 'Tarot - Compteur de points',
        short_name: 'Tarot',
        description: 'Compteur de points de tarot à 3, 4 et 5 joueurs',
        lang: 'fr',
        id: './',
        start_url: './',
        scope: './',
        display: 'standalone',
        theme_color: '#8b1e2d',
        background_color: '#8b1e2d',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
