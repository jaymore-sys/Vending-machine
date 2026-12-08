import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Fixed ports: these exact origins were given to the backend team for their CORS allowlist.
// `npm run dev` sends /api/v1 through this same-origin proxy so the httpOnly refresh cookie is first-party on localhost
// (src/data/auth.ts uses '/api/v1' in dev unless VITE_API_BASE is set). Production builds call https://api.vendtech24.com directly.
const api = { '/api/v1': { target: 'https://api.vendtech24.com', changeOrigin: true, secure: true, cookieDomainRewrite: { '*': '' } } };

export default defineConfig({
  plugins: [react()], base: '/',
  server: { port: 5173, strictPort: true, proxy: api },
  preview: { port: 4173, strictPort: true },
});
