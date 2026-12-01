import express, { NextFunction, Request, Response } from 'express'
import cors from 'cors'
import { createHash, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { db, now } from './db'
import { phoneProblem } from '../src/countries'

const PORT = Number(process.env.PORT ?? 3001)
const DEV_OTP = process.env.DEV_OTP ? process.env.DEV_OTP === '1' : process.env.NODE_ENV !== 'production' // dev: OTP is printed to the console and returned to the app (no SMS provider connected)
const OTP_TTL = 5 * 60_000, OTP_COOLDOWN = Number(process.env.OTP_COOLDOWN_MS ?? 30_000), OTP_MAX_ATTEMPTS = 5, SESSION_TTL = 30 * 24 * 3600_000

const sha = (s: string) => createHash('sha256').update(s).digest('hex')
const hashPw = (pw: string, salt: string) => scryptSync(pw, salt, 64).toString('hex')
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

class HttpError extends Error { constructor(public status: number, msg: string) { super(msg) } }
const bad = (msg: string) => new HttpError(400, msg)

// ---------- validation helpers ----------
function normPhone(raw: unknown): string {
  if (typeof raw !== 'string') throw bad('Phone number is required')
  const m = raw.trim().match(/^(\+\d{1,3})\s*(\d+)$/)
  if (!m) throw bad('Phone must look like "+92 3001234567"')
  const problem = phoneProblem(m[1], m[2])
  if (problem) throw bad(problem)
  return `${m[1]} ${m[2]}`
}
function checkPassword(pw: unknown): string {
  if (typeof pw !== 'string' || pw.length < 8) throw bad('Password must be at least 8 characters')
  if (pw.length > 100) throw bad('Password is too long')
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) throw bad('Password needs at least one letter and one number')
  return pw
}
const str = (v: unknown, name: string, min = 1, max = 100) => {
  if (typeof v !== 'string' || v.trim().length < min || v.trim().length > max) throw bad(`${name} must be ${min}-${max} characters`)
  return v.trim()
}
const num = (v: unknown, name: string, lo: number, hi: number) => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < lo || v > hi) throw bad(`${name} is invalid`)
  return v
}

// ---------- OTP ----------
function issueOtp(phone: string, purpose: 'signup' | 'login') {
  const last = db.prepare('SELECT created_at FROM otp_codes WHERE phone = ? ORDER BY created_at DESC LIMIT 1').get(phone) as { created_at: number } | undefined
  if (last && now() - last.created_at < OTP_COOLDOWN) throw new HttpError(429, `Please wait ${Math.ceil((OTP_COOLDOWN - (now() - last.created_at)) / 1000)} seconds before asking for a new code`)
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
  db.prepare('UPDATE otp_codes SET consumed = 1 WHERE phone = ? AND consumed = 0').run(phone)
  db.prepare('INSERT INTO otp_codes (phone, purpose, code_hash, expires_at, created_at) VALUES (?,?,?,?,?)').run(phone, purpose, sha(phone + ':' + code), now() + OTP_TTL, now())
  // TODO(production): send `code` by SMS through a provider such as Twilio instead of logging it.
  console.log(`[OTP] ${purpose} code for ${phone}: ${code}`)
  return DEV_OTP ? { devCode: code } : {}
}
function checkOtp(phone: string, code: unknown): 'signup' | 'login' {
  const row = db.prepare('SELECT * FROM otp_codes WHERE phone = ? AND consumed = 0 ORDER BY created_at DESC LIMIT 1').get(phone) as { id: number; purpose: 'signup' | 'login'; code_hash: string; expires_at: number; attempts: number } | undefined
  if (!row) throw bad('No code was requested for this number. Ask for a new one.')
  if (row.expires_at < now()) throw bad('That code has expired. Ask for a new one.')
  if (row.attempts >= OTP_MAX_ATTEMPTS) throw new HttpError(429, 'Too many wrong attempts. Ask for a new code.')
  if (typeof code !== 'string' || !/^\d{6}$/.test(code) || !same(sha(phone + ':' + code), row.code_hash)) {
    db.prepare('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?').run(row.id)
    throw bad('Incorrect code')
  }
  db.prepare('UPDATE otp_codes SET consumed = 1 WHERE id = ?').run(row.id)
  return row.purpose
}
function newSession(userId: number) {
  const token = randomBytes(32).toString('hex')
  db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?,?,?,?)').run(sha(token), userId, now(), now() + SESSION_TTL)
  return token
}

