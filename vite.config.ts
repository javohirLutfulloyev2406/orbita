import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig(({ mode }) => {
  // Loaded from a root .env for the dev server only — never exposed to the
  // client bundle (that's what VITE_-prefixed vars are for; this isn't one).
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react()],
    resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
    server: {
      port: 5173,
      strictPort: false,
      // Local dev only: forwards API calls to a backend run directly on the
      // host (`cd backend && mvn spring-boot:run -Dspring-boot.run.profiles=dev`).
      // In production Nginx does this proxying instead — see nginx.conf.
      proxy: {
        '/api': {
          target: 'http://localhost:8080',
          changeOrigin: true,
          headers: { 'X-Internal-Api-Key': env.ORBITA_INTERNAL_API_KEY ?? 'dev-only-internal-key' },
        },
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
