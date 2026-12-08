import fs from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

/** Ensures newly added files in public/sounds/*.mp3 serve immediately in dev despite watch.ignored */
function servePublicAudioPlugin(): Plugin {
  return {
    name: 'serve-public-audio-dev',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const cleanUrl = (req.url || '').split('?')[0];
        if (!cleanUrl.startsWith('/sounds/') || !cleanUrl.endsWith('.mp3')) {
          next();
          return;
        }
        const safeName = path.basename(cleanUrl);
        const filePath = path.resolve(__dirname, 'public', 'sounds', safeName);
        if (!fs.existsSync(filePath)) {
          next();
          return;
        }
        const stat = fs.statSync(filePath);
        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('Content-Length', String(stat.size));
        res.setHeader('Accept-Ranges', 'bytes');
        fs.createReadStream(filePath).pipe(res);
      });
    },
  };
}

export default defineConfig({
  plugins: [
    servePublicAudioPlugin(),
    react(),
    VitePWA({
      registerType: 'prompt',
      manifest: false,
      includeAssets: ['icon.svg', 'offline.html', 'sw-notifications.js', 'icons/*.png', 'images/*', 'sounds/*.mp3'],
      workbox: {
        importScripts: ['/sw-notifications.js'],
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,webmanifest,mp3}'],
        globIgnores: ['splash/**'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/__/, /^\/api/, /^\/offline\.html$/],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'google-fonts-stylesheets',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-webfonts',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          {
            urlPattern: /\.(?:png|webp|svg|jpg|jpeg|mp3)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'static-media-cache',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            urlPattern: /^https:\/\/(?:firestore\.googleapis\.com|identitytoolkit\.googleapis\.com|securetoken\.googleapis\.com)\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'firebase-api-cache',
              networkTimeoutSeconds: 4,
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 },
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    watch: {
      // Ignore audio files so Windows OneDrive sync locks don't crash Vite's file watcher
      ignored: ['**/*.mp3'],
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'firebase-auth': ['firebase/app', 'firebase/auth'],
          'firebase-firestore': ['firebase/firestore'],
          charts: ['recharts'],
          motion: ['framer-motion'],
        },
      },
    },
  },
});
