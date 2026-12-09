import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const src = (p: string) => fileURLToPath(new URL(`./packages/${p}`, import.meta.url))

export default defineConfig({
  resolve: {
    alias: {
      '@quartz-solutions/designer-core': src('core/src/index.ts'),
      '@quartz-solutions/designer-element': src('element/src/index.ts'),
    },
  },
  test: { environment: 'jsdom', include: ['packages/*/test/**/*.test.ts'] },
})
