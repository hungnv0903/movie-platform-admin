import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@components': path.resolve(__dirname, 'src/components'),
      '@hooks': path.resolve(__dirname, 'src/hooks'),
      '@pages': path.resolve(__dirname, 'src/pages'),
      '@types': path.resolve(__dirname, 'src/types'),
      '@lib': path.resolve(__dirname, 'src/lib'),
      '@utils': path.resolve(__dirname, 'src/lib/utils'),
      '@services': path.resolve(__dirname, 'src/lib/services'),
      '@assets': path.resolve(__dirname, 'src/assets'),
      '@store': path.resolve(__dirname, 'src/store'),
    },
  },
  server: { port: 3001, open: false },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          const normalized = id.replace(/\\/g, '/');
          if (normalized.includes('/node_modules/xlsx/')) {
            return 'xlsx';
          }
          if (
            normalized.includes('/node_modules/recharts/') ||
            normalized.includes('/node_modules/d3-') ||
            normalized.includes('/node_modules/victory-vendor/')
          ) {
            return 'vendor-charts';
          }
          if (
            normalized.includes('/node_modules/@ant-design/icons/') ||
            normalized.includes('/node_modules/@ant-design/icons-svg/')
          ) {
            return 'antd-icons';
          }
          if (
            normalized.includes('/node_modules/rc-picker/') ||
            normalized.includes('/node_modules/dayjs/')
          ) {
            return 'antd-picker';
          }
          if (
            normalized.includes('/node_modules/rc-') ||
            normalized.includes('/node_modules/@rc-component/') ||
            normalized.includes('/node_modules/@ant-design/cssinjs/') ||
            normalized.includes('/node_modules/@ant-design/cssinjs-utils/') ||
            normalized.includes('/node_modules/@ant-design/colors/') ||
            normalized.includes('/node_modules/@ant-design/fast-color/') ||
            normalized.includes('/node_modules/@babel/runtime/') ||
            normalized.includes('/node_modules/stylis/') ||
            normalized.includes('/node_modules/@emotion/') ||
            normalized.includes('/node_modules/classnames/')
          ) {
            return 'rc-vendor';
          }
          if (normalized.includes('/node_modules/antd/es/table/')) {
            return 'antd-table';
          }
          if (
            normalized.includes('/node_modules/antd/') ||
            normalized.includes('/node_modules/@ant-design/')
          ) {
            return 'antd-core';
          }
          if (
            normalized.includes('/node_modules/@tanstack/') ||
            normalized.includes('/node_modules/axios/')
          ) {
            return 'vendor-query';
          }
          if (
            normalized.includes('/node_modules/react/') ||
            normalized.includes('/node_modules/react-dom/') ||
            normalized.includes('/node_modules/react-router/') ||
            normalized.includes('/node_modules/react-router-dom/') ||
            normalized.includes('/node_modules/@remix-run/router/') ||
            normalized.includes('/node_modules/scheduler/')
          ) {
            return 'vendor-react';
          }
        },
      },
    },
  },
});

