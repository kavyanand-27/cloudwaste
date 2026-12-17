import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Vercel supplies the public URL at build time. Never ship the local fallback there.
if (process.env.VERCEL === '1') {
  const api = process.env.VITE_API_URL;
  if (!URL.canParse(api) || new URL(api).protocol !== 'https:' ||
      api !== new URL(api).origin + '/api') {
    throw new Error('Set VITE_API_URL to the HTTPS backend origin followed by /api.');
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    fs: { allow: ['.', fileURLToPath(new URL('../shared', import.meta.url))] },
    port: 5173,
    strictPort: true,
  },
});
