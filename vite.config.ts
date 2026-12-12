import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Amplify injects AMPLIFY_BACKEND_* for local run and cloud deploys (safe publishable values).
  envPrefix: ['VITE_', 'AMPLIFY_'],
  resolve: {
    alias: {
      '@': path.resolve(rootDir, './src'),
      '@backend': path.resolve(rootDir, './backend'),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/unit/**/*.{test,spec}.{ts,tsx}', 'src/**/*.{test,spec}.{ts,tsx}'],
    exclude: ['node_modules', 'dist', 'tests/e2e'],
    globals: true,
  },
})
