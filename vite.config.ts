import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { localRoom } from './server/local.mjs'

export default defineConfig({
  plugins: [react(), localRoom],
  base: './',
  build: {
    rollupOptions: {
      output: {
        // Cache the engine separately from the frequently edited room.
        manualChunks(id) {
          if (id.endsWith('/three/build/three.core.js')) return 'three-core'
          if (id.endsWith('/three/build/three.module.js')) return 'three-renderer'
          if (id.includes('/node_modules/react-dom/')) return 'react-dom'
          if (id.includes('/node_modules/@react-three/fiber/')) return 'fiber'
        },
      },
    },
  },
  server: {
    fs: { deny: ['**/.private/**', '**/.git/**', '**/server/**', '**/drizzle/**', '**/*.md', '.env', '.env.*', '*.{crt,pem}'] },
    watch: { ignored: ['**/.private/**'] },
  },
})
