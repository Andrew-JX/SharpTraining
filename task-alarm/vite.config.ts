import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  // 让构建产物可以直接用 file:///.../dist/index.html 打开（资源用相对路径）
  base: './',
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    allowedHosts: true,
    proxy: {
      '/api': 'http://localhost:3000',
      '/ws': {
        target: 'ws://localhost:3000',
        ws: true,
      },
    },
  },
  css: {
    preprocessorOptions: {
      less: {
        javascriptEnabled: true,
        modifyVars: {
          // 品牌蓝 + 紫色点缀
          '@brand-color': '#2563eb',
          '@brand-color-hover': '#1d4ed8',
          '@brand-color-active': '#1e40af',
          '@brand-color-focus': '#7c3aed',
        },
      },
    },
  },
});
