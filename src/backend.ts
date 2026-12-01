/** Thin wrapper over the platform `db` + `user` capabilities. Resolves null when not running inside Claude (e.g. on your own computer). */
export type DocSnap = { id: string; exists: boolean; data(): Record<string, unknown> | undefined }
export type QuerySnap = { docs: DocSnap[] }
export interface DocRef { get(): Promise<DocSnap>; set(d: Record<string, unknown>): Promise<void>; delete(): Promise<void> }
export interface ColRef { onSnapshot(next: (s: QuerySnap) => void, error?: (e: unknown) => void): () => void }
export interface Db { doc(path: string): DocRef; collection(path: string): ColRef }
export interface Backend { db: Db; uid: string }

type ClaudeGlobal = { claude?: { use?: (name: string) => Promise<unknown> } }

export async function getBackend(): Promise<Backend | null> {
  const c = (window as unknown as ClaudeGlobal).claude
  if (!c?.use) return null
  try {
    const timeout = new Promise<null>(r => setTimeout(() => r(null), 10000))
    const got = await Promise.race([Promise.all([c.use('db'), c.use('user')]), timeout])
    if (!got) return null
    const [db, user] = got as [Db | null, { id?: () => Promise<string | null> } | null]
    if (!db || !user?.id) return null
    const uid = await user.id()
    return uid ? { db, uid } : null
  } catch { return null }
}

export interface PlaceDoc { name: string; lat: number; lng: number; at: number }
export type PlacesByUser = Record<string, Record<string, PlaceDoc>>
export type RatingsByUser = Record<string, Record<string, number>>

export const statePath = (uid: string) => `data/users/${uid}/state`