// ---------- app ----------
const app = express()
app.use(cors())
app.use(express.json({ limit: '100kb' }))
const wrap = (fn: (req: Request, res: Response) => unknown) => (req: Request, res: Response, next: NextFunction) => { try { Promise.resolve(fn(req, res)).catch(next) } catch (e) { next(e) } }

interface Authed extends Request { uid: number; token: string }
function auth(req: Request, _res: Response, next: NextFunction) {
  const token = (req.headers.authorization ?? '').replace(/^Bearer /, '')
  const s = token ? db.prepare('SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > ?').get(sha(token), now()) as { user_id: number } | undefined : undefined
  if (!s) return next(new HttpError(401, 'Please sign in again'))
  ;(req as Authed).uid = s.user_id; (req as Authed).token = token; next()
}
const uid = (req: Request) => (req as Authed).uid

app.get('/api/health', (_q, r) => { r.json({ ok: true, devOtp: DEV_OTP }) })

// ----- auth: password first, then OTP -----
app.post('/api/auth/signup', wrap((req, res) => {
  const name = str(req.body.name, 'Name', 2, 60), phone = normPhone(req.body.phone), pw = checkPassword(req.body.password)
  const existing = db.prepare('SELECT id, phone_verified FROM users WHERE phone = ?').get(phone) as { id: number; phone_verified: number } | undefined
  if (existing?.phone_verified) throw new HttpError(409, 'An account with this number already exists. Log in instead.')
  const salt = randomBytes(16).toString('hex'), hash = hashPw(pw, salt)
  if (existing) db.prepare('UPDATE users SET name=?, password_hash=?, password_salt=? WHERE id=?').run(name, hash, salt, existing.id)
  else {
    const id = db.prepare('INSERT INTO users (name, phone, password_hash, password_salt, created_at) VALUES (?,?,?,?,?)').run(name, phone, hash, salt, now()).lastInsertRowid
    db.prepare('INSERT INTO settings (user_id) VALUES (?)').run(id)
  }
  res.status(201).json({ phone, ...issueOtp(phone, 'signup') })
}))
app.post('/api/auth/login', wrap((req, res) => {
  const phone = normPhone(req.body.phone)
  const u = db.prepare('SELECT * FROM users WHERE phone = ? AND phone_verified = 1').get(phone) as { password_hash: string; password_salt: string } | undefined
  const ok = u && same(hashPw(String(req.body.password ?? ''), u.password_salt), u.password_hash)
  if (!ok) throw new HttpError(401, 'Wrong phone number or password')
  res.json({ phone, ...issueOtp(phone, 'login') })
}))
app.post('/api/auth/resend', wrap((req, res) => {
  const phone = normPhone(req.body.phone)
  const u = db.prepare('SELECT phone_verified FROM users WHERE phone = ?').get(phone) as { phone_verified: number } | undefined
  if (!u) throw bad('No account for this number')
  res.json(issueOtp(phone, u.phone_verified ? 'login' : 'signup'))
}))
app.post('/api/auth/verify', wrap((req, res) => {
  const phone = normPhone(req.body.phone)
  const purpose = checkOtp(phone, req.body.code)
  const u = db.prepare('SELECT id FROM users WHERE phone = ?').get(phone) as { id: number } | undefined
  if (!u) throw bad('No account for this number')
  if (purpose === 'signup') db.prepare('UPDATE users SET phone_verified = 1 WHERE id = ?').run(u.id)
  res.json({ token: newSession(u.id) })
}))
app.post('/api/auth/logout', auth, wrap((req, res) => { db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha((req as Authed).token)); res.json({ ok: true }) }))

