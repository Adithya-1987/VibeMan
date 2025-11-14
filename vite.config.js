import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Ensure dev server binds to port 5173
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true // fail if port is unavailable (we'll handle freeing)
  }
})
