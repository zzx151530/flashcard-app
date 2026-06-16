// 轻量代码高亮（无依赖，正则分词）。代码块固定深色面板，故用深色语法配色。
export interface Token {
  text: string
  color?: string
}

const COLOR = {
  keyword: 'oklch(0.72 0.16 300)',
  fn: 'oklch(0.72 0.13 254)',
  string: 'oklch(0.70 0.14 150)',
  number: 'oklch(0.76 0.13 60)',
  comment: 'oklch(0.55 0.01 260)',
}

const PY = new Set([
  'def', 'class', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'not',
  'and', 'or', 'import', 'from', 'as', 'with', 'try', 'except', 'finally',
  'lambda', 'None', 'True', 'False', 'pass', 'break', 'continue', 'yield',
  'global', 'nonlocal', 'is', 'del', 'raise', 'assert', 'async', 'await',
])

const JS = new Set([
  'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while',
  'in', 'of', 'new', 'class', 'import', 'from', 'export', 'default', 'async',
  'await', 'try', 'catch', 'finally', 'typeof', 'instanceof', 'null',
  'undefined', 'true', 'false', 'this', 'void', 'switch', 'case', 'break',
])

function keywords(lang: string): Set<string> {
  const l = lang.toLowerCase()
  if (l.startsWith('py')) return PY
  if (l.startsWith('js') || l.startsWith('ts')) return JS
  return new Set<string>()
}

// 标点逐字符匹配（不用 +），避免贪婪吞掉后续的引号或注释起始符。
const RE =
  /(#[^\n]*|\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b\d[\d_.]*\b)|([A-Za-z_$][\w$]*)|(\s+|[^\sA-Za-z0-9_$])/g

export function highlight(code: string, lang = ''): Token[] {
  const kw = keywords(lang)
  const out: Token[] = []
  RE.lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = RE.exec(code))) {
    if (m[1]) out.push({ text: m[1], color: COLOR.comment })
    else if (m[2]) out.push({ text: m[2], color: COLOR.string })
    else if (m[3]) out.push({ text: m[3], color: COLOR.number })
    else if (m[4]) {
      if (kw.has(m[4])) out.push({ text: m[4], color: COLOR.keyword })
      else if (code[RE.lastIndex] === '(') out.push({ text: m[4], color: COLOR.fn })
      else out.push({ text: m[4] })
    } else out.push({ text: m[5] ?? '' })
  }
  return out
}
