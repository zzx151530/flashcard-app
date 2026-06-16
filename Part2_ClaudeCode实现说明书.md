# Part 2 · Claude Code 实现说明书

> 目标交付物:一个纯前端 PWA(React + TypeScript),用 FSRS 做间隔重复,内容只读、进度经 GitHub 同步,可加到手机/iPad 主屏离线使用。**运行时无后端、无大模型调用**。
> 用法:把本文件整篇喂给 Claude Code 作为规格,再用文末的「启动提示词」开工。若你在 Part 1 已得到满意的 UI 截图,一并喂给它当视觉参照,还原度更高。

---

## 1. 概述与硬约束

- 单用户、个人自用、移动优先(手机 + iPad 竖屏)。
- 内容(卡片+题目)是提前生成的静态 `content.json`,App 只读。
- 学习进度 / 错题存 `progress.json`,经 GitHub API 读写,实现跨设备同步。
- 间隔重复用 **ts-fsrs**(客户端运行)。
- 评分用四向滑动手势。
- **没有任何"每日学习上限"**:新卡按需拉取,复习不设上限。
- 每道题都必须显示解析。

---

## 2. 技术栈(明确,请照此选型)

- 构建:**Vite + React + TypeScript**
- 样式:**Tailwind CSS**
- 间隔重复:**ts-fsrs**
- 本地存储:**IndexedDB**(用 `idb` 封装)——存令牌、内容缓存、进度工作副本,保证离线可用
- 状态管理:**zustand**(轻量)
- 滑动手势 + 拖拽反馈:**framer-motion**(用 `drag` + `onDragEnd` 判方向)
- PWA:**vite-plugin-pwa**(自动生成 manifest + service worker,支持离线与"加到主屏")
- 同步:直接用 **fetch 调 GitHub Contents API**(浏览器端,api.github.com 支持 CORS)

---

## 3. 仓库与部署

- **公开仓库 `flashcard-app`**:放本项目源码。用 GitHub Actions 构建后部署到 **GitHub Pages**(免费仅支持公开仓库)。源码公开无妨,不含任何秘密。
- **私有仓库 `flashcard-data`**:放 `content.json` 与 `progress.json`。App 运行时用用户的细粒度 PAT 通过 API 读写,数据始终私有。
- 访问令牌:**用户自己**在 GitHub 生成一个**细粒度 PAT**,仅授权 `flashcard-data` 仓库的 **Contents 读写**权限;在 App 设置页粘贴一次,存入 IndexedDB,只留在本机。代码里**绝不硬编码任何令牌**。

`.github/workflows/deploy.yml`:在 push 到 main 时用 Node 构建 `dist/` 并发布到 Pages。注意 Vite 的 `base` 要设为 `/flashcard-app/`(项目页路径)。

---

## 4. 目录结构(建议)

```
flashcard-app/
  index.html
  vite.config.ts            # 含 vite-plugin-pwa 与 base 配置
  tailwind.config.js
  package.json
  public/icons/             # PWA 图标
  .github/workflows/deploy.yml
  src/
    main.tsx
    App.tsx                 # 路由 + 底部 Tab
    types.ts                # Card/Question/Progress 等类型
    lib/
      github.ts             # GitHub Contents API 读写(含 UTF-8 base64)
      sync.ts               # 拉取/推送编排、冲突处理
      srs.ts                # ts-fsrs 封装、手势→Rating、队列构建
      db.ts                 # IndexedDB(idb)封装
      grading.ts            # 选择/填空判分、答案归一化
    state/store.ts          # zustand:内容、进度、同步状态
    screens/
      Home.tsx
      Review.tsx            # 核心:四向滑动复习
      Quiz.tsx
      WrongAnswers.tsx
      Stats.tsx
      Settings.tsx          # 令牌、同步、学科开关、导出
    components/
      SwipeCard.tsx         # framer-motion 拖拽卡片
      BottomTabs.tsx
      QuestionCard.tsx
      ...
```

---

## 5. 数据模型

### content.json(只读,Part 3 生成)
层级:`decks → modules → knowledgePoints → { cards, questions }`。

```ts
type Content = {
  version: string;
  decks: {
    id: string; name: string;
    modules: {
      id: string; name: string;
      knowledgePoints: {
        id: string; name: string;
        cards: { id: string; front: string; back: string; note?: string }[];
        questions: Question[];
      }[];
    }[];
  }[];
};

type Question =
  | { id: string; kpId: string; type: 'mcq'; stem: string; options: string[]; answer: number; explanation: string }   // answer = 正确项下标
  | { id: string; kpId: string; type: 'cloze'; stem: string; answer: string[]; explanation: string }                   // answer = 可接受答案数组
  | { id: string; kpId: string; type: 'short'; stem: string; answer: string; explanation: string };                    // answer = 标准参考答案
```

