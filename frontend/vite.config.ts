import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Ipinapasa ang /api sa backend habang nagde-develop, kaya same-origin ang cookie (walang CORS).
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
})
