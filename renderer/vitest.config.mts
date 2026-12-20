import path from 'path'
import { pathToFileURL } from 'url'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import { makeIndexFilesPlugin } from './src/assets/vite-plugin-make-indexes'

export default defineConfig({
  plugins: [vue({ template: { transformAssetUrls: false } }), makeIndexFilesPlugin()],
  resolve: {
    alias: {
      '@specs': path.resolve(__dirname, './specs'),
      '@': path.resolve(__dirname, './src'),
      '@ipc': path.resolve(__dirname, '../ipc')
    }
  },
  test: {
    include: ['specs/**/*.test.ts'],
    setupFiles: ['./specs/vitest.setup.ts'],
    // where the app loads public/data from
    env: { BASE_URL: pathToFileURL(path.resolve(__dirname, 'public')).href + '/' }
  }
})
