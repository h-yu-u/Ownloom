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
      // About one point under the main baseline after page tests (lines 80.7%, branches
      // 80.6%, functions 66.5%). Mounted pages expose their template handlers as functions,
      // so function coverage reads lower than before they were loaded at all.
      thresholds: { lines: 79, statements: 79, branches: 79, functions: 65 },
    },
  },
})
