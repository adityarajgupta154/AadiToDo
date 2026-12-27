// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-AC4CELLBG6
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

import { gzipSync } from 'node:zlib';

/** Generates an interactive standalone treemap + chunk/module size report when ANALYZE_BUNDLE_OUT is set */
function bundleVisualizerPlugin(): Plugin {
  return {
    name: 'bundle-visualizer-html',
    generateBundle(_options, bundle) {
      const outFile = process.env.ANALYZE_BUNDLE_OUT;
      if (!outFile) return;

      const chunks = Object.values(bundle)
        .filter((item): item is Extract<typeof item, { type: 'chunk' }> => item.type === 'chunk')
        .map((chunk) => {
          const rawBytes = Buffer.byteLength(chunk.code, 'utf8');
          const gzipBytes = gzipSync(Buffer.from(chunk.code, 'utf8')).length;
          const modules = Object.entries(chunk.modules)
            .map(([id, mod]) => ({
              id: id.replace(/^.*?[\\/](?=node_modules|src)/, ''),
              bytes: mod.renderedLength,
            }))
            .sort((a, b) => b.bytes - a.bytes)
            .slice(0, 12);
          return {
            fileName: chunk.fileName,
            isEntry: chunk.isEntry,
            isDynamicEntry: chunk.isDynamicEntry,
            rawKB: Number((rawBytes / 1024).toFixed(2)),
            gzipKB: Number((gzipBytes / 1024).toFixed(2)),
            modules,
          };
        })
        .sort((a, b) => b.gzipKB - a.gzipKB);

      const totalRawKB = chunks.reduce((s, c) => s + c.rawKB, 0).toFixed(2);
      const totalGzipKB = chunks.reduce((s, c) => s + c.gzipKB, 0).toFixed(2);

      const rowsHtml = chunks
        .map(
          (c) => `<tr>
<td><code>${c.fileName}</code></td>
<td>${c.isEntry ? 'entry' : c.isDynamicEntry ? 'lazy' : 'shared'}</td>
<td>${c.rawKB.toFixed(2)} KB</td>
<td><strong>${c.gzipKB.toFixed(2)} KB</strong></td>
<td>${c.modules.map((m) => `<div><span>${m.id}</span> <em>(${(m.bytes / 1024).toFixed(1)} KB)</em></div>`).join('')}</td>
</tr>`
        )
        .join('\n');

      const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Bundle Report (${outFile})</title>
<style>body{font-family:system-ui,sans-serif;padding:24px;background:#0f172a;color:#e2e8f0}table{width:100%;border-collapse:collapse;background:#1e293b;border-radius:12px;overflow:hidden}th,td{padding:10px 12px;border-bottom:1px solid #334155;text-align:left;vertical-align:top;font-size:13px}th{background:#020617;color:#fbbf24}code{color:#38bdf8}em{color:#94a3b8;font-style:normal}</style>
</head><body><h1>Vite Production Bundle Analysis</h1><p>Chunks: <strong>${chunks.length}</strong> | Total JS: <strong>${totalRawKB} KB raw</strong> / <strong>${totalGzipKB} KB gzip</strong> | Generated: ${new Date().toISOString()}</p>
<table><thead><tr><th>Chunk</th><th>Role</th><th>Raw</th><th>Gzip</th><th>Top Modules (Rendered)</th></tr></thead><tbody>${rowsHtml}</tbody></table></body></html>`;

      const absOut = path.resolve(__dirname, outFile);
      fs.mkdirSync(path.dirname(absOut), { recursive: true });
      fs.writeFileSync(absOut, html, 'utf8');
    },
  };
}

export default defineConfig(({ command }) => ({
  esbuild: command === 'build' ? { drop: ['console', 'debugger'] } : undefined,
  plugins: [
    servePublicAudioPlugin(),
    bundleVisualizerPlugin(),
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: false,
      includeAssets: ['icon.svg', 'offline.html', 'sw-notifications.js', 'icons/icon-192.png'],
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        importScripts: ['/sw-notifications.js'],
        globPatterns: [
          'index.html',
          'offline.html',
          'manifest.webmanifest',
          'icon.svg',
          'icons/icon-192.png',
          'assets/index-*.{js,css}',
          'assets/react-vendor-*.js',
          'assets/AppShell-*.js',
          'assets/LoginPage-*.js',
        ],
        globIgnores: ['splash/**', 'images/**', 'sounds/**'],
        maximumFileSizeToCacheInBytes: 1500 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/__/, /^\/api/, /^\/offline\.html$/, /^\/robots\.txt$/, /^\/humans\.txt$/, /^\/\.well-known\//, /^\/sitemap\.xml$/, /^\/google[a-z0-9]+\.html$/i],
        runtimeCaching: [
          {
            urlPattern: /^\/api\/.*/i,
            handler: 'NetworkOnly',
          },
          {
            urlPattern: /\/assets\/.*\.(?:js|css)$/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'route-chunks-cache',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 150, maxAgeSeconds: 60 * 60 * 24 * 30 },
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
    target: 'es2022',
    cssCodeSplit: true,
    sourcemap: false,
    modulePreload: {
      polyfill: false,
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
}));
