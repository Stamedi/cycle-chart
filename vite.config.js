import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // relative paths so the app works under any folder (GitHub Pages serves /cycle-chart/)
  base: './',
  define: { __APP_VERSION__: JSON.stringify(process.env.npm_package_version || 'dev') },
  plugins: [
    VitePWA({
      // a new version waits for a tap on the "New version – reload" banner (see src/sw.js)
      registerType: 'prompt',
      injectRegister: false,
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      manifestFilename: 'manifest.webmanifest',
      includeAssets: ['icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png'],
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
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
      },
    }),
  ],
  test: {
    include: ['tests/**/*.test.js'],
  },
});