### progress.json(读写,同步)
卡片进度对象**直接镜像 ts-fsrs 的 Card 形状**(避免来回映射),其中 `due`/`last_review` 序列化为 ISO 字符串:

```ts
type StoredCard = {
  // 来自 ts-fsrs Card:due, stability, difficulty, elapsed_days,
  // scheduled_days, reps, lapses, state, last_review
  due: string; stability: number; difficulty: number;
  elapsed_days: number; scheduled_days: number;
  reps: number; lapses: number; state: number; last_review: string | null;
};

type Progress = {
  cards: Record<string, StoredCard>;     // key = card.id
  wrongAnswers: { questionId: string; myAnswer: string; wrongAt: string; resolved: boolean }[];
  reviewLog: { cardId: string; rating: number; reviewedAt: string }[];  // 可选,做统计/将来训练参数
  lastSync: string;
};
```

未在 `progress.cards` 里出现的卡 = 还没学过的新卡(`state` 视为 New)。

---

## 6. 模块规格

### 6.1 同步层(`github.ts` + `sync.ts`)
- **读**:`GET /repos/{owner}/{repo}/contents/{path}`,带 `Authorization: Bearer <PAT>`。响应含 base64 `content` 和 `sha`。**保存 sha**,更新时要用。
- **写**:`PUT /repos/{owner}/{repo}/contents/{path}`,body `{ message, content: <base64>, sha: <上次的 sha> }`。
- **UTF-8 base64**:中文/代码必须正确编解码(见第 8 节片段),否则乱码。
- **时机**:App 启动 → 拉取 `content.json`(可缓存到 IndexedDB)+ `progress.json`;学习过程中改动先写 IndexedDB;**退出/切后台(visibilitychange=hidden)防抖推送**一次;设置页提供「立即同步」按钮兜底。
- **冲突**:单用户极少两端同时改。推送前先 GET 最新 sha;若远端 `lastSync` 比本地新,做一次浅合并(进度取较新的 `last_review`,错题按 questionId 去重合并),再推送。失败给明确提示,不静默丢数据。

### 6.2 间隔重复(`srs.ts`)
- 初始化:`const scheduler = fsrs(generatorParameters({ request_retention: 0.9, enable_fuzz: true, enable_short_term: true, learning_steps: ['1m','10m'] }))`(参数可调)。
- 手势 → 评分映射:**左=Again(1) · 下=Hard(2) · 右=Good(3) · 上=Easy(4)**。
- 复习一张:取 StoredCard(无则 `createEmptyCard()`)→ 反序列化日期 → `scheduler.next(card, new Date(), rating)` → 写回 `result.card`(再序列化)+ 追加 reviewLog。
- 复习队列:`due <= now` 的已学卡 +(用户在复习页主动「再来一组新卡」时)从所选学科未学知识点里取 N 张新卡。无每日上限。

### 6.3 复习会话(`Review.tsx` + `SwipeCard.tsx`)
- 卡片点击翻面;**翻到背面后才允许滑动评分**。
- framer-motion:`drag` 自由拖动,`onDrag` 时根据位移主方向显露对应边缘色块+文案(左红"重来"/下橙"有点难"/右绿"记住了"/上蓝"太简单");`onDragEnd` 若超过阈值则判定该方向 → 提交评分 → 下一张,否则回弹。
- 顶部细进度条 + 「本轮剩余 N」。

### 6.4 刷题与判分(`Quiz.tsx` + `grading.ts`)
- 选学科/模块或「随机一组」。
- **选择题**:点选 → 比对 `answer` 下标 → 即时对错高亮 + 展开解析。
- **填空题**:输入 → 提交 → 归一化(trim、小写、压缩空白、可选去尾标点)后与 `answer[]` 任一匹配 → 对错 + 解析。
- **简答题**:提交 → 展开「参考答案 + 解析」→ 用户点「我对了 / 我错了」自评。
- 选择/填空判错、或简答自评「我错了」→ 写入 `wrongAnswers`。
- 每种题型都必须渲染 `explanation`。

### 6.5 错题集(`WrongAnswers.tsx`)
- 列表(题干摘要 + 学科标签 + 时间);可按学科筛选。
- 详情:完整题、我的错答、正确答案、解析。
- 操作:标记 `resolved=true`(可隐藏已掌握)、单条删除、批量删除。

### 6.6 统计(`Stats.tsx`)
- 复习热力图(按 reviewLog 按天聚合)、各学科掌握度(已学/总数或按 state)、近期正确率。

---

## 7. 设置页与令牌(`Settings.tsx`)
- 字段:仓库 owner、私有仓库名、PAT(密码型输入、带遮罩)。保存到 IndexedDB。
- 「测试连接」按钮:用令牌试读一次 content.json,成功给绿勾。
- 学科开关、「立即同步」+ 上次同步时间、「导出数据」(下载 progress.json)。
- 安全提示文案:令牌仅存本机、请用只授权该数据仓库 Contents 的细粒度 PAT。
- **不要**出现任何"每日上限"类设置。

