import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    lib: { entry: { index: 'src/index.ts', define: 'src/define.ts' }, formats: ['es'] },
    rollupOptions: { external: [/^lit/, /^@quartz-solutions\//] },
    sourcemap: true,
  },
})