// ----- profile (one call returns everything the app needs on start-up) -----
const settingsOut = (s: Record<string, number | string>) => ({ countdown: s.countdown, holdMs: s.hold_ms, shareOnSos: !!s.share_on_sos, vibrate: !!s.vibrate, grace: s.grace, message: s.message, fakeName: s.fake_name, fakeDelay: s.fake_delay })
const contactOut = (c: Record<string, number | string>) => ({ id: String(c.id), name: c.name, phone: c.phone, relation: c.relation, selected: !!c.selected })
function schedulesOf(userId: number) {
  const rows = db.prepare('SELECT * FROM schedules WHERE user_id = ? ORDER BY hour, minute').all(userId) as { id: number; label: string; hour: number; minute: number }[]
  const days = db.prepare('SELECT d.schedule_id, d.weekday FROM schedule_days d JOIN schedules s ON s.id = d.schedule_id WHERE s.user_id = ? ORDER BY d.weekday').all(userId) as { schedule_id: number; weekday: number }[]
  return rows.map(r => ({ id: String(r.id), label: r.label, h: r.hour, m: r.minute, days: days.filter(d => d.schedule_id === r.id).map(d => d.weekday) }))
}
app.get('/api/me', auth, wrap((req, res) => {
  const u = db.prepare('SELECT id, name, phone, onboarded, home_lat, home_lng FROM users WHERE id = ?').get(uid(req)) as { id: number; name: string; phone: string; onboarded: number; home_lat: number | null; home_lng: number | null }
  const s = db.prepare('SELECT * FROM settings WHERE user_id = ?').get(u.id) as Record<string, number | string>
  const contacts = (db.prepare('SELECT * FROM contacts WHERE user_id = ? ORDER BY id').all(u.id) as Record<string, number | string>[]).map(contactOut)
  res.json({ account: { name: u.name, phone: u.phone }, onboarded: !!u.onboarded, home: u.home_lat == null ? null : { lat: u.home_lat, lng: u.home_lng }, settings: settingsOut(s), contacts, schedules: schedulesOf(u.id) })
}))
app.patch('/api/me', auth, wrap((req, res) => {
  const b = req.body, id = uid(req)
  if (b.name !== undefined) db.prepare('UPDATE users SET name = ? WHERE id = ?').run(str(b.name, 'Name', 2, 60), id)
  if (b.onboarded !== undefined) db.prepare('UPDATE users SET onboarded = ? WHERE id = ?').run(b.onboarded ? 1 : 0, id)
  if (b.home === null) db.prepare('UPDATE users SET home_lat = NULL, home_lng = NULL WHERE id = ?').run(id)
  else if (b.home) db.prepare('UPDATE users SET home_lat = ?, home_lng = ? WHERE id = ?').run(num(b.home.lat, 'lat', -90, 90), num(b.home.lng, 'lng', -180, 180), id)
  res.json({ ok: true })
}))
app.delete('/api/me', auth, wrap((req, res) => { db.prepare('DELETE FROM users WHERE id = ?').run(uid(req)); res.json({ ok: true }) })) // cascades to all personal data

// ----- contacts -----
app.post('/api/contacts', auth, wrap((req, res) => {
  const list: unknown[] = Array.isArray(req.body.contacts) ? req.body.contacts : [req.body]
  if (list.length === 0 || list.length > 50) throw bad('Send between 1 and 50 contacts')
  const ins = db.prepare('INSERT OR IGNORE INTO contacts (user_id, name, phone, relation, selected, created_at) VALUES (?,?,?,?,1,?)')
  const out: unknown[] = []
  db.transaction(() => list.forEach(c => {
    const o = c as Record<string, unknown>
    const phone = normPhone(o.phone), r = ins.run(uid(req), str(o.name, 'Name', 1, 60), phone, typeof o.relation === 'string' ? o.relation.slice(0, 20) : 'Other', now())
    if (r.changes) out.push(contactOut(db.prepare('SELECT * FROM contacts WHERE id = ?').get(r.lastInsertRowid) as Record<string, number | string>))
  }))()
  res.status(201).json({ contacts: out })
}))
app.patch('/api/contacts/:id', auth, wrap((req, res) => {
  const r = db.prepare('UPDATE contacts SET selected = ? WHERE id = ? AND user_id = ?').run(req.body.selected ? 1 : 0, req.params.id, uid(req))
  if (!r.changes) throw new HttpError(404, 'Contact not found'); res.json({ ok: true })
}))
app.delete('/api/contacts/:id', auth, wrap((req, res) => { db.prepare('DELETE FROM contacts WHERE id = ? AND user_id = ?').run(req.params.id, uid(req)); res.json({ ok: true }) }))

