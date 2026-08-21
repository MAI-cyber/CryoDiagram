import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Relative, so the build works at any path without knowing the repo name.
  // GitHub Pages serves a project site from /<repo>/, and hardcoding that
  // would break the moment the repo were renamed or moved.
  base: './',
  plugins: [react()],
  server: {
    port: 5173,
    // Backend runs on 8000; keep the app talking to a same-origin /api.
    proxy: {
      '/api': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/health': { target: 'http://127.0.0.1:8000', changeOrigin: true },
    },
  },
})
