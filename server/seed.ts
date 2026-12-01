// Demo data for the viva: `npm run seed`. Creates a test login plus a few shared place ratings.
import { randomBytes, scryptSync } from 'node:crypto'
import { db, now } from './db'

const hash = (pw: string, salt: string) => scryptSync(pw, salt, 64).toString('hex')
function user(name: string, phone: string, password: string) {
  const ex = db.prepare('SELECT id FROM users WHERE phone = ?').get(phone) as { id: number } | undefined
  if (ex) return ex.id
  const salt = randomBytes(16).toString('hex')
  const id = Number(db.prepare('INSERT INTO users (name, phone, password_hash, password_salt, phone_verified, onboarded, home_lat, home_lng, created_at) VALUES (?,?,?,?,1,1,31.5204,74.3587,?)').run(name, phone, hash(password, salt), salt, now()).lastInsertRowid)
  db.prepare('INSERT INTO settings (user_id) VALUES (?)').run(id)
  return id
}
const demo = user('Demo User', '+92 3001234567', 'Demo1234')
const others = [user('Ayesha', '+92 3111234567', 'Demo1234'), user('Mariam', '+92 3221234567', 'Demo1234')]
const addContact = db.prepare('INSERT OR IGNORE INTO contacts (user_id, name, phone, relation, selected, created_at) VALUES (?,?,?,?,1,?)')
addContact.run(demo, 'Ayesha', '+92 3111234567', 'Sister', now()); addContact.run(demo, 'Mum', '+92 3001112223', 'Mother', now())
const places: [string, number, number, number[]][] = [
  ['Liberty Market Gate', 31.5105, 74.3438, [5, 4, 4]], ['Metro Bus Stop, Gulberg', 31.5204, 74.3587, [3, 4]],
  ['Underpass near Mall Road', 31.5497, 74.3436, [2, 1]], ['Packages Mall Parking', 31.4697, 74.3572, [4, 5]],
]
if (!db.prepare('SELECT 1 FROM places LIMIT 1').get()) {
  const raters = [demo, ...others]
  places.forEach(([name, lat, lng, stars]) => {
    const pid = Number(db.prepare('INSERT INTO places (name, lat, lng, created_by, created_at) VALUES (?,?,?,?,?)').run(name, lat, lng, others[0], now()).lastInsertRowid)
    stars.forEach((s, i) => db.prepare('INSERT INTO ratings (place_id, user_id, stars, updated_at) VALUES (?,?,?,?)').run(pid, raters[(i + 1) % raters.length], s, now()))
  })
}
console.log('Seeded. Test login: +92 3001234567 / Demo1234 (the OTP is printed in the server console)')
