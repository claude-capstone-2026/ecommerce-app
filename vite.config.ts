import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist/client',
  },
  server: {
    port: 5173,
    // Fail fast instead of silently picking another port — Better Auth's
    // trustedOrigins (server/auth.ts, BETTER_AUTH_TRUSTED_ORIGINS) is pinned
    // to this port, and a silent port switch turns into a confusing
    // "Invalid origin" error from the auth API instead of a clear one here.
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
})
