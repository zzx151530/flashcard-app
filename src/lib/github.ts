// GitHub Contents API 读写 —— 浏览器端直连 api.github.com（支持 CORS）。
// UTF-8 安全 base64，避免中文/代码乱码。复刻《实现说明书》第 8 节。
const API = 'https://api.github.com'

const headers = (pat: string) => ({
  Authorization: `Bearer ${pat}`,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
})

export const b64encode = (s: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(s)))

export const b64decode = (b: string) =>
  new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)))

export interface ReadResult<T> {
  data: T | null
  sha: string | undefined
}

export async function readJson<T>(
  pat: string,
  owner: string,
  repo: string,
  path: string,
): Promise<ReadResult<T>> {
  const r = await fetch(`${API}/repos/${owner}/${repo}/contents/${path}`, {
    headers: headers(pat),
    cache: 'no-store',
  })
  if (r.status === 404) return { data: null, sha: undefined }
  if (!r.ok) throw new Error(`读取 ${path} 失败：${r.status} ${r.statusText}`)
  const j = await r.json()
  return { data: JSON.parse(b64decode(j.content)) as T, sha: j.sha as string }
}

export async function writeJson(
  pat: string,
  owner: string,
  repo: string,
  path: string,
  obj: unknown,
  sha?: string,
): Promise<string> {
  const body = {
    message: `update ${path} @ ${new Date().toISOString()}`,
    content: b64encode(JSON.stringify(obj, null, 2)),
    ...(sha ? { sha } : {}),
  }
  const r = await fetch(`${API}/repos/${owner}/${repo}/contents/${path}`, {
    method: 'PUT',
    headers: headers(pat),
    body: JSON.stringify(body),
  })
  if (!r.ok) {
    let detail = ''
    try {
      detail = (await r.json())?.message ?? ''
    } catch {
      /* ignore */
    }
    throw new Error(`写入 ${path} 失败：${r.status} ${detail}`)
  }
  return (await r.json()).content.sha as string
}
