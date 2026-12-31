import { meshAssets } from './scripts/mesh-assets.mjs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  build: { rollupOptions: { output: { manualChunks(id) {
    if(id.includes('/node_modules/three/build/'))return 'three-core'
  } } } },
  plugins: [meshAssets(), react(), tailwindcss()
  ],
})
