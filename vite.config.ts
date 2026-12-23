import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import type { UserConfig } from 'vite'
import { defineConfig } from 'vitest/config'

/**
 * L'app è per il telefono, dove il puntatore non esiste: ogni componente risponde solo al tocco.
 * HeroUI ha gli stati hover in ogni componente, quindi si tolgono qui, una volta per tutti, e non uno per uno.
 */
const soloAlTocco: UserConfig['css'] = {
  postcss: {
    plugins: [
      {
        postcssPlugin: 'solo-al-tocco',
        AtRule: {
          media: (regola) => {
            if (regola.params.includes('hover: hover')) regola.remove()
          },
        },
        Rule: (regola) => {
          const restano = regola.selectors.filter((s) => !/:hover|\[data-hovered/.test(s))
          if (restano.length === regola.selectors.length) return
          if (restano.length) regola.selectors = restano
          else regola.remove()
        },
      },
    ],
  },
}

export default defineConfig(({ mode }) => {
  // `npm run build:file`: tutto in un solo HTML, da aprire con un doppio clic e senza rete.
  const unFile = mode === 'file'
  return {
    // Percorsi relativi: la build funziona su Vercel, su GitHub Pages e aperta da una sottocartella.
    base: './',
    plugins: [react(), tailwindcss(), ...(unFile ? [viteSingleFile()] : [])],
    css: soloAlTocco,
    // L’anteprima del link serve solo al sito.
    publicDir: unFile ? false : 'public',
    build: { outDir: unFile ? 'dist-file' : 'dist' },
    test: { include: ['src/**/*.test.ts'] },
  }
})