// ----- settings -----
app.put('/api/settings', auth, wrap((req, res) => {
  const b = req.body, pick = (v: unknown, ok: number[], n: string) => { if (typeof v !== 'number' || !ok.includes(v)) throw bad(`${n} is invalid`); return v }
  db.prepare('UPDATE settings SET countdown=?, hold_ms=?, share_on_sos=?, vibrate=?, grace=?, message=?, fake_name=?, fake_delay=? WHERE user_id=?').run(
    pick(b.countdown, [3, 5, 10], 'Countdown'), pick(b.holdMs, [1000, 2000, 3000], 'Hold time'), b.shareOnSos ? 1 : 0, b.vibrate ? 1 : 0, num(b.grace, 'Grace period', 1, 60),
    str(b.message, 'Message', 1, 160), typeof b.fakeName === 'string' ? b.fakeName.trim().slice(0, 30) || 'Mum' : 'Mum', pick(b.fakeDelay, [0, 10, 30], 'Fake call delay'), uid(req))
  res.json({ ok: true })
}))

// ----- saved check-in times -----
app.post('/api/schedules', auth, wrap((req, res) => {
  const b = req.body, days: number[] = Array.isArray(b.days) ? b.days.filter((d: unknown) => Number.isInteger(d) && (d as number) >= 0 && (d as number) <= 6) : []
  const id = db.transaction(() => {
    const sid = db.prepare('INSERT INTO schedules (user_id, label, hour, minute) VALUES (?,?,?,?)').run(uid(req), typeof b.label === 'string' ? b.label.slice(0, 40) : '', num(b.h, 'Hour', 0, 23), num(b.m, 'Minute', 0, 59)).lastInsertRowid
    days.forEach(d => db.prepare('INSERT OR IGNORE INTO schedule_days (schedule_id, weekday) VALUES (?,?)').run(sid, d))
    return sid
  })()
  res.status(201).json({ id: String(id) })
}))
app.delete('/api/schedules/:id', auth, wrap((req, res) => { db.prepare('DELETE FROM schedules WHERE id = ? AND user_id = ?').run(req.params.id, uid(req)); res.json({ ok: true }) }))

// ----- shared places + ratings (everyone sees everyone's ratings) -----
const placesQuery = `SELECT p.id, p.name, p.lat, p.lng, COUNT(r.user_id) AS count, ROUND(AVG(r.stars), 2) AS avg,
  (SELECT stars FROM ratings WHERE place_id = p.id AND user_id = :me) AS mine
  FROM places p JOIN ratings r ON r.place_id = p.id`
app.get('/api/places', auth, wrap((req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : ''
  const rows = q
    ? db.prepare(placesQuery + ' WHERE p.name LIKE :q GROUP BY p.id ORDER BY count DESC LIMIT 50').all({ me: uid(req), q: `%${q.replace(/[%_]/g, '')}%` })
    : db.prepare(placesQuery + ' GROUP BY p.id').all({ me: uid(req) })
  res.json({ places: (rows as { id: number; name: string; lat: number; lng: number; count: number; avg: number; mine: number | null }[]).map(p => ({ ...p, id: String(p.id), mine: p.mine ?? undefined })) })
}))
app.post('/api/ratings', auth, wrap((req, res) => {
  const b = req.body, stars = num(b.stars, 'Stars', 1, 5)
  if (!Number.isInteger(stars)) throw bad('Stars must be a whole number')
  const placeId = db.transaction(() => {
    let pid = b.placeId ? Number(b.placeId) : 0
    if (pid) { if (!db.prepare('SELECT 1 FROM places WHERE id = ?').get(pid)) throw new HttpError(404, 'Place not found') }
    else pid = Number(db.prepare('INSERT INTO places (name, lat, lng, created_by, created_at) VALUES (?,?,?,?,?)').run(str(b.name ?? 'Pinned place', 'Place name', 1, 60), num(b.lat, 'lat', -90, 90), num(b.lng, 'lng', -180, 180), uid(req), now()).lastInsertRowid)
    db.prepare('INSERT INTO ratings (place_id, user_id, stars, updated_at) VALUES (?,?,?,?) ON CONFLICT(place_id, user_id) DO UPDATE SET stars = excluded.stars, updated_at = excluded.updated_at').run(pid, uid(req), stars, now())
    return pid
  })()
  res.status(201).json({ placeId: String(placeId) })
}))
app.delete('/api/ratings/mine', auth, wrap((req, res) => { // remove my ratings; places nobody rates any more are tidied away
  db.transaction(() => { db.prepare('DELETE FROM ratings WHERE user_id = ?').run(uid(req)); db.prepare('DELETE FROM places WHERE id NOT IN (SELECT DISTINCT place_id FROM ratings)').run() })()
  res.json({ ok: true })
}))

