/// <reference types="vitest/config" />
import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { handleOpenAqRequest } from './api/openaq.ts'

/*
  the service worker is our own file (src/sw.ts) so it can also handle
  periodic background sync for alerts. vite-plugin-pwa injects the list of
  build files into it so the app shell works offline.

  openaq blocks requests from browsers on other websites (cors) and its key must stay
  secret, so the app asks /openaq/... on its own address. during npm run dev and
  npm run preview this plugin answers those requests with the same handler vercel and
  netlify use (api/openaq.ts). the key is read here, on your computer, from
  OPENAQ_API_KEY in .env. it has no VITE_ prefix, so vite never puts it into the
  browser code.
*/
function openAqForwarding(apiKey: string | undefined): Plugin {
  const middleware: Connect.NextHandleFunction = (req, res, next) => {
    if (!req.url?.startsWith('/openaq/')) return next()
    const request = new Request(new URL(req.url, 'http://localhost'), { method: req.method })
    handleOpenAqRequest(request, apiKey)
      .then(async (response) => {
        res.statusCode = response.status
        response.headers.forEach((value, name) => res.setHeader(name, value))
        res.end(await response.text())
      })
      .catch(next)
  }
  return {
    name: 'saaf-hawa-openaq-forwarding',
    configureServer(server) {
      server.middlewares.use(middleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware)
    },
  }
}

/*
  puts the real address of the urdu font (with the hash vite adds to the file name)
  into the small script in index.html, so urdu visitors can start that download early.
  in dev mode the font is served from its source folder.
*/
const urduFontSource = '/src/assets/fonts/noto-nastaliq-urdu-wght-urdu-subset.woff2'

function urduFontPreload(): Plugin {
  return {
    name: 'saaf-hawa-urdu-font-preload',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        let url = urduFontSource
        if (ctx.bundle) {
          const asset = Object.values(ctx.bundle).find(
            (file) => file.type === 'asset' && /noto-nastaliq-urdu-.*\.woff2$/.test(file.fileName),
          )
          if (!asset) throw new Error('the urdu font was not found in the build')
          url = `/${asset.fileName}`
        }
        return html.replace('__URDU_FONT_URL__', url)
      },
    },
  }
}

export default defineConfig(({ mode }) => {
  /* read here on your computer or the build server, never put into the browser code */
  const openAqKey = loadEnv(mode, process.cwd(), '').OPENAQ_API_KEY
  return {
    define: {
      /*
      only whether a key is set (true or false), never the key itself. without a key
      the app does not ask for ground sensor data at all and simply says
      "No ground station nearby", instead of making a request that can only fail.
    */
      __OPENAQ_ENABLED__: JSON.stringify(Boolean(openAqKey)),
    },
    plugins: [
      openAqForwarding(openAqKey),
      urduFontPreload(),
      react(),
      tailwindcss(),
      VitePWA({
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        registerType: 'autoUpdate',
        injectRegister: false,
        manifest: {
          id: '/',
          name: 'Saaf Hawa: Air Quality Pakistan',
          short_name: 'Saaf Hawa',
          description:
            'Air quality and smog forecasts for cities across Pakistan, with health advice and a smog risk estimate.',
          lang: 'en',
          dir: 'ltr',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          orientation: 'any',
          background_color: '#eef5f8',
          theme_color: '#0f766e',
          categories: ['weather', 'health', 'utilities'],
          icons: [
            { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            {
              src: '/icons/maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        injectManifest: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
          /* the urdu font is cached when it is first used (src/sw.ts), not for everyone */
          globIgnores: ['**/noto-nastaliq-urdu-*.woff2'],
        },
        devOptions: {
          enabled: false,
          type: 'module',
        },
      }),
    ],
    build: {
      target: 'es2022',
      sourcemap: false,
    },
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts', 'api/**/*.test.ts'],
      setupFiles: ['src/test/setup.ts'],
    },
  }
})
