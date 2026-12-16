import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { handleStoreApiRequest } from './server/storeBackend';

function royalStoreBackendPlugin(): Plugin {
  return {
    name: 'royal-store-backend',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next();
        void handleStoreApiRequest(req, res).then((handled) => {
          if (!handled) next();
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), royalStoreBackendPlugin()],
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    watch: {
      ignored: ['**/src/data/orders.json', '**/src/data/storeConfig.json'],
    },
  },
});
