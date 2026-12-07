import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // relative paths so the app works under any folder (GitHub Pages serves /cycle-chart/)
  base: './',
  plugins: [
    VitePWA({
      // the "New version – reload" banner comes in milestone 5; until then a new
      // version activates on its own and is used from the next launch
      registerType: 'autoUpdate',
      injectRegister: false,
      filename: 'sw.js',
      manifestFilename: 'manifest.webmanifest',
      includeAssets: ['icon.svg', 'icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'Cycle Chart',
        short_name: 'Cycle',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#FBF8FA',
        theme_color: '#C2185B',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        // we register the worker ourselves, so take over from the prototype's worker right away
        skipWaiting: true,
        clientsClaim: true,
      },
    }),
  ],
  test: {
    include: ['tests/**/*.test.js'],
  },
});
