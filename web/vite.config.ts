import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' so the build works from any folder, including GitHub Pages project URLs.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { target: 'es2020', sourcemap: true },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
} as any);