---

## 8. 关键参考片段(易错处,照此实现)

**GitHub 读写(UTF-8 安全的 base64):**
```ts
const API = 'https://api.github.com';
const headers = (pat: string) => ({
  Authorization: `Bearer ${pat}`,
  Accept: 'application/vnd.github+json',
});
const b64encode = (s: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const b64decode = (b: string) =>
  new TextDecoder().decode(Uint8Array.from(atob(b), c => c.charCodeAt(0)));

export async function readJson(pat: string, owner: string, repo: string, path: string) {
  const r = await fetch(`${API}/repos/${owner}/${repo}/contents/${path}`, { headers: headers(pat) });
  if (r.status === 404) return { data: null, sha: undefined };
  if (!r.ok) throw new Error(`read ${path}: ${r.status}`);
  const j = await r.json();
  return { data: JSON.parse(b64decode(j.content)), sha: j.sha as string };
}

export async function writeJson(pat: string, owner: string, repo: string, path: string, obj: unknown, sha?: string) {
  const body = { message: `update ${path}`, content: b64encode(JSON.stringify(obj, null, 2)), sha };
  const r = await fetch(`${API}/repos/${owner}/${repo}/contents/${path}`,
    { method: 'PUT', headers: headers(pat), body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`write ${path}: ${r.status}`);
  return (await r.json()).content.sha as string;
}
```

**ts-fsrs 应用一次评分:**
```ts
import { createEmptyCard, fsrs, generatorParameters, Rating, type Card } from 'ts-fsrs';
const scheduler = fsrs(generatorParameters({ enable_short_term: true, enable_fuzz: true }));

// gesture: 'left'|'down'|'right'|'up'
const RATING = { left: Rating.Again, down: Rating.Hard, right: Rating.Good, up: Rating.Easy };

function review(stored: StoredCard | undefined, gesture: keyof typeof RATING) {
  const card: Card = stored ? deserialize(stored) : createEmptyCard();
  const { card: next, log } = scheduler.next(card, new Date(), RATING[gesture]);
  return { stored: serialize(next), log }; // serialize: due/last_review -> ISO 字符串
}
```

**填空判分归一化:**
```ts
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.。,，!！?？]$/, '');
const isCloze = (input: string, accepted: string[]) => accepted.some(a => norm(a) === norm(input));
```

---

## 9. PWA 配置
- 用 vite-plugin-pwa,`registerType: 'autoUpdate'`,manifest 含 name/short_name/中文 description、`display: 'standalone'`、主题色、192/512 图标。
- service worker 预缓存应用外壳;`content.json`/`progress.json` 走运行时缓存 + 网络优先,保证离线能看已缓存内容、联网时同步。
- 提示:iOS 上"加到主屏"后以全屏 standalone 运行;后台推送不可靠,不依赖通知。

---

## 10. 增量构建顺序(请按里程碑逐步交付,每步可运行)
1. 脚手架:Vite+React+TS+Tailwind 跑起来,底部 4 Tab 路由空壳。
2. 数据层:types + db(idb)+ 一份本地 mock `content.json`,首页能列出学科/数量。
3. 复习核心:SwipeCard 四向手势 + ts-fsrs 调度 + 队列,先用本地数据跑通。
4. 刷题 + 判分 + 解析展示;错题写入。
5. 错题集页(筛选/详情/标记/删除/批量)。
6. 同步层:github.ts + sync.ts + 设置页令牌,接私有仓库,跑通拉取/推送/合并。
7. 统计页。
8. PWA 化 + GitHub Actions 部署到 Pages,手机实测加主屏。

---

## 11. 验收标准
- 手机/iPad 加主屏后全屏运行;断网能复习已缓存内容,联网自动同步。
- 四向滑动有清晰颜色/文案反馈,翻面后才可评分;评分正确驱动 FSRS 改 due。
- 三种题型均可作答、判分/自评,且都显示解析;错题正确入集、可删可标记。
- 进度在手机与 iPad 间经 GitHub 同步一致;令牌只存本机、不进任何仓库。
- 全程无后端、无大模型调用。

---

## 12. 启动提示词(粘进 Claude Code 开工)

```
我要做一个个人用的学习小卡 PWA,完整规格见我提供的《Part 2 · Claude Code 实现说明书》。请严格按其中的技术栈、目录结构、数据模型和参考片段实现,并按第 10 节的里程碑顺序推进,每个里程碑给我一个能本地运行的版本再继续。

现在从里程碑 1 开始:用 Vite + React + TypeScript + Tailwind 搭好脚手架,配好 vite-plugin-pwa 和 GitHub Pages 部署所需的 base 路径,做出底部四个 Tab(学习/刷题/错题/统计)的空路由骨架,先跑起来给我看。
```
