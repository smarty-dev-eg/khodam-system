import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' keeps the build working both on Firebase Hosting and on
// GitHub Pages under /<repo>/docs/ without a second config.
// المدخل app.html: الجذر index.html محجوز لصفحة تحويل لـ./docs/،
// فالبناء مايقدرش يكتب فوقها قالب التطوير.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: { input: { app: 'app.html' } },
  },
});
