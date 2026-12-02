import { defineConfig, loadEnv, type ProxyOptions } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Khi dev: mọi request /api được proxy sang Spring Boot → không cần cấu hình CORS
  const target = env.VITE_PROXY_TARGET || 'http://localhost:8081';
  // Bỏ header Origin để request qua proxy được coi là same-origin (không vướng CORS khi mở bằng IP/LAN)
  const proxy: ProxyOptions = {
    target,
    changeOrigin: true,
    configure: (p) => p.on('proxyReq', (req) => req.removeHeader('origin')),
  };

  return {
    plugins: [react()],
    resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
    server: {
      port: 5173,
      proxy: {
        '/api': proxy,
        '/ping': proxy,
      },
    },
    build: {
      chunkSizeWarningLimit: 1500,
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            antd: ['antd', '@ant-design/icons'],
          },
        },
      },
    },
  };
});