// ----- history: journeys + alerts -----
app.post('/api/journeys', auth, wrap((req, res) => {
  const b = req.body
  const id = db.prepare('INSERT INTO journeys (user_id, label, started_at, deadline) VALUES (?,?,?,?)').run(uid(req), typeof b.label === 'string' ? b.label.slice(0, 40) : '', num(b.startedAt, 'startedAt', 0, 1e15), num(b.deadline, 'deadline', 0, 1e15)).lastInsertRowid
  res.status(201).json({ id: String(id) })
}))
app.patch('/api/journeys/:id', auth, wrap((req, res) => {
  const outcome = ['arrived', 'missed', 'cancelled'].includes(req.body.outcome) ? req.body.outcome : (() => { throw bad('Invalid outcome') })()
  db.prepare('UPDATE journeys SET outcome = ?, ended_at = ? WHERE id = ? AND user_id = ?').run(outcome, now(), req.params.id, uid(req)); res.json({ ok: true })
}))
app.post('/api/alerts', auth, wrap((req, res) => {
  const b = req.body, kind = b.kind === 'missed_checkin' ? 'missed_checkin' : 'sos'
  const lat = b.lat == null ? null : num(b.lat, 'lat', -90, 90), lng = b.lng == null ? null : num(b.lng, 'lng', -180, 180)
  const id = db.transaction(() => {
    const aid = db.prepare('INSERT INTO alerts (user_id, kind, message, lat, lng, created_at) VALUES (?,?,?,?,?,?)').run(uid(req), kind, str(b.message, 'Message', 1, 160), lat, lng, now()).lastInsertRowid
    const sel = db.prepare('SELECT name, phone FROM contacts WHERE user_id = ? AND selected = 1').all(uid(req)) as { name: string; phone: string }[]
    sel.forEach(c => db.prepare('INSERT OR IGNORE INTO alert_recipients (alert_id, contact_name, contact_phone) VALUES (?,?,?)').run(aid, c.name, c.phone))
    // TODO(production): send the real SMS / push to each recipient here.
    return aid
  })()
  res.status(201).json({ id: String(id) })
}))
app.get('/api/alerts', auth, wrap((req, res) => {
  const rows = db.prepare('SELECT id, kind, message, lat, lng, created_at FROM alerts WHERE user_id = ? ORDER BY created_at DESC LIMIT 50').all(uid(req)) as { id: number }[]
  const rec = db.prepare('SELECT contact_name AS name, contact_phone AS phone FROM alert_recipients WHERE alert_id = ?')
  res.json({ alerts: rows.map(a => ({ ...a, recipients: rec.all(a.id) })) })
}))

// serve the built web app too, so `npm start` is a single process
const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist')
if (existsSync(dist)) { app.use(express.static(dist)); app.get(/^\/(?!api).*/, (_q, r) => { r.sendFile(join(dist, 'index.html')) }) }

app.use((e: unknown, _q: Request, res: Response, _n: NextFunction) => {
  if (e instanceof HttpError) { res.status(e.status).json({ error: e.message }); return }
  console.error(e); res.status(500).json({ error: 'Something went wrong on the server' })
})
if (!process.env.NO_LISTEN) app.listen(PORT, () => console.log(`SafeHer API running at http://localhost:${PORT}  (OTP codes appear in this console)`))
export { app }
