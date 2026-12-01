import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  server: { proxy: { '/api': 'http://localhost:3001' } }, // `npm run dev` talks to the API server on port 3001
})
