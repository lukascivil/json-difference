/// <reference types='vitest' />
// Packages
import { defineConfig } from 'vite'
import dts from 'vite-plugin-dts'
import * as path from 'path'
import { viteStaticCopy } from 'vite-plugin-static-copy'

export default defineConfig({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/libs/json-difference',
  resolve: { tsconfigPaths: true },
  plugins: [
    dts({ entryRoot: 'src', tsconfigPath: path.join(import.meta.dirname, 'tsconfig.lib.json'), pathsToAliases: false }),
    // CHANGELOG.md was excluded by .nxignore under the old nxCopyAssetsPlugin
    viteStaticCopy({ targets: [{ src: ['*.md', '!CHANGELOG.md'], dest: '.' }] })
  ],
  build: {
    emptyOutDir: true,
    reportCompressedSize: true,
    commonjsOptions: {
      transformMixedEsModules: true
    },
    lib: {
      entry: 'src/index.ts',
      name: 'json-difference',
      fileName: 'index',
      formats: ['es', 'cjs', 'umd']
    }
  }
})
