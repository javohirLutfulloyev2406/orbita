import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig(() => {
  return {
    plugins: [react()],
    resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
    server: {
      port: 5173,
      strictPort: false,
      // Local dev only: forwards API + Google OIDC login traffic to a backend
      // run directly on the host (`cd backend && mvn spring-boot:run
      // -Dspring-boot.run.profiles=dev`). In production Nginx does this
      // proxying instead — see nginx.conf, which this mirrors.
      proxy: {
        '/api': { target: 'http://localhost:8080', changeOrigin: true },
        '/oauth2': { target: 'http://localhost:8080', changeOrigin: true },
        '/login': { target: 'http://localhost:8080', changeOrigin: true },
      },
    },
    preview: { port: 4173 },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            charts: ['recharts'],
            icons: ['lucide-react'],
          },
        },
      },
    },
  };
});
