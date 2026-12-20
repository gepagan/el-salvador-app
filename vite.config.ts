import { resolve } from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        prototypes: resolve(__dirname, 'prototype-picker.html'),
        prototypesV2: resolve(__dirname, 'prototype-picker-v2.html'),
        hybrid: resolve(__dirname, 'hybrid-preview.html'),
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'icons/apple-touch-icon.png',
        'icons/icon-192.png',
        'icons/icon-512.png',
        'icons/icon-maskable-512.png',
        'icons/favicon.svg',
      ],
      manifest: {
        name: "El Salvador '27 — Road Trip Companion",
        short_name: "El Salvador '27",
        description:
          'Offline-first Native iOS Bento PWA for El Salvador Jan 5–19, 2027 with verified sunset arc, interactive map, Plan B swaps, and quick-dial SOS.',
        theme_color: '#06080E',
        background_color: '#06080E',
        display: 'standalone',
        orientation: 'portrait',
        scope: './',
        start_url: './',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
    }),
  ],
});
