import { defineConfig } from 'vite';

// Vite settings.
// base: './' makes every link in the built game relative, so the same build
// works on your own computer and at https://jamead-cmyk.github.io/axolotl-game/
export default defineConfig({
  base: './',
  server: {
    host: true, // lets a phone on the same Wi-Fi open the dev server
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 2000, // Phaser is big; this just quiets the warning
  },
});
