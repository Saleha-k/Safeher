export {}
// End-to-end API test: `npm run test:api` (uses a temporary in-memory database)
process.env.DB_FILE = ':memory:'; process.env.NO_LISTEN = '1'; process.env.OTP_COOLDOWN_MS = '1000'
const { app } = await import('./index')
const srv = app.listen(0); const base = `http://localhost:${(srv.address() as { port: number }).port}/api`
let fails = 0
const check = (name: string, ok: boolean, extra?: unknown) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); if (!ok) { fails++; if (extra !== undefined) console.log('      ', extra) } }
async function call(method: string, path: string, body?: unknown, token?: string) {
  const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined })
  return { status: r.status, body: (await r.json()) as Record<string, any> }
}
async function register(name: string, phone: string) {
  const s = await call('POST', '/auth/signup', { name, phone, password: 'Secret123' })
  const v = await call('POST', '/auth/verify', { phone, code: s.body.devCode })
  return v.body.token as string
}

// --- auth ---
check('weak password rejected', (await call('POST', '/auth/signup', { name: 'Sara', phone: '+92 3001234567', password: 'short' })).status === 400)
check('wrong-country number rejected', (await call('POST', '/auth/signup', { name: 'Sara', phone: '+92 2001234567', password: 'Secret123' })).status === 400)
const s1 = await call('POST', '/auth/signup', { name: 'Sara', phone: '+92 3001234567', password: 'Secret123' })
check('signup sends OTP', s1.status === 201 && /^\d{6}$/.test(s1.body.devCode))
check('wrong OTP rejected', (await call('POST', '/auth/verify', { phone: '+92 3001234567', code: '000000' })).status === 400 || s1.body.devCode === '000000')
check('resend blocked by cooldown', (await call('POST', '/auth/resend', { phone: '+92 3001234567' })).status === 429)
const v1 = await call('POST', '/auth/verify', { phone: '+92 3001234567', code: s1.body.devCode })
const tokA = v1.body.token as string
check('correct OTP gives a session', v1.status === 200 && typeof tokA === 'string')
check('OTP cannot be reused', (await call('POST', '/auth/verify', { phone: '+92 3001234567', code: s1.body.devCode })).status === 400)
check('duplicate signup refused', (await call('POST', '/auth/signup', { name: 'Sara', phone: '+92 3001234567', password: 'Secret123' })).status === 409)
check('login with wrong password refused', (await call('POST', '/auth/login', { phone: '+92 3001234567', password: 'Nope12345' })).status === 401)
await new Promise(r => setTimeout(r, 1100))
const l = await call('POST', '/auth/login', { phone: '+92 3001234567', password: 'Secret123' })
check('login with password then OTP', l.status === 200 && (await call('POST', '/auth/verify', { phone: '+92 3001234567', code: l.body.devCode })).status === 200)
check('no token => 401', (await call('GET', '/me')).status === 401)

// --- profile, contacts, settings, schedules ---
let me = await call('GET', '/me', undefined, tokA)
check('/me returns defaults', me.body.account.name === 'Sara' && me.body.settings.holdMs === 2000 && me.body.contacts.length === 0)
check('add contacts (bulk)', (await call('POST', '/contacts', { contacts: [{ name: 'Ayesha', phone: '+92 3111234567', relation: 'Sister' }, { name: 'Mum', phone: '+92 3001112223', relation: 'Mother' }] }, tokA)).body.contacts.length === 2)
check('invalid contact phone rejected', (await call('POST', '/contacts', { name: 'X', phone: '+92 123' }, tokA)).status === 400)
check('duplicate contact ignored', (await call('POST', '/contacts', { name: 'Ayesha', phone: '+92 3111234567' }, tokA)).body.contacts.length === 0)
check('settings update', (await call('PUT', '/settings', { countdown: 10, holdMs: 3000, shareOnSos: false, vibrate: true, grace: 15, message: 'Help', fakeName: 'Dad', fakeDelay: 10 }, tokA)).status === 200)
check('invalid setting rejected', (await call('PUT', '/settings', { countdown: 7, holdMs: 3000, shareOnSos: false, vibrate: true, grace: 15, message: 'Help', fakeName: 'Dad', fakeDelay: 10 }, tokA)).status === 400)
check('schedule saved with repeat days', (await call('POST', '/schedules', { label: 'Reach home', h: 17, m: 30, days: [1, 2, 3] }, tokA)).status === 201)
check('home location + onboarded saved', (await call('PATCH', '/me', { home: { lat: 31.5, lng: 74.3 }, onboarded: true }, tokA)).status === 200)
me = await call('GET', '/me', undefined, tokA)
check('everything comes back on /me', me.body.settings.fakeName === 'Dad' && me.body.schedules[0].days.join() === '1,2,3' && me.body.home.lat === 31.5 && me.body.onboarded === true && me.body.contacts.length === 2)

