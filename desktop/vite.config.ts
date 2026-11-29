import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const dir = fileURLToPath(new URL('.', import.meta.url))
const web = resolve(dir, '../web')
const require = createRequire(import.meta.url)

// La interfaz vive en web/. Sus paquetes se resuelven desde desktop/node_modules
// para no obligar a instalar la web solo por abrir el escritorio.
function pkg(name: string) {
  let current = dirname(require.resolve(name))

  for (let i = 0; i < 6; i++) {
    const file = join(current, 'package.json')

    if (existsSync(file)) {
      const info = JSON.parse(readFileSync(file, 'utf8')) as { name?: string }

      if (info.name === name) return current
    }

    current = dirname(current)
  }

  throw new Error(`No encuentro el paquete ${name}`)
}

export default defineConfig({
  root: web,
  base: './',
  plugins: [react()],
  define: { __DEMO__: JSON.stringify(false) },
  resolve: {
    alias: {
      react: pkg('react'),
      'react-dom': pkg('react-dom'),
      dompurify: pkg('dompurify'),
      marked: pkg('marked'),
      'qrcode-generator': pkg('qrcode-generator')
    },
    dedupe: ['react', 'react-dom']
  },
  server: {
    host: '127.0.0.1',
    port: 5174,
    strictPort: true,
    fs: { allow: [resolve(dir, '..'), dir] }
  },
  build: {
    outDir: resolve(dir, 'renderer-dist'),
    emptyOutDir: true
  }
})
