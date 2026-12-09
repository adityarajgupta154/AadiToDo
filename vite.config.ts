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
      registerType: 'autoUpdate',
      manifest: false,
      includeAssets: [
        'icon.svg',
        'offline.html',
        'sw-notifications.js',
        'icons/icon-192.png',
        'icons/icon-512.png',
        'icons/icon-maskable-512.png',
        'sounds/cidabhi.mp3',
        'sounds/nikal-lavde.mp3',
        'sounds/nuagghhhh-scream_H3TDo14.mp3',
      ],
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        importScripts: ['/sw-notifications.js'],
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,avif,webmanifest,mp3}'],
        globIgnores: [
          'splash/**',
          'images/**',
          'sounds/ayye-materch-d.mp3',
          'sounds/carryminati.mp3',
          'sounds/cid-jhonny-sinc.mp3',
          'sounds/lodu-lalit-mirzapur-2-trim.mp3',
          'sounds/nikal-jao-mere-lo-e-ke-samne-se_y19lYpE.mp3',
          'sounds/shabas-beta.mp3',
          'assets/LandingPage-*.js',
          'assets/LandingStatsAndFeatures-*.js',
          'assets/PinnedMonthsSection-*.js',
          'assets/PushRevealGoals-*.js',
          'assets/ScrollDemoSection-*.js',
          'assets/HorizontalRoadmapSection-*.js',
          'assets/HeroLogo3D*.js',
          'assets/MonthTower3D*.js',
          'assets/TrophyShelf3D*.js',
          'assets/FocusModeModal-*.js',
          'assets/WeeklyWrapUpModal-*.js',
          'assets/shareCardPng-*.js',
          'assets/gsap-*.js',
          'assets/charts-*.js',
          'assets/three-vendor-*.js',
          'assets/firebase-core-*.js',
          'assets/firebase-firestore-*.js',
        ],
        maximumFileSizeToCacheInBytes: 2 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/__/, /^\/api/, /^\/offline\.html$/],
        runtimeCaching: [
          {
            urlPattern: /^\/api\/.*/i,
            handler: 'NetworkOnly',
          },
          {
            urlPattern: /\/assets\/.*\.js$/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'lazy-chunks-cache',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            urlPattern: /\/sounds\/.*\.mp3$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'static-audio-cache',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 16, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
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
    modulePreload: {
      resolveDependencies: (_filename, deps) =>
        deps.filter(
          (dep) =>
            !dep.includes('firebase-firestore') &&
            !dep.includes('firebase-auth') &&
            !dep.includes('charts') &&
            !dep.includes('gsap') &&
            !dep.includes('three')
        ),
    },
    rollupOptions: {
      output: {
        hoistTransitiveImports: false,
        manualChunks(id) {
          if (
            id.includes('vite/preload-helper') ||
            id.includes('commonjsHelpers') ||
            id.includes('node_modules/tslib') ||
            id.includes('node_modules\\tslib') ||
            id.includes('node_modules/zustand') ||
            id.includes('node_modules\\zustand')
          ) {
            return 'react-vendor';
          }
          if (id.includes('node_modules')) {
            if (id.includes('@firebase/firestore') || id.includes('firebase/firestore')) {
              return 'firebase-firestore';
            }
            if (id.includes('@firebase/auth') || id.includes('firebase/auth')) {
              return 'firebase-auth';
            }
            if (id.includes('@firebase/') || id.includes('firebase/app')) {
              return 'firebase-core';
            }
            if (id.includes('recharts') || id.includes('d3-') || id.includes('victory-vendor')) {
              return 'charts';
            }
            if (id.includes('framer-motion')) {
              return 'motion';
            }
            if (id.includes('gsap') || id.includes('lenis')) {
              return 'gsap';
            }
            if (
              id.includes('node_modules/three') ||
              id.includes('node_modules\\three') ||
              id.includes('@react-three') ||
              id.includes('three-stdlib')
            ) {
              return 'three-vendor';
            }
            if (
              id.includes('react-dom') ||
              id.includes('/react/') ||
              id.includes('\\react\\') ||
              id.includes('react-router')
            ) {
              return 'react-vendor';
            }
          }
        },
      },
    },
  },
});
