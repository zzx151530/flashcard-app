# Echo · 学习小卡

一个**纯前端 PWA**（React + TypeScript + Vite），用 [FSRS](https://github.com/open-spaced-repetition/ts-fsrs) 做间隔重复，内容只读、进度经 **GitHub 同步**，可加到手机/iPad 主屏离线使用。**运行时无后端、无大模型调用。**

- 四向滑动评分：**左=重来 · 下=有点难 · 右=记住了 · 上=太简单**
- 三种题型（选择 / 填空 / 简答），即时判分 + 必显解析，错题自动入集
- 没有任何「每日上限」；新卡按需拉取，复习不设上限
- 浅色 / 深色自动跟随系统；UI 严格还原《学习小卡》设计系统

### 增补的 12 项体验增强（全部离线可用，运行时无大模型）

- **发音朗读 (TTS)**：Web Speech API 朗读英文卡面/例句；无英文语音时按钮置灰优雅降级。
- **「写出来」作答模式**：有 `answerKey` 的卡先输入再比对（设置页可开关），其余仍为翻面卡。
- **浏览器内运行 Python**：`lang:'python' & runnable` 的卡用 Pyodide(WASM) 懒加载执行，SW 缓存，不拖慢首屏。
- **错题纳入间隔重复**：错题带 FSRS 调度，「复习错题」按到期取题；连续答对 2 次自动掌握。
- **撤销评分 + 难点卡 (leech)**：复习页一步撤销；`lapses≥8` 自动标「难点」，可在自定义学习筛出。
- **自定义 / 筛选学习**：按 学科 / 模块 / 卡状态 / 难点 临时拉一组练习，不影响正常到期队列。
- **Markdown 卡面 + 代码高亮**：卡背与题目解析支持 Markdown，代码块自研轻量高亮。
- **连续天数 + 热力图 + 到期预测**：首页连续天数、已复习数、明日到期；统计页 18 周热力图 + 未来 7 天到期。
- **全局搜索**：纯客户端全文检索卡片/题目，卡片可直接进单卡复习。
- **图像遮挡卡**：`image` + `masks` 遮住区域，翻面揭示（适合维度图）。
- **速记收集箱**：快速录入文字条目，同步到私有仓库 `inbox.json`（扩写成卡在 Part 3）。
- **例句 + 正反双向卡（Part 3 字段预留）**：App 侧已能渲染 `example`，双向卡当两张普通卡调度。

## 技术栈

Vite · React · TypeScript · Tailwind CSS · ts-fsrs · IndexedDB(idb) · zustand · framer-motion · vite-plugin-pwa

## 本地开发

```bash
npm install
npm run dev        # http://localhost:5173 ，未配置 GitHub 时用内置 public/content.json
npm run build      # 生产构建（产物在 dist/）
npm run preview    # 预览构建产物
npm test           # 单元测试（Vitest，43 例：判分/FSRS/同步合并/统计派生…）
npm run gen:icons  # 重新生成 PWA 图标（已生成，一般无需运行）
```

测试：`npm test` 跑纯逻辑单元测试；`scripts/e2e.py` 是 Playwright 端到端脚本（覆盖四向评分、三题型、错题闭环、学科开关、持久化等 16 项断言，需先 `npm run dev` 起本地服务）。

未连接 GitHub 时，App 会读取内置的 `public/content.json`，进度只存在本机 IndexedDB —— 可以完整体验全部功能。

## 目录

```
src/
  App.tsx               路由 + 四 Tab
  types.ts              Card/Question/Progress 等数据模型
  lib/
    github.ts           GitHub Contents API 读写（UTF-8 base64）
    sync.ts             拉取/推送编排、浅合并冲突处理、本地回退
    srs.ts              ts-fsrs 封装、手势→Rating、序列化
    db.ts               IndexedDB（idb）封装
    grading.ts          选择/填空判分、答案归一化
    content.ts          内容索引、填空解析
    format.ts           日期/问候/连续天数/相对时间
  state/
    store.ts            zustand：内容、进度、设置、同步状态
    selectors.ts        学科统计、复习队列、错题分组、统计派生
  screens/              Home / Review / Quiz / WrongAnswers / WrongDetail / Stats(+Settings)
  components/           SwipeCard 逻辑在 Review、BottomTabs、AppFrame、Icons、Toast…
public/
  content.json          只读内容（mock，可替换 / 改由私有仓库提供）
  icons/                PWA 图标
.github/workflows/deploy.yml   push 到 main 自动构建并发布到 GitHub Pages
```

---

## 你需要亲自操作的部分（按顺序）

代码已全部写好并验证。要让跨设备同步与线上访问生效，需要在 GitHub 上做以下一次性配置：

### 1. 建两个仓库
- **公开仓库 `flashcard-app`**：放本项目源码（源码公开无妨，不含任何秘密）。
- **私有仓库 `flashcard-data`**：放学习数据。先把本仓库的 `public/content.json` 复制进去，命名为根目录的 `content.json`。`progress.json`（进度）与 `inbox.json`（收集箱）不用手动建，App 首次同步会自动创建。

> 仓库名可改。若源码仓库不叫 `flashcard-app`，部署时 Actions 会自动用实际仓库名作为 base 路径（见 `deploy.yml`）。

### 2. 推送源码并开启 Pages
```bash
git init
git add .
git commit -m "Echo flashcard app"
git branch -M main
git remote add origin https://github.com/<你的ID>/flashcard-app.git
git push -u origin main
```
然后在该仓库 **Settings → Pages → Build and deployment → Source 选 “GitHub Actions”**。
推送后工作流会自动构建并发布到 `https://<你的ID>.github.io/flashcard-app/`。

### 3. 生成细粒度 PAT
GitHub → Settings → Developer settings → **Fine-grained personal access tokens** → Generate：
- **Repository access**：只选 `flashcard-data` 这一个仓库。
- **Permissions → Repository permissions → Contents：Read and write**。
- 生成后复制令牌（只显示一次）。

### 4. 在 App 设置页连接
打开线上地址（或本地），进入 **统计 Tab → 连接数据仓库**：
- 仓库所有者 = 你的 GitHub ID
- 私有仓库名 = `flashcard-data`
- 访问令牌 = 刚生成的 PAT
- 点 **测试连接** 出现成功提示，再点 **立即同步**。

令牌只保存在本机 IndexedDB，**绝不进入任何仓库**。

### 5. 加到主屏
手机/iPad 用 Safari/Chrome 打开线上地址 → 分享 → **添加到主屏幕**，即可全屏 standalone 运行，断网也能复习已缓存内容，联网自动同步。

---

## 隐私与安全
- 运行时**没有后端、没有大模型调用**，全部逻辑在浏览器内完成。
- 数据读写直接走 `api.github.com`（浏览器端，支持 CORS）。
- PAT 仅存浏览器本机；请务必使用**仅授权 `flashcard-data` 仓库 Contents 读写**的细粒度令牌。
