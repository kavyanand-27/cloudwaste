import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    fs: { allow: ['.', fileURLToPath(new URL('../shared', import.meta.url))] },
    port: 5173,
    strictPort: true,
  },
});
