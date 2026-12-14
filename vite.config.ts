import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: process.env.GITHUB_ACTIONS ? '/chrono-racers/' : '/',
  build: {
    target: 'es2022',
    rollupOptions: { output: { manualChunks: { 'react-vendor': ['react', 'react-dom', 'zustand'], 'three-engine': ['three', '@react-three/fiber', '@react-three/drei'] } } },
  },
})
