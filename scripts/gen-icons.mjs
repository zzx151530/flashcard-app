// 生成 PWA 图标：用品牌 SVG（蓝底白书）栅格化为各尺寸 PNG。
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const outDir = join(here, '..', 'public', 'icons')
mkdirSync(outDir, { recursive: true })

const BLUE = '#2f6fe0'

const book = (cx, scale, sw) =>
  `<g transform="translate(${cx},${cx}) scale(${scale})" stroke="#fff" stroke-width="${sw}" fill="none" stroke-linecap="round" stroke-linejoin="round">
     <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
     <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
   </g>`

// 普通图标：圆角蓝底 + 居中书，书占 ~50%
const standard = (size) => {
  const rx = Math.round(size * 0.22)
  const glyph = size * 0.5
  const scale = glyph / 24
  const cx = (size - glyph) / 2
  const sw = 2.1
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
    <rect width="${size}" height="${size}" rx="${rx}" fill="${BLUE}"/>
    ${book(cx, scale, sw)}
  </svg>`
}

// maskable：满铺蓝底（无圆角）+ 更小的书（安全区 ~60%）
const maskable = (size) => {
  const glyph = size * 0.42
  const scale = glyph / 24
  const cx = (size - glyph) / 2
  const sw = 2.1
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
    <rect width="${size}" height="${size}" fill="${BLUE}"/>
    ${book(cx, scale, sw)}
  </svg>`
}

const render = (svg, file) =>
  sharp(Buffer.from(svg)).png().toFile(join(outDir, file))

await Promise.all([
  render(standard(192), 'icon-192.png'),
  render(standard(512), 'icon-512.png'),
  render(maskable(512), 'icon-512-maskable.png'),
  render(standard(180), 'apple-touch-icon.png'),
])

console.log('✓ icons generated in public/icons')