// --- shared ratings from two users ---
const tokB = await register('Zainab', '+92 3331234567')
const r1 = await call('POST', '/ratings', { name: 'City Park Gate', lat: 31.52, lng: 74.35, stars: 2 }, tokB)
const pid = r1.body.placeId
check('user B rates a new place', r1.status === 201 && !!pid)
let pl = await call('GET', '/places', undefined, tokA)
check('user A sees B\'s place (shared)', pl.body.places.length === 1 && pl.body.places[0].count === 1 && pl.body.places[0].mine === undefined)
check('user A rates the same place', (await call('POST', '/ratings', { placeId: pid, stars: 4 }, tokA)).status === 201)
pl = await call('GET', '/places', undefined, tokA)
check('average combines both users (3.0)', pl.body.places[0].avg === 3 && pl.body.places[0].count === 2 && pl.body.places[0].mine === 4, pl.body)
await call('POST', '/ratings', { placeId: pid, stars: 5 }, tokA)
pl = await call('GET', '/places', undefined, tokA)
check('re-rating replaces, does not duplicate', pl.body.places[0].count === 2 && pl.body.places[0].avg === 3.5)
check('search by name', (await call('GET', '/places?q=park', undefined, tokA)).body.places.length === 1 && (await call('GET', '/places?q=zzz', undefined, tokA)).body.places.length === 0)
check('stars out of range rejected', (await call('POST', '/ratings', { placeId: pid, stars: 9 }, tokA)).status === 400)
await call('DELETE', '/ratings/mine', undefined, tokA)
pl = await call('GET', '/places', undefined, tokA)
check('clearing my ratings keeps B\'s', pl.body.places.length === 1 && pl.body.places[0].count === 1 && pl.body.places[0].avg === 2)

// --- privacy: B cannot touch A's data ---
const cA = (await call('GET', '/me', undefined, tokA)).body.contacts[0].id
check('other user cannot delete my contact', ((await call('DELETE', `/contacts/${cA}`, undefined, tokB)).status === 200) && (await call('GET', '/me', undefined, tokA)).body.contacts.length === 2)

// --- history ---
const j = await call('POST', '/journeys', { label: 'Walk home', startedAt: Date.now(), deadline: Date.now() + 60000 }, tokA)
check('journey logged and closed', j.status === 201 && (await call('PATCH', `/journeys/${j.body.id}`, { outcome: 'arrived' }, tokA)).status === 200)
check('SOS alert logged with recipients', (await call('POST', '/alerts', { kind: 'sos', message: 'Help', lat: 31.5, lng: 74.3 }, tokA)).status === 201)
const al = await call('GET', '/alerts', undefined, tokA)
check('alert history lists recipients', al.body.alerts.length === 1 && al.body.alerts[0].recipients.length === 2)
check('B sees no alerts of A', (await call('GET', '/alerts', undefined, tokB)).body.alerts.length === 0)

// --- logout / delete account ---
await call('POST', '/auth/logout', undefined, tokB)
check('logged-out token stops working', (await call('GET', '/me', undefined, tokB)).status === 401)
check('delete account removes personal data', (await call('DELETE', '/me', undefined, tokA)).status === 200 && (await call('GET', '/me', undefined, tokA)).status === 401)

srv.close(); console.log(fails ? `\n${fails} test(s) FAILED` : '\nAll tests passed'); process.exit(fails ? 1 : 0)
