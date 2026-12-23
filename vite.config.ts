/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages serves the app from /<repo>/; the deploy workflow sets BASE_PATH.
const base = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.BASE_PATH ?? '/'

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Kàyé',
        short_name: 'Kàyé',
        description: 'A retention-first learning app: recall, spacing and review first.',
        // Android colours the installed app's splash screen and system bars from these, before
        // (and outside) the page, so they match the dark theme's background.
        theme_color: '#17161c',
        background_color: '#17161c',
        // Full screen on Android: some phones paint the navigation bar white whatever the colours
        // above. Asking here, not from the page, avoids the browser's "how to exit" message.
        // Desktop and iPhone don't have this mode and open as a normal app window.
        display: 'fullscreen',
        orientation: 'portrait',
        start_url: base,
        scope: base,
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,ogg}'],
        // The evening streak reminder (periodic background sync); see public/reminder-sw.js.
        importScripts: ['reminder-sw.js'],
      },
    }),
  ],
  // The pictures, the equations and each unit are downloads of their own, all precached for offline use.
  build: { chunkSizeWarningLimit: 900 },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // GitHub's machine is a few times slower than a laptop.
    testTimeout: 20_000,
  },
})
