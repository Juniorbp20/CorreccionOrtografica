/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Ortografía',
        short_name: 'Ortografía',
        description: 'Aprende ortografía jugando, en español, inglés, portugués y francés.',
        lang: 'es',
        start_url: '/',
        display: 'standalone',
        background_color: '#f6f4ff',
        theme_color: '#6c4cf5',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
  },
})
