/** Client for the SafeHer server (server/index.ts). When the server is not reachable the app falls back to its offline/prototype mode. */
const BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? '') + '/api'
const TK = 'sh.token'
export const getToken = () => { try { return localStorage.getItem(TK) } catch { return null } }
export const setToken = (t: string | null) => { try { t ? localStorage.setItem(TK, t) : localStorage.removeItem(TK) } catch { /* ignore */ } }

let onExpired: (() => void) | null = null
export const setExpiredHandler = (fn: (() => void) | null) => { onExpired = fn }

export class ApiError extends Error { constructor(public status: number, msg: string) { super(msg) } }

export async function api<T = Record<string, unknown>>(method: string, path: string, body?: unknown): Promise<T> {
  const token = getToken()
  let res: Response
  try {
    res = await fetch(BASE + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch { throw new ApiError(0, 'Can’t reach the server. Check your connection.') }
  let data: Record<string, unknown> = {}
  try { data = await res.json() } catch { /* empty body */ }
  if (res.status === 401 && token && !path.startsWith('/auth/')) { onExpired?.(); throw new ApiError(401, 'Your session expired. Please log in again.') }
  if (!res.ok) throw new ApiError(res.status, (data.error as string) || 'Something went wrong')
  return data as T
}

/** True when the SafeHer server answers on /api/health. */
export async function serverAvailable(): Promise<boolean> {
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 2500)
    const r = await fetch(BASE + '/health', { signal: ctl.signal }); clearTimeout(t)
    return r.ok && (await r.json()).ok === true
  } catch { return false }
}
