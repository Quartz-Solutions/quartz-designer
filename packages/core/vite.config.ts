import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    lib: { entry: { index: 'src/index.ts', 'render-entry': 'src/render-entry.ts' }, formats: ['es'] },
    rollupOptions: { external: ['moveable', 'qrcode-generator'] },
    sourcemap: true,
  },
})
