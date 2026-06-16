import { defineConfig } from 'vitest/config'

// 仅测试纯逻辑（lib/state），node 环境，不加载 PWA/React 插件。
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
