// Packages
import { defineConfig } from 'vite'
import dts from 'vite-plugin-dts'
import * as path from 'path'
import fs from 'fs'
import { viteStaticCopy } from 'vite-plugin-static-copy'

const version: string = JSON.parse(fs.readFileSync('libs/json-difference/package.json', 'utf-8')).version

export default defineConfig({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/json-difference',
  resolve: { tsconfigPaths: true },
  plugins: [
    dts({ entryRoot: 'src', tsconfigPath: path.join(import.meta.dirname, 'tsconfig.lib.json'), pathsToAliases: false }),
    viteStaticCopy({
      targets: [
        // CHANGELOG.md was excluded by .nxignore under the old nxCopyAssetsPlugin
        { src: ['*.md', '!CHANGELOG.md'], dest: '.' },
        // prepare-to-s3.ts reads the version from dist.browser/package.json
        { src: 'package.json', dest: '.' }
      ]
    })
  ],
  build: {
    // ES2019 keeps the bundle parseable by webpack 4 (Nuxt 2, Vue CLI 4), which rejects `??` and `?.`
    target: 'es2019',
    outDir: 'dist.browser',
    emptyOutDir: true,
    lib: {
      entry: 'src/index.ts',
      name: 'json-difference',
      fileName: `json-difference-${version}`,
      formats: ['es', 'cjs', 'umd']
    }
  }
})
