import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: '/khodam-system/' عشان المشروع يشتغل على GitHub Pages تحت اسم الريبو.
// لو نشرت على Firebase Hosting أو دومين في الجذر، غيّرها لـ'/'.
export default defineConfig({
  base: '/khodam-system/',
  plugins: [react()],
  build: { outDir: 'dist', sourcemap: false },
});
