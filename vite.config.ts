import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' keeps the build working both on Firebase Hosting and on
// GitHub Pages under /<repo>/ without a second config.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist', sourcemap: false },
});
