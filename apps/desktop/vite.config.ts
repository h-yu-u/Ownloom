import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    host: '127.0.0.1',
    port: 1420,
    strictPort: true,
    proxy: process.env.MLX_STUDIO_DEV_RUNTIME_URL
      ? {
          '/runtime-proxy': {
            target: process.env.MLX_STUDIO_DEV_RUNTIME_URL,
            changeOrigin: true,
            rewrite: (path) => path.replace(/^\/runtime-proxy/, ''),
          },
        }
      : undefined,
  },
  clearScreen: false,
  test: {
    environment: 'jsdom',
    include: ['src/**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      exclude: ['src/**/*.spec.ts', 'src/**/*.generated.*', 'src/test-fixtures/**'],
      reporter: ['text-summary', 'json-summary'],
      reportsDirectory: '../../.build/coverage/frontend',
      // About one point under the 2026-12-12 baseline; raise as coverage grows.
      thresholds: { lines: 71, statements: 71, branches: 79, functions: 69 },
    },
  },
})
