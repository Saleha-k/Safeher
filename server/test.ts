export {}
// End-to-end API test: `npm run test:api` (uses a temporary in-memory database)
process.env.DB_FILE = ':memory:'; process.env.NO_LISTEN = '1'; process.env.OTP_COOLDOWN_MS = '1000'
const { app, sweepOverdue, expireLive, SWEEP_MARGIN_MS } = await import('./index')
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


// --- server-side missed check-in (app closed) ---
await call('PUT', '/settings', { countdown: 5, holdMs: 2000, shareOnSos: true, vibrate: true, grace: 5, message: 'Help', fakeName: 'Mum', fakeDelay: 0 }, tokA)
const t0 = Date.now()
const jOver = await call('POST', '/journeys', { label: 'Late', startedAt: t0 - 3600000, deadline: t0 - 1800000 }, tokA)   // 30 min overdue, grace 5
const jFresh = await call('POST', '/journeys', { label: 'Fresh', startedAt: t0, deadline: t0 + 3600000 }, tokA)
const jCancel = await call('POST', '/journeys', { label: 'Cancelled', startedAt: t0 - 3600000, deadline: t0 - 1800000 }, tokA)
await call('PATCH', `/journeys/${jCancel.body.id}`, { outcome: 'cancelled' }, tokA)
const before = (await call('GET', '/alerts', undefined, tokA)).body.alerts.length
check('sweep raises one alert, only for the overdue open journey', sweepOverdue() === 1 && (await call('GET', '/alerts', undefined, tokA)).body.alerts.length === before + 1)
const mAlert = (await call('GET', '/alerts', undefined, tokA)).body.alerts[0]
check('missed alert recorded with recipients', mAlert.kind === 'missed_checkin' && mAlert.recipients.length === 2)
check('sweep is not repeated', sweepOverdue() === 0)
check('app posting the same missed alert is a duplicate', (await call('POST', '/alerts', { kind: 'missed_checkin', journeyId: Number(jOver.body.id), message: 'Help' }, tokA)).status === 200)
const jStr = await call('POST', '/journeys', { label: 'String id', startedAt: t0 - 3600000, deadline: t0 - 1800000 }, tokA)
check('missed alert accepts the journey id as text (what the app has)', (await call('POST', '/alerts', { kind: 'missed_checkin', journeyId: String(jStr.body.id), message: 'Help' }, tokA)).status === 201)
const jApp = await call('POST', '/journeys', { label: 'App fires first', startedAt: t0 - 3600000, deadline: t0 - 1800000 }, tokA)
check('app raising it first closes the journey, so the sweep skips it', (await call('POST', '/alerts', { kind: 'missed_checkin', journeyId: Number(jApp.body.id), message: 'Help' }, tokA)).status === 201 && sweepOverdue() === 0)
check('a journey inside deadline + grace + margin is left alone', sweepOverdue(t0 + 3600000 + 5 * 60000) === 0 && sweepOverdue(t0 + 3600000 + 5 * 60000 + SWEEP_MARGIN_MS + 1) === 1)


// --- live location sharing ---
check('live: update without a share is refused', (await call('POST', '/live/update', { lat: 31.5, lng: 74.3 }, tokA)).status === 404)
const ls = await call('POST', '/live/start', {}, tokA)
check('live: start returns a token', ls.status === 200 && /^[a-f0-9]{36}$/.test(ls.body.token))
check('live: starting again reuses the same link', (await call('POST', '/live/start', {}, tokA)).body.token === ls.body.token)
const lv0 = await call('GET', `/live/${ls.body.token}`)
check('live: link works without login, no position yet', lv0.status === 200 && lv0.body.active === true && lv0.body.last === null)
check('live: bad position refused', (await call('POST', '/live/update', { lat: 120, lng: 74.3 }, tokA)).status === 400)
await call('POST', '/live/update', { lat: 31.5204, lng: 74.3587, acc: 12 }, tokA)
await call('POST', '/live/update', { lat: 31.5210, lng: 74.3590, acc: 9 }, tokA)
const lv1 = await call('GET', `/live/${ls.body.token}`)
check('live: viewer sees the latest position and a trail', lv1.body.last.lat === 31.521 && lv1.body.trail.length === 2)
check('live: viewer sees first name only, no phone', typeof lv1.body.name === 'string' && !lv1.body.name.includes(' ') && !JSON.stringify(lv1.body).includes('+92'))
check('live: unknown token is 404', (await call('GET', '/live/' + 'a'.repeat(36))).status === 404 && (await call('GET', '/live/nonsense')).status === 404)
check('live: user B cannot move A\'s share', (await call('POST', '/live/update', { lat: 1, lng: 1 }, tokB)).status === 404)
await call('POST', '/live/stop', {}, tokA)
const lv2 = await call('GET', `/live/${ls.body.token}`)
check('live: stop ends the link and erases positions', lv2.body.active === false && lv2.body.last === null)
const ls2 = await call('POST', '/live/start', {}, tokA)
check('live: a new share gets a new link', ls2.body.token !== ls.body.token)
check('live: shares expire after 8 hours', expireLive(Date.now() + 9 * 3600000) === 1 && (await call('GET', `/live/${ls2.body.token}`)).body.active === false)

// --- logout / delete account ---
await call('POST', '/auth/logout', undefined, tokB)
check('logged-out token stops working', (await call('GET', '/me', undefined, tokB)).status === 401)
check('delete account removes personal data', (await call('DELETE', '/me', undefined, tokA)).status === 200 && (await call('GET', '/me', undefined, tokA)).status === 401)

srv.close(); console.log(fails ? `\n${fails} test(s) FAILED` : '\nAll tests passed'); process.exit(fails ? 1 : 0)
