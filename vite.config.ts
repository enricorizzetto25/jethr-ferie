import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ mode }) => {
  // `npm run build:file`: tutto in un solo HTML, da aprire con un doppio clic e senza rete.
  const unFile = mode === 'file'
  return {
    // Percorsi relativi: la build funziona su Vercel, su GitHub Pages e aperta da una sottocartella.
    base: './',
    plugins: [react(), tailwindcss(), ...(unFile ? [viteSingleFile()] : [])],
    build: { outDir: unFile ? 'dist-file' : 'dist' },
    test: { include: ['src/**/*.test.ts'] },
  }
})
