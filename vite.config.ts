import { defineConfig } from 'vite';

export default defineConfig({
  base: '/avinaashayushi/',
  root: '.',
  publicDir: 'public',
  build: {
    outDir: 'dist',
    sourcemap: true,
    target: 'es2022',
    // Three.js is intentionally bundled as one chunk for Phase 1.
    // Dynamic imports for geometry/shader modules will split it in later phases.
    chunkSizeWarningLimit: 600,
  },
  server: {
    port: 5173,
    open: false,
  },
});
