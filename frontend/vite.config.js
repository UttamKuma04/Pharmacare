import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The bundle is collected into Django's static tree under /static/spa/, so
// every asset URL the built index.html emits must carry that prefix. During
// `npm run dev` Vite serves from / and proxies API calls to Django.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/static/spa/' : '/',
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsDir: 'assets',
  },
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://127.0.0.1:8000', changeOrigin: false },
      '/chatbot': { target: 'http://127.0.0.1:8000', changeOrigin: false },
      '/media': { target: 'http://127.0.0.1:8000', changeOrigin: false },
    },
  },
}));
