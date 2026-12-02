import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Student Diary',
        short_name: 'Diary',
        description: 'Oakridge Academy student diary',
        theme_color: '#1d4ed8',
        background_color: '#f7f9fc',
        display: 'standalone',
        start_url: '/',
        icons: [{ src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,svg,ico,woff2}'],
        globIgnores: ['**/charts-*.js', '**/xlsx-*.js'],
        navigateFallbackDenylist: [/^\/__/, /googleapis\.com/, /firebaseio\.com/, /firestore\.googleapis\.com/],
        runtimeCaching: [
          {
            urlPattern: /\/assets\/(?:charts|xlsx)-.+\.js$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'diary-lazy-chunks',
              expiration: { maxEntries: 8, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: { '@': new URL('./src', import.meta.url).pathname },
  },
  server: { port: 5173, strictPort: true },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/recharts') || id.includes('node_modules/d3-') || id.includes('node_modules/victory-vendor')) return 'charts'
          if (id.includes('node_modules/@firebase/firestore') || id.includes('node_modules/firebase/firestore') || id.includes('node_modules/@grpc')) return 'firestore'
          if (id.includes('node_modules/@firebase/auth') || id.includes('node_modules/firebase/auth')) return 'auth'
          if (id.includes('node_modules/react-dom') || id.includes('node_modules/react-router') || id.includes('node_modules/react/')) return 'react'
          if (id.includes('node_modules/lucide-react')) return 'icons'
          if (id.includes('xlsx')) return 'xlsx'
        },
      },
    },
  },
})
