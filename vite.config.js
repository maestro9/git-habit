import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { viteSingleFile } from 'vite-plugin-singlefile'

// The production build is a single, self-contained HTML file so the app can be
// opened directly from the filesystem (file://) without a server.
function stripDevRedirect() {
  return {
    name: 'githabit-strip-dev-redirect',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        /<!-- githabit:dev-redirect:start -->[\s\S]*?<!-- githabit:dev-redirect:end -->/,
        '',
      )
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [vue(), stripDevRedirect(), viteSingleFile()],
  build: {
    target: 'es2020',
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
  },
})
