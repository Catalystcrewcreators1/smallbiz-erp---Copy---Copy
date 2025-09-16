import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  optimizeDeps: {
    include: ['react', 'react-dom'],
    exclude: []
  },
  server: {
    port: 3000,
    // Allow Vite to pick the next available port if 3000 is busy
    strictPort: false,
    open: true,
    proxy: {
      // Forward API calls to the Express server in development
      '/api': {
        target: 'http://localhost:5174',
        changeOrigin: true,
        // Do not proxy WebSocket upgrades here; only REST
        ws: false,
      },
      // Optional: quick health check passthrough
      '/health': {
        target: 'http://localhost:5174',
        changeOrigin: true,
        ws: false,
      },
    }
  },
  plugins: [
    react(),
    // VitePWA({
    //   registerType: 'autoUpdate',
    //   includeAssets: ['vite.svg'],
    //   manifest: {
    //     name: 'SmallBiz ERP',
    //     short_name: 'SmallBiz ERP',
    //     description: 'Complete Business Management Solution',
    //     theme_color: '#2563eb',
    //     background_color: '#ffffff',
    //     display: 'standalone',
    //     icons: [
    //       {
    //         src: 'vite.svg',
    //         sizes: 'any',
    //         type: 'image/svg+xml'
    //       }
    //     ]
    //   },
    //   workbox: {
    //     globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
    //     maximumFileSizeToCacheInBytes: 3000000
    //   }
    // })
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json'],
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
        },
      },
    },
  },
})
