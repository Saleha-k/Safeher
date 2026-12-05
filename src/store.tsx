import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, ReactNode } from 'react'
import { ApiError, api, getToken, serverAvailable, setExpiredHandler, setToken } from './api'
import { Backend, getBackend, PlaceDoc, PlacesByUser, RatingsByUser, statePath } from './backend'

export type Screen = 'signup' | 'login' | 'otp' | 'contactsetup' | 'home' | 'countdown' | 'sent' | 'map' | 'share' | 'sharing' | 'checkin' | 'duration' | 'journey' | 'extend' | 'arrived' | 'missed' | 'saved' | 'settings'
export type Overlay = null | 'more' | 'about' | 'fakecall' | 'ringing' | 'connected' | 'rate' | 'rated'

export interface Contact { id: string; name: string; phone: string; relation: string; selected: boolean }
export interface Account { name: string; phone: string }
export interface Settings { countdown: number; holdMs: number; shareOnSos: boolean; vibrate: boolean; grace: number; message: string; fakeName: string; fakeDelay: number }
export interface Journey { startedAt: number; deadline: number; label: string }
export interface Schedule { id: string; label: string; h: number; m: number; days: number[] }
export interface LatLng { lat: number; lng: number }
export interface Spot extends LatLng { id: string; name: string; ratings: number[]; mine?: number }
export interface Draft extends LatLng { id?: string; name: string }
export interface FakeCall { caller: string; at: number }
export interface OtpState { code: string; name: string; phone: string; sentAt: number; login?: boolean }

export const DEFAULT_CENTER: LatLng = { lat: 31.5204, lng: 74.3587 }
export const RELATIONS = ['Mother', 'Father', 'Sister', 'Brother', 'Friend', 'Partner', 'Colleague', 'Other']
const MAIN: Screen[] = ['home', 'map', 'share', 'checkin']

/** The private link a contact opens to follow a live location. */
export const liveUrl = (token: string) => location.origin + location.pathname + '?live=' + token

function load<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback } catch { return fallback }
}
function save(key: string, v: unknown) { try { localStorage.setItem(key, JSON.stringify(v)) } catch { /* storage unavailable */ } }
function wipe() { try { ['account', 'onboarded', 'contacts2', 'settings2', 'lplaces', 'lratings', 'schedules', 'home', 'live'].forEach(k => localStorage.removeItem('sh.' + k)) } catch { /* ignore */ } }

export function nextOccurrence(h: number, m: number, days: number[], from = Date.now()) {
  for (let off = 0; off < 8; off++) {
    const d = new Date(from); d.setDate(d.getDate() + off); d.setHours(h, m, 0, 0)
    if (d.getTime() > from + 15000 && (days.length === 0 || days.includes(d.getDay()))) return d.getTime()
  }
  return from + 86400000
}
export function fmtClock(ts: number) { return new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) }
export function dayWord(ts: number) {
  const a = new Date(), b = new Date(ts)
  const mid = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const diff = Math.round((mid(b) - mid(a)) / 86400000)
  return diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : b.toLocaleDateString([], { weekday: 'long' })
}
export function avgOf(r: number[]) { return r.length ? r.reduce((a, b) => a + b, 0) / r.length : 0 }

export function useNow(active: boolean, ms = 250) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [active, ms])
  return now
}

