// SQLite through Node's built-in `node:sqlite` (Node 22.13 or newer). Nothing to compile: no Python, no Visual Studio C++ tools.
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const file = process.env.DB_FILE ?? join(here, 'data', 'safeher.db')
if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
const raw = new DatabaseSync(file)
raw.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')
raw.exec(readFileSync(join(here, 'schema.sql'), 'utf8'))

type Param = unknown // numbers, text, null, or one object of named parameters ({ me: 1 } for @me)
interface Stmt { run(...p: Param[]): { changes: number | bigint; lastInsertRowid: number | bigint }; get(...p: Param[]): unknown; all(...p: Param[]): unknown[] }

let depth = 0
/** Same shape the rest of the server already uses: db.prepare(sql).run/get/all, db.exec(sql), db.transaction(fn)(). */
export const db = {
  prepare: (sql: string): Stmt => raw.prepare(sql) as unknown as Stmt,
  exec: (sql: string) => { raw.exec(sql) },
  /** Runs fn all-or-nothing. A transaction inside another one becomes a savepoint. */
  transaction<T>(fn: () => T): () => T {
    return () => {
      const outer = depth === 0, sp = 'sp' + depth
      raw.exec(outer ? 'BEGIN' : `SAVEPOINT ${sp}`); depth++
      try { const r = fn(); depth--; raw.exec(outer ? 'COMMIT' : `RELEASE ${sp}`); return r }
      catch (e) { depth--; raw.exec(outer ? 'ROLLBACK' : `ROLLBACK TO ${sp}; RELEASE ${sp}`); throw e }
    }
  },
}
export const now = () => Date.now()
