import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Pinned port: the Auth0 callback/logout URLs are registered per origin,
    // so Vite must fail rather than hop to a free port.
    port: 5173,
    strictPort: true,
    // Same-origin /api in dev, mirroring nginx in production. Overridden by
    // setting VITE_API_URL (the client then calls that origin directly).
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
})
