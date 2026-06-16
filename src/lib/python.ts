// Pyodide 懒加载：仅首次点击「运行」时加载，由 service worker 缓存。仅纯 Python。
const PYODIDE_VERSION = 'v0.26.4'
const BASE = `https://cdn.jsdelivr.net/pyodide/${PYODIDE_VERSION}/full/`

interface PyodideLike {
  runPythonAsync: (code: string) => Promise<unknown>
  setStdout: (opt: { batched: (s: string) => void }) => void
  setStderr: (opt: { batched: (s: string) => void }) => void
}

declare global {
  interface Window {
    loadPyodide?: (opts: { indexURL: string }) => Promise<PyodideLike>
  }
}

let pyodidePromise: Promise<PyodideLike> | null = null

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve()
    const s = document.createElement('script')
    s.src = src
    s.onload = () => resolve()
    s.onerror = () => reject(new Error('Pyodide 脚本加载失败'))
    document.head.appendChild(s)
  })
}

async function getPyodide(): Promise<PyodideLike> {
  if (!pyodidePromise) {
    pyodidePromise = (async () => {
      await loadScript(BASE + 'pyodide.js')
      if (!window.loadPyodide) throw new Error('Pyodide 未就绪')
      return window.loadPyodide({ indexURL: BASE })
    })()
  }
  return pyodidePromise
}

/** 是否已开始加载（用于首次提示） */
export const pyodideStarted = () => pyodidePromise !== null

export interface RunResult {
  ok: boolean
  output: string
}

export async function runPython(code: string): Promise<RunResult> {
  let out = ''
  const append = (s: string) => {
    out += s + '\n'
  }
  try {
    const py = await getPyodide()
    py.setStdout({ batched: append })
    py.setStderr({ batched: append })
    const result = await py.runPythonAsync(code)
    if (result !== undefined && result !== null && out.trim() === '') {
      out += String(result)
    }
    return { ok: true, output: out.trimEnd() || '(运行完成，无输出)' }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return { ok: false, output: (out + msg).trim() }
  }
}
