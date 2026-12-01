import Database from 'better-sqlite3'
import { readFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const file = process.env.DB_FILE ?? join(here, 'data', 'safeher.db')
if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
export const db = new Database(file)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')
db.exec(readFileSync(join(here, 'schema.sql'), 'utf8'))
export const now = () => Date.now()
