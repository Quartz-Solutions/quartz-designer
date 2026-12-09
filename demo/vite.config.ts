import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const src = (p: string) => fileURLToPath(new URL(`../packages/${p}`, import.meta.url))

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@quartz-solutions/designer-core': src('core/src/index.ts'),
      '@quartz-solutions/designer-element/define': src('element/src/define.ts'),
      '@quartz-solutions/designer-element': src('element/src/index.ts'),
      '@quartz-solutions/designer-vue': src('vue/src/index.ts'),
    },
  },
  build: { rollupOptions: { input: { vanilla: fileURLToPath(new URL('index.html', import.meta.url)), vue: fileURLToPath(new URL('vue.html', import.meta.url)) } } },
  server: { port: 5194 },
})
