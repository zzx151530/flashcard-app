import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages 项目页路径。若你的源码仓库不叫 flashcard-app，
// 部署时用环境变量覆盖： BASE_PATH=/你的仓库名/ npm run build
const base = process.env.BASE_PATH ?? '/flashcard-app/'

// https://vitejs.dev/config/
export default defineConfig(({ command }) => ({
  // 开发用根路径，构建产物用项目页路径
  base: command === 'serve' ? '/' : base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/apple-touch-icon.png', 'icons/favicon.svg'],
      manifest: {
        name: 'Echo · 学习小卡',
        short_name: 'Echo',
        description: '高效、克制的间隔重复学习小卡，离线可用，进度经 GitHub 同步。',
        lang: 'zh-CN',
        theme_color: '#2f6fe0',
        background_color: '#eceef0',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // 新版本立即接管，减少加到主屏后的缓存滞后
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        // content.json / progress.json 走网络优先，离线回落缓存
        runtimeCaching: [
          {
            urlPattern: ({ url }) => /\.(?:json)$/.test(url.pathname),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'echo-data',
              networkTimeoutSeconds: 6,
              expiration: { maxEntries: 16, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          {
            // Pyodide（浏览器内运行 Python）：首次运行后缓存，离线可复用
            urlPattern: ({ url }) => url.origin === 'https://cdn.jsdelivr.net',
            handler: 'CacheFirst',
            options: {
              cacheName: 'pyodide',
              expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 90 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
}))