function useAppState() {
  const [account, setAccount] = useState<Account | null>(() => load<Account | null>('sh.account', null))
  const [onboarded, setOnboarded] = useState<boolean>(() => load('sh.onboarded', false))
  const [screen, setScreenRaw] = useState<Screen>(() => {
    if (!load<Account | null>('sh.account', null)) return 'signup'
    if (!load('sh.onboarded', false)) return 'contactsetup'
    const h = window.location.hash.replace('#', '') as Screen
    return MAIN.includes(h) ? h : 'home'
  })
  const [overlay, setOverlay] = useState<Overlay>(null)
  const [otp, setOtp] = useState<OtpState | null>(null)
  const [contacts, setContacts] = useState<Contact[]>(() => load('sh.contacts2', []))
  const [settings, setSettings] = useState<Settings>(() => ({ countdown: 5, holdMs: 2000, shareOnSos: true, vibrate: true, grace: 5, message: 'I need help. Please check my live location.', fakeName: 'Mum', fakeDelay: 0, ...load<Partial<Settings>>('sh.settings2', {}) }))
  const [localPlaces, setLocalPlaces] = useState<Record<string, PlaceDoc>>(() => load('sh.lplaces', {}))
  const [localRatings, setLocalRatings] = useState<Record<string, number>>(() => load('sh.lratings', {}))
  const [backend, setBackend] = useState<Backend | null>(null)
  const [online, setOnline] = useState<'checking' | 'on' | 'off'>('checking')
  const [hydrated, setHydrated] = useState(false)
  const [mode, setMode] = useState<'checking' | 'server' | 'other'>('checking')
  const [serverReady, setServerReady] = useState(false)
  const [serverSpots, setServerSpots] = useState<Spot[]>([])
  const server = mode === 'server'
  const journeyId = useRef<string | null>(null)
  const known = useRef({ name: '', scheduleIds: new Set<string>() })
  const [sharedPlaces, setSharedPlaces] = useState<PlacesByUser>({})
  const [sharedRatings, setSharedRatings] = useState<RatingsByUser>({})
  const writeChain = useRef<Promise<void>>(Promise.resolve())
  const [schedules, setSchedules] = useState<Schedule[]>(() => load('sh.schedules', []))
  const [home, setHome] = useState<LatLng | null>(() => load<LatLng | null>('sh.home', null))
  const [user, setUser] = useState<(LatLng & { acc: number }) | null>(null)
  // Live sharing: the token in the link, kept so sharing survives a reload (the server drops it after 8 hours)
  const savedLive = useRef(load<{ token: string; ids: string[] } | null>('sh.live', null)).current
  const [sharing, setSharing] = useState<{ active: boolean; ids: string[] }>({ active: !!savedLive, ids: savedLive?.ids ?? [] })
  const [liveToken, setLiveToken] = useState<string | null>(savedLive?.token ?? null)
  const [liveStatus, setLiveStatus] = useState<'waiting' | 'ok' | 'blocked'>('waiting')
  const lastSent = useRef(0)
  const [journey, setJourney] = useState<Journey | null>(null)
  const [pendingExtend, setPendingExtend] = useState(15)
  const [countdownStart, setCountdownStart] = useState(0)
  const [sentTo, setSentTo] = useState<string[]>([])
  const [missed, setMissed] = useState<{ deadline: number; label: string } | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [selSpot, setSelSpot] = useState<string | null>(null)
  const [fake, setFake] = useState<FakeCall | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [confirmBox, setConfirmBox] = useState<{ title: string; body: string; label: string; run: () => void } | null>(null)
  const ask = useCallback((o: { title: string; body: string; label: string; run: () => void }) => setConfirmBox(o), [])
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && navigator.onLine === false)
  useEffect(() => {
    const on = () => setOffline(false), off = () => setOffline(true)
    window.addEventListener('online', on); window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])

  useEffect(() => save('sh.account', account), [account])
  useEffect(() => save('sh.onboarded', onboarded), [onboarded])
  useEffect(() => save('sh.contacts2', contacts), [contacts])
  useEffect(() => save('sh.settings2', settings), [settings])
  useEffect(() => save('sh.lplaces', localPlaces), [localPlaces])
  useEffect(() => save('sh.lratings', localRatings), [localRatings])
  useEffect(() => save('sh.schedules', schedules), [schedules])
  useEffect(() => save('sh.home', home), [home])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2600); return () => clearTimeout(t) }, [toast])

  useEffect(() => { let alive = true; serverAvailable().then(ok => { if (alive) setMode(ok ? 'server' : 'other') }); return () => { alive = false } }, [])
  useEffect(() => {
    if (mode !== 'other') return
    let alive = true
    getBackend().then(b => { if (!alive) return; setBackend(b); setOnline(b ? 'on' : 'off'); if (!b) setHydrated(true) })
    return () => { alive = false }
  }, [mode])
  useEffect(() => {
    if (!backend) return
    const toMap = <T,>(snap: { docs: { id: string; data(): Record<string, unknown> | undefined }[] }, key: string) => {
      const m: Record<string, T> = {}
      snap.docs.forEach(d => { const v = d.data()?.[key]; if (v && typeof v === 'object') m[d.id] = v as T })
      return m
    }
    const u1 = backend.db.collection('places').onSnapshot(snap => setSharedPlaces(toMap<Record<string, PlaceDoc>>(snap, 'items')), () => setOnline('off'))
    const u2 = backend.db.collection('ratings').onSnapshot(snap => setSharedRatings(toMap<Record<string, number>>(snap, 'stars')), () => setOnline('off'))
    return () => { u1(); u2() }
  }, [backend])

  const go = useCallback((s: Screen) => {
    setScreenRaw(s); setOverlay(null)
    try { if (MAIN.includes(s)) window.history.replaceState(null, '', '#' + s) } catch { /* ignore */ }
  }, [])
  useEffect(() => {
    const onHash = () => { const h = window.location.hash.replace('#', '') as Screen; if (MAIN.includes(h) && account && onboarded) setScreenRaw(h) }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [account, onboarded])

  const buzz = useCallback((p: number | number[]) => { if (settings.vibrate) { try { navigator.vibrate?.(p) } catch { /* ignore */ } } }, [settings.vibrate])
  const selected = useMemo(() => contacts.filter(c => c.selected), [contacts])
  const me = backend?.uid ?? 'local'
  const spots = useMemo<Spot[]>(() => {
    if (server) return serverSpots
    const places: Record<string, PlaceDoc> = {}
    const ratings: RatingsByUser = backend ? sharedRatings : { local: localRatings }
    if (backend) Object.values(sharedPlaces).forEach(items => Object.assign(places, items)); else Object.assign(places, localPlaces)
    return Object.entries(places).map(([id, p]) => {
      const list: number[] = []
      Object.values(ratings).forEach(r => { if (typeof r[id] === 'number') list.push(r[id]) })
      return { id, name: p.name, lat: p.lat, lng: p.lng, ratings: list, mine: ratings[me]?.[id] }
    }).filter(sp => sp.ratings.length > 0)
  }, [server, serverSpots, backend, sharedPlaces, sharedRatings, localPlaces, localRatings, me])

  // private per-person state (account, contacts, settings...) stored in the database, restored on a new device
  const accountRef = useRef(account); accountRef.current = account
  useEffect(() => {
    if (!backend) return
    let alive = true
    ;(async () => {
      try {
        const snap = await backend.db.doc(statePath(backend.uid)).get()
        const d = snap.exists ? snap.data() : undefined
        if (alive && d && !accountRef.current && d.account) {
          setAccount(d.account as Account); setOnboarded(!!d.onboarded)
          if (Array.isArray(d.contacts)) setContacts(d.contacts as Contact[])
          if (Array.isArray(d.schedules)) setSchedules(d.schedules as Schedule[])
          if (d.settings) setSettings(d.settings as Settings)
          if (d.home) setHome(d.home as LatLng)
          setScreenRaw(cur => (cur === 'signup' || cur === 'otp' ? (d.onboarded ? 'home' : 'contactsetup') : cur))
        }
      } catch { /* offline: local data still works */ }
      if (alive) setHydrated(true)
    })()
    return () => { alive = false }
  }, [backend])
  useEffect(() => {
    if (!backend || !hydrated || !account) return
    const t = setTimeout(() => {
      writeChain.current = writeChain.current.then(() => backend.db.doc(statePath(backend.uid)).set({ account, onboarded, contacts, schedules, settings, home: home ?? null }).catch(() => undefined))
    }, 800)
    return () => clearTimeout(t)
  }, [backend, hydrated, account, onboarded, contacts, schedules, settings, home])

  // ---------- server mode: load everything from the database, then write changes back ----------
  type Me = { account: Account; onboarded: boolean; home: LatLng | null; settings: Settings; contacts: Contact[]; schedules: Schedule[] }
  const hydrate = useCallback(async () => {
    const me = await api<Me>('GET', '/me')
    known.current = { name: me.account.name, scheduleIds: new Set(me.schedules.map(x => x.id)) }
    setAccount(me.account); setOnboarded(me.onboarded); setContacts(me.contacts); setSchedules(me.schedules); setSettings(me.settings); setHome(me.home)
    setServerReady(true)
    return me
  }, [])
  useEffect(() => {
    if (mode !== 'server') return
    if (!getToken()) { setAccount(null); setOnboarded(false); setScreenRaw(cur => (cur === 'login' ? cur : 'signup')); return }
    hydrate().then(me => setScreenRaw(cur => (['signup', 'login', 'otp'].includes(cur) ? (me.onboarded ? 'home' : 'contactsetup') : cur)))
      .catch(e => { if (e instanceof ApiError && e.status === 401) { setToken(null); setAccount(null); setOnboarded(false); setScreenRaw('signup') } })
  }, [mode, hydrate])
  const refreshPlaces = useCallback(async () => {
    try {
      const r = await api<{ places: { id: string; name: string; lat: number; lng: number; count: number; avg: number; mine?: number }[] }>('GET', '/places')
      // the server sends each place's average + count; the map UI wants a list of ratings, so expand it (same average, same count)
      setServerSpots(r.places.map(p => ({ id: p.id, name: p.name, lat: p.lat, lng: p.lng, ratings: Array(p.count).fill(p.avg), mine: p.mine })))
    } catch { /* keep the last list */ }
  }, [])
  useEffect(() => {
    if (!server || !serverReady) return
    refreshPlaces(); const t = setInterval(refreshPlaces, 15000); return () => clearInterval(t)
  }, [server, serverReady, refreshPlaces])
  const syncFail = useCallback((e: unknown) => { setToast(e instanceof ApiError ? e.message : 'Couldn\u2019t save to the server') }, [])
  const live = server && serverReady
  useEffect(() => { if (!live) return; const t = setTimeout(() => { api('PUT', '/settings', settings).catch(syncFail) }, 600); return () => clearTimeout(t) }, [live, settings, syncFail])
  useEffect(() => { if (!live) return; const t = setTimeout(() => { api('PATCH', '/me', { home }).catch(syncFail) }, 600); return () => clearTimeout(t) }, [live, home, syncFail])
  useEffect(() => {
    if (!live || !account || account.name === known.current.name) return
    const t = setTimeout(() => { api('PATCH', '/me', { name: account.name }).then(() => { known.current.name = account.name }).catch(syncFail) }, 600); return () => clearTimeout(t)
  }, [live, account, syncFail])
  useEffect(() => { // saved check-in times: create new ones, delete removed ones
    if (!live) return
    const kn = known.current.scheduleIds
    schedules.filter(x => !kn.has(x.id)).forEach(x => {
      kn.add(x.id)
      api<{ id: string }>('POST', '/schedules', { label: x.label, h: x.h, m: x.m, days: x.days }).then(r => { kn.delete(x.id); kn.add(r.id); setSchedules(list => list.map(y => (y.id === x.id ? { ...y, id: r.id } : y))) }).catch(e => { kn.delete(x.id); syncFail(e) })
    })
    ;[...kn].filter(id => /^\d+$/.test(id) && !schedules.some(x => x.id === id)).forEach(id => { kn.delete(id); api('DELETE', '/schedules/' + id).catch(syncFail) })
  }, [live, schedules, syncFail])

  const localCode = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return String(100000 + (a[0] % 900000)) }
  /** Step 1 of sign-up: name, phone and password. Returns an error message, or null when the code was sent. */
  const requestOtp = useCallback(async (name: string, phone: string, password: string): Promise<string | null> => {
    if (server) {
      try { const r = await api<{ devCode?: string }>('POST', '/auth/signup', { name, phone, password }); setOtp({ code: r.devCode ?? '', name, phone, sentAt: Date.now() }); go('otp'); return null }
      catch (e) { return (e as Error).message }
    }
    setOtp({ code: localCode(), name, phone, sentAt: Date.now() }); go('otp'); return null
  }, [go, server])
  const login = useCallback(async (phone: string, password: string): Promise<string | null> => {
    try { const r = await api<{ devCode?: string }>('POST', '/auth/login', { phone, password }); setOtp({ code: r.devCode ?? '', name: '', phone, sentAt: Date.now(), login: true }); go('otp'); return null }
    catch (e) { return (e as Error).message }
  }, [go])
  const resendOtp = useCallback(async (): Promise<string | null> => {
    if (server && otp) {
      try { const r = await api<{ devCode?: string }>('POST', '/auth/resend', { phone: otp.phone }); setOtp(o => (o ? { ...o, code: r.devCode ?? '', sentAt: Date.now() } : o)); return null }
      catch (e) { return (e as Error).message }
    }
    setOtp(o => (o ? { ...o, code: localCode(), sentAt: Date.now() } : o)); return null
  }, [server, otp])
  /** Returns true when the code is right, otherwise an error message. */
  const verifyOtp = useCallback(async (input: string): Promise<true | string> => {
    if (!otp) return 'Start again'
    if (server) {
      try { const r = await api<{ token: string }>('POST', '/auth/verify', { phone: otp.phone, code: input }); setToken(r.token); await hydrate(); return true }
      catch (e) { return (e as Error).message }
    }
    if (input === otp.code) { setAccount({ name: otp.name, phone: otp.phone }); return true }
    return 'That code is not right. Try again.'
  }, [otp, server, hydrate])
  const finishOnboarding = useCallback(() => { setOnboarded(true); if (server) api('PATCH', '/me', { onboarded: true }).catch(syncFail); go('home') }, [go, server, syncFail])
  const logout = useCallback(() => { setLiveToken(null); setSharing({ active: false, ids: [] }); if (server) { if (journeyId.current) { api('PATCH', '/journeys/' + journeyId.current, { outcome: 'cancelled' }).catch(() => undefined); journeyId.current = null }  api('POST', '/auth/logout').catch(() => undefined); setToken(null); setServerReady(false); setServerSpots([]) } if (backend) { backend.db.doc(statePath(backend.uid)).delete().catch(() => undefined) } wipe(); setAccount(null); setOnboarded(false); setContacts([]); setLocalPlaces({}); setLocalRatings({}); setSchedules([]); setHome(null); setJourney(null); setSharing({ active: false, ids: [] }); setOtp(null); go('signup') }, [go, backend, server])

  useEffect(() => {
    if (!server) return
    setExpiredHandler(() => { setToken(null); setServerReady(false); setServerSpots([]); setAccount(null); setOnboarded(false); setContacts([]); setSchedules([]); setHome(null); setJourney(null); setOtp(null); setToast('Your session expired. Please log in again.'); go('login') })
    return () => setExpiredHandler(null)
  }, [server, go])

  const startSos = useCallback(() => { buzz(80); setCountdownStart(Date.now()); go('countdown') }, [buzz, go])
  useEffect(() => { try { if (liveToken && sharing.active) localStorage.setItem('sh.live', JSON.stringify({ token: liveToken, ids: sharing.ids })); else localStorage.removeItem('sh.live') } catch { /* storage unavailable */ } }, [liveToken, sharing])
  const startLive = useCallback(async (): Promise<string | null> => {
    if (!server) return null
    try { const r = await api<{ token: string }>('POST', '/live/start', {}); setLiveToken(r.token); return r.token } catch { return null }
  }, [server])
  const stopLive = useCallback(() => { setLiveToken(null); setLiveStatus('waiting'); if (server) api('POST', '/live/stop', {}).catch(() => undefined) }, [server])
  const confirmSharing = useCallback(async (ids: string[]) => {
    setSharing({ active: true, ids })
    if (server) { const t = await startLive(); if (!t) setToast('Couldn\u2019t start live sharing. Check your connection.') }
  }, [server, startLive])
  const stopSharing = useCallback(() => { setSharing({ active: false, ids: [] }); stopLive() }, [stopLive])
  // While a share is on, send the phone's position: at most every 8 seconds when it moves (the newest fix is never dropped),
  // and again every 20 seconds when it doesn't, so a still phone does not look like a lost signal.
  useEffect(() => {
    if (!server || !liveToken || !navigator.geolocation) return
    let pos: { lat: number; lng: number; acc: number } | null = null, trailing: number | undefined
    const post = () => {
      if (!pos) return
      lastSent.current = Date.now()
      api('POST', '/live/update', pos).catch(e => { if (e instanceof ApiError && e.status === 404) { setLiveToken(null); setSharing({ active: false, ids: [] }) } })
    }
    const id = navigator.geolocation.watchPosition(p => {
      setLiveStatus('ok'); pos = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }
      const wait = 8000 - (Date.now() - lastSent.current)
      if (wait <= 0) post(); else if (trailing === undefined) trailing = window.setTimeout(() => { trailing = undefined; post() }, wait)
    }, e => { if (e.code === 1) setLiveStatus('blocked') }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 })
    const beat = window.setInterval(() => { if (pos && Date.now() - lastSent.current >= 20000) post() }, 5000)
    return () => { navigator.geolocation.clearWatch(id); window.clearInterval(beat); window.clearTimeout(trailing) }
  }, [server, liveToken])
  const fireAlert = useCallback((kind: 'sos' | 'missed_checkin' = 'sos') => {
    setSentTo(selected.map(c => c.name)); buzz([200, 100, 200]); go(kind === 'missed_checkin' ? 'missed' : 'sent')
    if (server) {
      const jid = journeyId.current
      void (async () => {
        let message = settings.message
        // the alert carries a live-location link, so the people who get it can follow you on a map
        const t = (kind === 'sos' ? settings.shareOnSos : !!liveToken) ? (liveToken ?? await startLive()) : null
        if (t) { message += ' Live location: ' + liveUrl(t); setSharing(sh => (sh.active ? sh : { active: true, ids: selected.map(c => c.id) })) }
        api('POST', '/alerts', { kind, journeyId: kind === 'missed_checkin' && jid ? Number(jid) : undefined, message, lat: settings.shareOnSos && user ? user.lat : null, lng: settings.shareOnSos && user ? user.lng : null }).catch(syncFail)
      })()
      if (kind === 'missed_checkin' && journeyId.current) { api('PATCH', '/journeys/' + journeyId.current, { outcome: 'missed' }).catch(() => undefined); journeyId.current = null }
    }
  }, [selected, buzz, go, server, settings.message, settings.shareOnSos, user, syncFail, liveToken, startLive])
  const startJourney = useCallback((deadline: number, label: string) => {
    const startedAt = Date.now(); setJourney({ startedAt, deadline, label }); go('journey')
    if (server) api<{ id: string }>('POST', '/journeys', { label, startedAt, deadline }).then(r => { journeyId.current = r.id }).catch(() => undefined)
  }, [go, server])
  const extendJourney = useCallback((minutes: number) => { setJourney(j => (j ? { ...j, deadline: j.deadline + minutes * 60000 } : j)); setToast(`Check-in extended by ${minutes} min`); go('journey') }, [go])
  // leave a journey without arriving (cancelled, or turned into an SOS): tell the server so it does not raise a "missed" alert later
  const closeJourney = useCallback((outcome: 'cancelled') => { setJourney(null); if (server && journeyId.current) { api('PATCH', '/journeys/' + journeyId.current, { outcome }).catch(() => undefined); journeyId.current = null } }, [server])
  const endJourney = useCallback(() => { setJourney(null); go('arrived'); if (server && journeyId.current) { api('PATCH', '/journeys/' + journeyId.current, { outcome: 'arrived' }).catch(() => undefined); journeyId.current = null } }, [go, server])

  const refreshContacts = useCallback(async () => { try { const me = await api<{ contacts: Contact[] }>('GET', '/me'); setContacts(me.contacts) } catch { /* keep local list */ } }, [])
  const toggleContact = (id: string) => {
    const next = !contacts.find(c => c.id === id)?.selected
    setContacts(cs => cs.map(c => (c.id === id ? { ...c, selected: next } : c)))
    if (live && /^\d+$/.test(id)) api('PATCH', '/contacts/' + id, { selected: next }).catch(syncFail)
  }
  const addContacts = (list: { name: string; phone: string; relation: string }[]) => {
    setContacts(cs => [...cs, ...list.filter(n => !cs.some(c => c.phone === n.phone)).map((n, i) => ({ id: 'c' + Date.now() + i, name: n.name.trim(), phone: n.phone, relation: n.relation, selected: true }))])
    if (live) api('POST', '/contacts', { contacts: list }).then(refreshContacts).catch(e => { syncFail(e); refreshContacts() })
  }
  const removeContact = (id: string) => {
    setContacts(cs => cs.filter(c => c.id !== id))
    if (live && /^\d+$/.test(id)) api('DELETE', '/contacts/' + id).catch(syncFail)
  }
  const saveRating = async (stars: number): Promise<string | null> => {
    if (!draft) return null
    if (server) {
      try {
        const r = await api<{ placeId: string }>('POST', '/ratings', draft.id ? { placeId: draft.id, stars } : { name: draft.name.trim() || 'Pinned place', lat: draft.lat, lng: draft.lng, stars })
        await refreshPlaces(); return r.placeId
      } catch (e) { syncFail(e); return null }
    }
    const id = draft.id ?? 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
    const place: PlaceDoc = { name: draft.name.trim() || 'Pinned place', lat: draft.lat, lng: draft.lng, at: Date.now() }
    if (backend) {
      try {
        if (!draft.id) {
          const ref = backend.db.doc('places/' + backend.uid); const snap = await ref.get()
          const items = { ...((snap.exists && (snap.data()?.items as Record<string, PlaceDoc>)) || {}), [id]: place }
          await ref.set({ items })
        }
        const rref = backend.db.doc('ratings/' + backend.uid); const rs = await rref.get()
        await rref.set({ stars: { ...((rs.exists && (rs.data()?.stars as Record<string, number>)) || {}), [id]: stars } })
        return id
      } catch { setToast('Couldn\u2019t save to the shared map. You may need Contributor access.'); return null }
    }
    if (!draft.id) setLocalPlaces(p => ({ ...p, [id]: place }))
    setLocalRatings(r => ({ ...r, [id]: stars }))
    return id
  }
  const clearMyRatings = async () => {
    if (server) { try { await api('DELETE', '/ratings/mine'); await refreshPlaces() } catch (e) { syncFail(e) } return }
    if (backend) {
      try { await backend.db.doc('ratings/' + backend.uid).set({ stars: {} }); await backend.db.doc('places/' + backend.uid).set({ items: {} }) } catch { setToast('Couldn\u2019t clear ratings right now') }
    } else { setLocalPlaces({}); setLocalRatings({}) }
  }

  return { account, setAccount, onboarded, screen, go, overlay, setOverlay, otp, requestOtp, resendOtp, verifyOtp, finishOnboarding, logout,
    mode, server, login, contacts, selected, toggleContact, addContacts, removeContact, settings, setSettings, spots, clearMyRatings, online, schedules, setSchedules, home, setHome, user, setUser,
    sharing, setSharing, liveToken, liveStatus, confirmSharing, stopSharing, journey, setJourney, pendingExtend, setPendingExtend, countdownStart, startSos, fireAlert, sentTo, startJourney, extendJourney, endJourney, closeJourney, missed, setMissed,
    draft, setDraft, saveRating, selSpot, setSelSpot, fake, setFake, toast, setToast, buzz, confirmBox, setConfirmBox, ask, offline }
}

export type App = ReturnType<typeof useAppState>
const Ctx = createContext<App | null>(null)
export function AppProvider({ children }: { children: ReactNode }) { const v = useAppState(); return <Ctx.Provider value={v}>{children}</Ctx.Provider> }
export function useApp() { const v = useContext(Ctx); if (!v) throw new Error('AppProvider missing'); return v }
