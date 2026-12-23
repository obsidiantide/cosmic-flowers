import { fileURLToPath } from 'node:url'
import { defineConfig, type Connect, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

const page = (path: string) => fileURLToPath(new URL(path, import.meta.url))

/** `/` is the 3D home page, every other address belongs to the shop app (vercel.json does the same online). */
const shopRoutes = (): Plugin => {
  const route: Connect.NextHandleFunction = (req, _res, next) => {
    const path = (req.url ?? '/').split('?')[0]
    if (path !== '/' && !/[.@]/.test(path) && req.headers.accept?.includes('text/html')) req.url = '/shop.html'
    next()
  }
  return {
    name: 'shop-routes',
    configureServer: (server) => void server.middlewares.use(route),
    configurePreviewServer: (server) => void server.middlewares.use(route),
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), shopRoutes()],
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: { input: { home: page('index.html'), shop: page('shop.html') } },
  },
})
