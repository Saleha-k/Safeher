import { HeroArt } from './HeroArt'
import { useEffect, useMemo, useRef, useState } from 'react'
import { avgOf, DEFAULT_CENTER, dayWord, fmtClock, liveUrl, nextOccurrence, useApp, useNow } from './store'
import { searchGazetteer } from './places'
import { BottomNav, Button, Card, ContactForm, Header, HoldSos, Icon, IconName, Radio, Ring, Sheet, Switch, Wheel, fmt, pickContacts } from './ui'
import { MapView } from './map'

const STARS: { x: number; y: number; s: number; c: string; d: number; dl: number; t: number }[] = [
  { x: 8, y: 12, s: 12, c: '#F2C9A5', d: 3.2, dl: 0, t: 11 }, { x: 78, y: 8, s: 9, c: '#DDAECB', d: 4.1, dl: -1, t: 14 }, { x: 90, y: 30, s: 14, c: '#F2C9A5', d: 3.6, dl: -2, t: 12 },
  { x: 18, y: 34, s: 8, c: '#DDAECB', d: 2.8, dl: -.5, t: 13 }, { x: 55, y: 20, s: 7, c: '#EBBF9A', d: 3.9, dl: -3, t: 10 }, { x: 5, y: 58, s: 13, c: '#F2C9A5', d: 4.4, dl: -1.5, t: 15 },
  { x: 70, y: 52, s: 8, c: '#DDAECB', d: 3.1, dl: -2.5, t: 12 }, { x: 40, y: 70, s: 10, c: '#EBBF9A', d: 3.7, dl: -.8, t: 13 }, { x: 88, y: 74, s: 12, c: '#F2C9A5', d: 4.2, dl: -3.5, t: 11 },
  { x: 24, y: 86, s: 7, c: '#DDAECB', d: 2.9, dl: -1.2, t: 14 }, { x: 62, y: 90, s: 9, c: '#F2C9A5', d: 3.4, dl: -2.2, t: 12 }, { x: 48, y: 45, s: 6, c: '#DDAECB', d: 3.3, dl: -.3, t: 10 },
  { x: 33, y: 8, s: 6, c: '#F2C9A5', d: 4.6, dl: -2.8, t: 16 }, { x: 95, y: 55, s: 7, c: '#EBBF9A', d: 3.0, dl: -1.8, t: 13 },
]
function Stars() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
      {STARS.map((st, i) => (
        <span key={i} className="fly absolute block" style={{ left: `${st.x}%`, top: `${st.y}%`, width: st.s * 1.5, height: st.s * 1.5, ['--t' as string]: `${st.t}s`, animationDelay: `${st.dl}s` }}>
          <svg viewBox="0 0 24 24" className="twinkle block w-full h-full" style={{ ['--d' as string]: `${st.d}s`, animationDelay: `${st.dl}s` }}><path d="M12 0C13 8 16 11 24 12 16 13 13 16 12 24 11 16 8 13 0 12 8 11 11 8 12 0z" fill={st.c} /></svg>
        </span>
      ))}
    </div>
  )
}

export function Frame({ children, nav = true }: { children: React.ReactNode; nav?: boolean }) {
  return (
    <div className="relative flex flex-col h-full bg-cream overflow-hidden">
      <Stars />
      <div className="drift absolute -top-24 -right-20 w-64 h-64 rounded-full bg-peach/50" aria-hidden="true" />
      <div className="drift absolute top-[580px] -left-36 w-60 h-60 rounded-full bg-gradient-to-br from-mauve to-plum opacity-90" style={{ animationDelay: '-4s' }} aria-hidden="true" />
      <div className="screen-in relative flex-1 flex flex-col overflow-y-auto">{children}</div>
      {nav && <BottomNav />}
    </div>
  )
}

function Hero() {
  const [t, setT] = useState({ x: 0, y: 0 })
  return (
    <div onPointerMove={e => { const r = e.currentTarget.getBoundingClientRect(); setT({ x: -((e.clientY - r.top) / r.height - 0.5) * 8, y: ((e.clientX - r.left) / r.width - 0.5) * 8 }) }} onPointerLeave={() => setT({ x: 0, y: 0 })}
      style={{ transform: `perspective(800px) rotateX(${t.x}deg) rotateY(${t.y}deg)`, transition: 'transform .2s ease-out' }}
      className="rise mx-4 mt-3 rounded-[26px] bg-gradient-to-r from-peach/70 to-cream p-5 pr-3 flex items-center overflow-hidden relative h-[190px] shadow-card">
      <div className="z-10">
        <h2 className="hero-h hz-f1 font-display text-[27px] leading-[31px]">Walk Safer,<br />Together</h2>
        <p className="hz-f2 text-[13px] text-plum mt-3 leading-5">Share your location,<br />get help instantly.</p>
        <div className="hz-f3 w-8 h-[3px] rounded-full bg-mauve mt-3" />
      </div>
      <HeroArt />
    </div>
  )
}

export function Home() {
  const { go, startSos, selected, sharing, fake, setFake, setToast, settings } = useApp()
  const now = useNow(!!fake, 500)
  const tools: { label: string; icon: IconName; act: () => void }[] = [
    { label: 'Fake Call', icon: 'phone', act: () => setFake({ caller: settings.fakeName.trim() || 'Mum', at: Date.now() + settings.fakeDelay * 1000 }) },
    { label: 'Safety Map', icon: 'map', act: () => go('map') },
    { label: 'Check-In', icon: 'check', act: () => go('checkin') },
    { label: 'Trusted Circle', icon: 'users', act: () => go('share') },
  ]
  const onSos = () => { if (selected.length === 0) { setToast('Add at least one trusted contact first'); go('share'); return } startSos() }
  return (
    <Frame>
      <div className="flex items-center px-4 mt-9 h-11 shrink-0">
        <Icon name="shield" size={30} className="text-mauve" />
        <span className="text-2xl font-bold tracking-tight ml-2 flex-1">SafeHer</span>
        <button aria-label="Profile and settings" onClick={() => go('settings')} className="w-11 h-11 rounded-full bg-white shadow-card grid place-items-center tap-mauve"><Icon name="profile" size={22} className="text-mauve" /></button>
      </div>
      {fake && fake.at > now && <div className="mx-4 mt-2 text-sm bg-peach/80 rounded-full px-3 py-1.5 text-center">Fake call from {fake.caller} in {Math.ceil((fake.at - now) / 1000)}s</div>}
      <Hero />
      {sharing.active && <button onClick={() => go('sharing')} className="mx-auto mt-3 text-sm bg-white border border-mauve/20 rounded-full px-3 py-1.5 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-sage" />Sharing live with {sharing.ids.length} {sharing.ids.length === 1 ? 'person' : 'people'}</button>}
      <div className="flex flex-col items-center mt-3">
        <HoldSos onActivate={onSos} holdMs={settings.holdMs} />
      </div>
      <div className="grid grid-cols-2 gap-3 px-6 mt-5 mb-4" style={{ perspective: '800px' }}>
        {tools.map((t, i) => (
          <Card soft key={t.label} onClick={t.act} style={{ ['--i' as string]: i + 2 }} className="rise h-[60px] flex items-center gap-2 px-2"><Icon name={t.icon} size={26} className="text-mauve" /><span className="text-xs font-semibold">{t.label}</span></Card>
        ))}
      </div>
    </Frame>
  )
}

export function Countdown() {
  const { countdownStart, settings, go, fireAlert, selected } = useApp()
  const now = useNow(true, 100)
  const total = settings.countdown * 1000
  const left = total - (now - countdownStart)
  useEffect(() => { if (left <= 0) fireAlert() }, [left, fireAlert])
  return (
    <Frame nav={false}>
      <Header title="Sending alert" />
      <p className="text-center text-sm text-mauve mt-2 px-8">Your Trusted Circle will be alerted with your live location.</p>
      <div className="flex justify-center mt-10"><Ring progress={1 - left / total} size={190} stroke={12} color="#935073"><div><div className="text-6xl font-bold">{Math.max(0, Math.ceil(left / 1000))}</div><div className="text-sm text-mauve">seconds</div></div></Ring></div>
      <Card className="mx-6 mt-8 p-4 text-sm"><span className="text-mauve text-sm">Alerting</span><div className="font-semibold mt-0.5">{selected.map(c => c.name).join(', ') || 'No one selected'}</div></Card>
      <div className="mt-auto p-5"><Button variant="danger" arrow={false} onClick={() => go('home')}>Cancel Alert</Button></div>
    </Frame>
  )
}

export function Sent() {
  const { sentTo, go, settings } = useApp()
  return (
    <Frame nav={false}>
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
        <div className="pop w-24 h-24 rounded-full bg-plum text-white grid place-items-center shadow-sos"><Icon name="check" size={52} /></div>
        <h1 className="font-display text-3xl mt-6">Alert sent</h1>
        <p className="text-sm text-mauve mt-2">{sentTo.length ? <>Delivered to <b className="text-plum">{sentTo.join(', ')}</b>{settings.shareOnSos && ' with your live location'}.</> : 'No contacts were selected.'}</p>
        <Card className="mt-6 p-3 text-sm w-full text-left"><span className="text-mauve">Message</span><br />“{settings.message}”</Card>
        <Card className="mt-3 p-4 text-sm w-full">Stay where it is safe. Help is on the way from your circle. If you are in danger, also call <b>15</b> (Police) or <b>1122</b> (Rescue).</Card>
        <p className="text-xs text-mauve mt-3">Prototype: alerts are simulated and no real messages are sent.</p>
      </div>
      <div className="p-5"><Button onClick={() => go('home')}>Back to Home</Button></div>
    </Frame>
  )
}

export function SafetyMap() {
  const { spots, user, setUser, home, selSpot, setSelSpot, setDraft, setOverlay, setToast } = useApp()
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null)
  const [filter, setFilter] = useState<'all' | 'safe' | 'caution'>('all')
  const [geoMsg, setGeoMsg] = useState(''), [locating, setLocating] = useState(false), [placingMe, setPlacingMe] = useState(false)
  const [q, setQ] = useState('')
  const [focus, setFocus] = useState<{ lat: number; lng: number; z: number; n: number } | null>(null)
  const [online, setOnline] = useState<{ name: string; lat: number; lng: number }[] | null>(null)
  const [searching, setSearching] = useState(false), [searchNote, setSearchNote] = useState('')
  const fly = (lat: number, lng: number, z = 16) => setFocus({ lat, lng, z, n: Date.now() })
  const term = q.trim()
  const rated = term ? spots.filter(x => x.name.toLowerCase().includes(term.toLowerCase())).slice(0, 4) : []
  const known = searchGazetteer(term)
  const search = async () => {
    if (!term) return
    setSearching(true); setSearchNote('')
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 6000)
      const c = user ?? home ?? DEFAULT_CENTER
      const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(term)}&limit=6&lang=en&lat=${c.lat}&lon=${c.lng}`, { signal: ctl.signal }); clearTimeout(t)
      const j = (await r.json()) as { features: { geometry: { coordinates: [number, number] }; properties: { name?: string; street?: string; city?: string; state?: string; country?: string } }[] }
      setOnline(j.features.map(f => { const p = f.properties; return { name: [p.name ?? p.street, p.city, p.state, p.country].filter((v, i, a) => v && a.indexOf(v) === i).join(', '), lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] } }))
      if (j.features.length === 0 && rated.length === 0 && known.length === 0) setSearchNote('No places found. Try another spelling or tap the map to drop a pin.')
    } catch { setOnline(null); if (rated.length === 0 && known.length === 0) setSearchNote('Online search isn\u2019t reachable right now, and nothing in the built-in list matches. Tap the map to drop a pin instead.') }
    setSearching(false)
  }
  // search as you type (after a short pause)
  useEffect(() => {
    if (term.length < 3) return
    const t = setTimeout(() => { void search() }, 500)
    return () => clearTimeout(t)
  }, [term]) // eslint-disable-line react-hooks/exhaustive-deps
  const clearSearch = () => { setQ(''); setOnline(null); setSearchNote('') }
  const pickSpot = (id: string, lat: number, lng: number) => { setSelSpot(id); setPin(null); clearSearch(); fly(lat, lng) }
  const pickPlace = (lat: number, lng: number) => { setPin({ lat, lng }); setSelSpot(null); clearSearch(); fly(lat, lng) }
  const approximate = async () => {
    setGeoMsg(''); setLocating(true)
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 6000)
      const r = await fetch('https://ipwho.is/', { signal: ctl.signal }); clearTimeout(t)
      const j = (await r.json()) as { success?: boolean; latitude?: number; longitude?: number; city?: string }
      if (!j.success || typeof j.latitude !== 'number' || typeof j.longitude !== 'number') throw new Error('no fix')
      setUser({ lat: j.latitude, lng: j.longitude, acc: 5000 }); fly(j.latitude, j.longitude, 12)
      setToast(`Approximate location${j.city ? ': ' + j.city : ''} (city level, not exact)`)
    } catch { setGeoMsg('Couldn\u2019t work out an approximate location either. Use \u201cSet it on the map\u201d instead.') }
    setLocating(false)
  }
  const locate = () => {
    setGeoMsg(''); setPlacingMe(false)
    if (!window.isSecureContext) { setGeoMsg('Your phone only shares its exact location with a secure (https) link. This copy was opened as a file or an insecure address, so exact location is blocked here.'); return }
    if (!navigator.geolocation) { setGeoMsg('This browser can\u2019t share your location.'); return }
    setLocating(true)
    try {
      navigator.geolocation.getCurrentPosition(p => { setLocating(false); setUser({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }); fly(p.coords.latitude, p.coords.longitude, 16); setToast(`Located you (about ${Math.round(p.coords.accuracy)} m)`) },
        e => { setLocating(false); setGeoMsg(e.code === 1 ? 'Location permission is off. Allow it for this site in your browser settings, then tap Try again.' : 'Couldn\u2019t get your location. Check that location is turned on.') }, { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 })
    } catch { setLocating(false); setGeoMsg('Location isn\u2019t available here.') }
  }
  const shown = spots.filter(s => filter === 'all' || (filter === 'safe' ? avgOf(s.ratings) >= 3.5 : avgOf(s.ratings) < 3.5))
  const cur = spots.find(s => s.id === selSpot)
  const center = useMemo(() => user ?? home ?? DEFAULT_CENTER, [user, home])
  const rateCur = () => { if (cur) setDraft({ id: cur.id, lat: cur.lat, lng: cur.lng, name: cur.name }); else if (pin) setDraft({ lat: pin.lat, lng: pin.lng, name: '' }); setOverlay('rate') }
  const hasResults = rated.length > 0 || known.length > 0 || (online && online.length > 0) || searching || !!searchNote
  return (
    <Frame>
      <Header title="Safety Map" back="home" />
      <div className="relative flex-1 min-h-[380px] mx-4 mb-2 rounded-[26px] overflow-hidden border border-mauve/15 shadow-card">
        <div className="absolute inset-0"><MapView className="h-full w-full" center={center} zoom={user || home ? 15 : 12} user={user} home={home} spots={shown} selectedId={selSpot} pin={pin} focus={focus}
          onPick={p => { if (placingMe) { setUser({ ...p, acc: 0 }); setPlacingMe(false); setToast('Your location is set'); return } setPin(p); setSelSpot(null) }} onSelect={id => { setSelSpot(id); setPin(null) }} /></div>
        <div className="absolute inset-x-3 top-3 z-[600]">
          <form onSubmit={e => { e.preventDefault(); void search() }} className="flex gap-2">
            <div className="relative flex-1 min-w-0">
              <input aria-label="Search for a place" value={q} onChange={e => { setQ(e.target.value); setOnline(null); setSearchNote('') }} placeholder="Search a place or area" className="w-full h-12 rounded-full border border-mauve/20 bg-white shadow-card pl-4 pr-12 text-base font-ui" />
              {q && <button type="button" aria-label="Clear search" onClick={clearSearch} className="absolute right-0 top-0 h-12 w-12 grid place-items-center text-mauve"><Icon name="close" size={18} /></button>}
            </div>
            <button type="submit" aria-label="Search" disabled={!term || searching} className="w-12 h-12 rounded-full bg-plum text-white grid place-items-center shadow-btn disabled:opacity-100 hover:bg-mauve"><Icon name="search" size={20} /></button>
          </form>
          {hasResults && (
            <div className="mt-2 bg-white rounded-card border border-mauve/20 shadow-card overflow-hidden max-h-60 overflow-y-auto">
              {rated.map(m => <button key={m.id} onClick={() => pickSpot(m.id, m.lat, m.lng)} className="w-full text-left px-3 py-2 text-sm border-b border-mauve/10 hover:bg-[#935073] hover:text-white flex items-center gap-2"><Icon name="star" size={16} fill="#935073" className="text-mauve shrink-0" /><span className="flex-1 truncate">{m.name}</span><span className="text-xs">{avgOf(m.ratings).toFixed(1)} · {m.ratings.length}</span></button>)}
              {known.map(g => <button key={g.name + g.area} onClick={() => pickPlace(g.lat, g.lng)} className="w-full text-left px-3 py-2 text-sm border-b border-mauve/10 hover:bg-[#935073] hover:text-white"><span className="font-semibold">{g.name}</span><span className="block text-xs opacity-80">{g.area}</span></button>)}
              {online?.map((r, i) => <button key={i} onClick={() => pickPlace(r.lat, r.lng)} className="w-full text-left px-3 py-2 text-xs border-b border-mauve/10 hover:bg-[#935073] hover:text-white line-clamp-2">{r.name}</button>)}
              {searching && <div className="px-3 py-2 text-sm text-mauve">Searching online…</div>}
              {searchNote && <div className="px-3 py-2 text-sm text-mauve">{searchNote}</div>}
                          </div>
          )}
          {!hasResults && (
            <div className="mt-2 flex flex-col items-start gap-2">
            <div className="flex gap-2">
              {(['all', 'safe', 'caution'] as const).map(f => <button key={f} onClick={() => setFilter(f)} className={'t-small px-4 rounded-full text-sm font-medium border shadow-card ' + (filter === f ? 'bg-plum text-white border-plum' : 'bg-white border-mauve/20')}>{f === 'all' ? 'All' : f === 'safe' ? 'Safer spots' : 'Use caution'}</button>)}
            </div>
            <div className="bg-white/95 rounded-full border border-mauve/20 shadow-card px-3 py-1.5 text-xs flex items-center gap-2.5 whitespace-nowrap" aria-label="Map key">{[['#6E8F6A', 'Safer'], ['#C9923B', 'Mixed'], ['#B5483F', 'Caution']].map(([c, l]) => <span key={l} className="flex items-center gap-1"><span className="w-3 h-3 rounded-full" style={{ background: c }} />{l}</span>)}<span className="text-mauve">Pin number = rating</span></div>
            </div>
          )}
        </div>
        <div className="absolute inset-x-3 bottom-3 z-[600] flex flex-col items-end gap-2">
          {placingMe && <div role="status" className="self-stretch text-sm bg-plum text-white rounded-card px-3 py-2">Tap the map where you are right now.</div>}
          {geoMsg && <div role="alert" className="self-stretch text-sm bg-white border border-mauve/30 rounded-card p-3 shadow-card"><p>{geoMsg}</p><div className="flex flex-wrap gap-2 mt-2"><button onClick={() => void approximate()} className="t-small px-4 rounded-full bg-plum text-white font-semibold">Use approximate location</button><button onClick={() => { setPlacingMe(true); setGeoMsg('') }} className="t-small px-4 rounded-full border border-mauve/30 font-semibold">Set it on the map</button><button onClick={locate} className="t-small px-4 rounded-full border border-mauve/30 font-semibold">Try again</button></div></div>}
          <button aria-label="Find my location" onClick={locate} className="w-12 h-12 rounded-full bg-plum text-white grid place-items-center shadow-sos hover:bg-mauve"><Icon name="locate" size={22} className={locating ? 'animate-pulse' : ''} /></button>
          <div className="self-stretch bg-white rounded-card border border-mauve/15 shadow-card p-3 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              {cur ? <><div className="font-semibold truncate">{cur.name}</div><div className="text-sm text-mauve">{cur.ratings.length} rating{cur.ratings.length > 1 ? 's' : ''} · avg {avgOf(cur.ratings).toFixed(1)}{cur.mine !== undefined ? ` · you gave ${cur.mine}` : ''}</div></>
                : pin ? <><div className="font-semibold">New place</div><div className="text-sm text-mauve">Rate how safe it feels.</div></>
                : <div className="text-sm text-mauve">{spots.length === 0 ? 'No ratings yet. Search or tap the map to add a place.' : `${spots.length} rated place${spots.length > 1 ? 's' : ''}. Tap a pin, search, or tap the map.`}</div>}
            </div>
            <button disabled={!cur && !pin} onClick={rateCur} className="px-5 h-12 rounded-full bg-gradient-to-b from-[#6a3d70] to-plum text-white text-sm font-semibold shadow-btn disabled:cursor-not-allowed hover:from-mauve hover:to-mauve">Rate</button>
          </div>
        </div>
      </div>
    </Frame>
  )
}

export function TrustedCircle() {
  const { contacts, toggleContact, addContacts, removeContact, selected, go, setSharing, ask } = useApp()
  const [adding, setAdding] = useState(false), [msg, setMsg] = useState('')
  const fromContacts = async () => { setMsg(''); const r = await pickContacts(); if (r.list.length) addContacts(r.list); setMsg(r.msg) }
  return (
    <Frame>
      <Header title="Who can see my location?" back="home" />
      <p className="text-sm text-mauve text-center px-8 mt-1">Pick the people in your Trusted Circle who can see you.</p>
      <div className="px-6 mt-4 flex flex-col gap-3">
        {contacts.length === 0 && <Card soft className="p-5 text-center text-sm text-mauve">Your circle is empty. Add someone you trust to get started.</Card>}
        {contacts.map(c => (
          <div key={c.id} className="flex items-center gap-2">
            <button role="checkbox" aria-checked={c.selected} onClick={() => toggleContact(c.id)} className={'flex-1 min-w-0 h-16 rounded-card px-4 flex items-center gap-3 border text-left ' + (c.selected ? 'bg-peach/70 border-mauve' : 'bg-white border-mauve/10 shadow-card')}>
              <span className="w-10 h-10 rounded-full bg-plum text-white grid place-items-center font-semibold shrink-0">{c.name[0]?.toUpperCase()}</span>
              <span className="flex-1 min-w-0"><span className="block font-semibold text-base truncate">{c.name}</span><span className="block text-sm text-mauve truncate">{c.relation} · {c.phone}</span></span>
              <span className={'w-6 h-6 rounded-full border-2 grid place-items-center shrink-0 ' + (c.selected ? 'bg-plum border-plum text-white' : 'border-mauve/40')}>{c.selected && <span className="text-sm">✓</span>}</span>
            </button>
            <button aria-label={`Remove ${c.name}`} onClick={() => ask({ title: `Remove ${c.name}?`, body: `${c.name} will no longer be alerted or see your location. You can add them again later.`, label: 'Remove', run: () => removeContact(c.id) })} className="w-12 h-12 text-mauve grid place-items-center"><Icon name="trash" size={18} /></button>
          </div>
        ))}
        {adding ? <><ContactForm onAdd={c => { addContacts([c]); setAdding(false) }} /><button onClick={() => setAdding(false)} className="text-sm text-mauve underline">Cancel</button></>
          : <div className="flex gap-2"><button onClick={fromContacts} className="flex-1 h-12 rounded-card border border-dashed border-mauve/50 text-mauve text-sm font-medium flex items-center justify-center gap-1 tap-mauve"><Icon name="users" size={18} />From my contacts</button><button onClick={() => setAdding(true)} className="flex-1 h-12 rounded-card border border-dashed border-mauve/50 text-mauve text-sm font-medium flex items-center justify-center gap-1 tap-mauve"><Icon name="plus" size={18} />Add manually</button></div>}
        {msg && <div role="status" className="text-sm text-mauve px-1">{msg}</div>}
      </div>
      <Card soft className="mx-6 mt-4 p-3 text-sm flex gap-2"><Icon name="shield" size={20} className="text-mauve shrink-0" /><span><b>Your privacy comes first.</b> Only the people you select can see your location, and you can stop sharing any time.</span></Card>
      <div className="px-6 mt-4 mb-4"><Button disabled={selected.length === 0} onClick={() => { setSharing(s => ({ ...s, ids: selected.map(c => c.id) })); go('sharing') }}>Continue</Button></div>
    </Frame>
  )
}


/* ---------- Live location: send the private link, show whether it is working ---------- */
function liveText(name: string, token: string) { return `${name || 'I'} ${name ? 'is' : 'am'} sharing a live location with you on SafeHer. Follow it here: ${liveUrl(token)}` }
function LiveSend({ phone }: { phone: string }) {
  const { liveToken, account } = useApp()
  if (!liveToken) return null
  const text = encodeURIComponent(liveText(account?.name?.split(' ')[0] ?? '', liveToken)), digits = phone.replace(/\D/g, '')
  const cls = 't-small h-9 px-4 rounded-full text-sm font-semibold border border-mauve/30 bg-white text-plum hover:bg-peach/70 grid place-items-center'
  return <div className="flex gap-2 mt-2"><a className={cls} href={`https://wa.me/${digits}?text=${text}`} target="_blank" rel="noopener noreferrer">WhatsApp</a><a className={cls} href={`sms:${phone.replace(/\s/g, '')}?&body=${text}`}>SMS</a></div>
}
function LiveStatus() {
  const { server, liveToken, liveStatus, account, setToast } = useApp()
  if (!server) return <Card className="p-3 text-xs text-mauve text-left">Live sharing needs the SafeHer server. In this offline demo only the on-screen status works.</Card>
  if (!liveToken) return <Card className="p-3 text-xs text-mauve text-left">Creating your private link…</Card>
  const msg = liveStatus === 'blocked' ? 'Location is blocked for this site, so your contacts cannot see you move. Allow location and try again.' : liveStatus === 'ok' ? 'Your location is being sent live. Keep this page open.' : 'Waiting for your phone’s location…'
  const copy = () => { try { void navigator.clipboard.writeText(liveText(account?.name?.split(' ')[0] ?? '', liveToken)).then(() => setToast('Link copied'), () => setToast('Couldn’t copy the link')) } catch { setToast('Couldn’t copy the link') } }
  const share = typeof navigator.share === 'function' ? () => { void navigator.share({ text: liveText(account?.name?.split(' ')[0] ?? '', liveToken) }).catch(() => undefined) } : null
  return (
    <Card className={`p-3 text-xs text-left ${liveStatus === 'blocked' ? 'text-[#B5483F]' : 'text-mauve'}`}>
      {msg}
      <div className="flex gap-2 mt-2"><button onClick={copy} className="t-small h-9 px-4 rounded-full text-sm font-semibold border border-mauve/30 bg-white text-plum hover:bg-peach/70">Copy link</button>{share && <button onClick={share} className="t-small h-9 px-4 rounded-full text-sm font-semibold border border-mauve/30 bg-white text-plum hover:bg-peach/70">Share…</button>}</div>
    </Card>
  )
}

export function SharingDetails() {
  const { selected, sharing, confirmSharing, stopSharing, go, setToast } = useApp()
  return (
    <Frame>
      <Header title="Sharing details" back="share" />
      <p className="text-sm text-mauve text-center px-8 mt-1">Review who will see your live location.</p>
      <div className="px-6 mt-4 flex flex-col gap-3">
        {selected.map(c => <Card key={c.id} className="px-4 py-3"><div className="flex items-center gap-3"><span className="w-10 h-10 rounded-full bg-plum text-white grid place-items-center font-semibold">{c.name[0]?.toUpperCase()}</span><span className="flex-1"><span className="block font-semibold">{c.name}</span><span className="text-sm text-mauve">{c.relation}</span></span><Icon name="check" className="text-sage" /></div>{sharing.active && <LiveSend phone={c.phone} />}</Card>)}
        {selected.length === 0 && <Card className="p-4 text-sm text-mauve text-center">Nobody selected.</Card>}
      </div>
      <div className="mt-auto px-6 mb-4 flex flex-col gap-3">
        {sharing.active && <LiveStatus />}
        {sharing.active && <Button variant="danger" arrow={false} onClick={() => { stopSharing(); setToast('Stopped sharing'); go('home') }}>Stop sharing</Button>}
        <Button disabled={selected.length === 0} onClick={() => { void confirmSharing(selected.map(c => c.id)); go('saved') }}>Confirm Sharing</Button>
      </div>
    </Frame>
  )
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const daysText = (d: number[]) => (d.length === 0 ? 'Once' : d.length === 7 ? 'Every day' : d.map(x => DAYS[x]).join(', '))
const mmss = (ms: number) => { const m = Math.max(0, Math.round(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min` }

export function CheckIn() {
  const { go, journey, selected, schedules, setSchedules, startJourney, ask } = useApp()
  return (
    <Frame>
      <Header title="Check-In" back="home" />
      <div className="mx-6 mt-2 rounded-[26px] bg-white border border-mauve/10 shadow-card flex flex-col items-center px-5 py-4 text-center">
        <div className="pop w-20 h-20 rounded-full bg-peach grid place-items-center"><Icon name="check" size={40} className="text-plum" /></div>
        <h2 className="font-display text-2xl mt-3">Check in by a set time</h2>
        <p className="text-sm text-mauve mt-1.5 leading-5">Choose a clock time like 5:30 PM. If you haven&apos;t confirmed you&apos;re safe by then, your Trusted Circle is alerted.</p>
        {selected.length === 0 && <Card className="mt-3 p-3 text-sm w-full">You need a trusted contact first. <button className="font-semibold underline" onClick={() => go('share')}>Add one</button></Card>}
      </div>
      {schedules.length > 0 && <div className="px-6 mt-4"><div className="text-xs font-semibold tracking-[.1em] text-mauve mb-2">SAVED CHECK-INS</div>
        <div className="flex flex-col gap-2">{schedules.map(sc => {
          const t = nextOccurrence(sc.h, sc.m, sc.days)
          return <Card key={sc.id} className="px-4 py-3 flex items-center gap-3"><div className="flex-1 min-w-0"><div className="text-2xl font-semibold leading-7">{fmtClock(new Date().setHours(sc.h, sc.m, 0, 0))}</div><div className="text-sm text-mauve truncate">{sc.label || 'Check-in'} · {daysText(sc.days)}</div></div>
            <button disabled={!!journey || selected.length === 0} onClick={() => startJourney(t, sc.label)} className="px-4 h-9 rounded-full bg-plum text-white text-sm font-semibold disabled:opacity-40">Start</button>
            <button aria-label="Delete saved check-in" onClick={() => ask({ title: 'Delete this check-in?', body: `${sc.label || 'This saved check-in'} will be removed from your list.`, label: 'Delete', run: () => setSchedules(list => list.filter(x => x.id !== sc.id)) })} className="w-12 h-12 grid place-items-center text-mauve"><Icon name="trash" size={18} /></button></Card>
        })}</div></div>}
      <div className="mt-auto px-6 pt-4 mb-4">{journey ? <Button onClick={() => go('journey')}>Resume journey</Button> : <Button disabled={selected.length === 0} onClick={() => go('duration')}>New check-in</Button>}</div>
    </Frame>
  )
}

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1))
const MINS = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'))
export function Duration() {
  const { startJourney, schedules, setSchedules } = useApp()
  const init = useMemo(() => { const d = new Date(Date.now() + 30 * 60000); d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5, 0, 0); return d }, [])
  const [hIdx, setH] = useState((init.getHours() % 12 || 12) - 1), [mIdx, setM] = useState(init.getMinutes()), [ap, setAp] = useState(init.getHours() >= 12 ? 1 : 0)
  const [label, setLabel] = useState(''), [days, setDays] = useState<number[]>([]), [saveIt, setSaveIt] = useState(true)
  const now = useNow(true, 5000)
  const h24 = ((hIdx + 1) % 12) + (ap ? 12 : 0)
  const deadline = nextOccurrence(h24, mIdx, days, now)
  const inOneMin = () => { const d = new Date(Date.now() + 70000); setH((d.getHours() % 12 || 12) - 1); setM(d.getMinutes()); setAp(d.getHours() >= 12 ? 1 : 0); setDays([]) }
  const setIn = (min: number) => { const d = new Date(Date.now() + min * 60000); setH((d.getHours() % 12 || 12) - 1); setM(d.getMinutes()); setAp(d.getHours() >= 12 ? 1 : 0); setDays([]) }
  const start = () => {
    const t = nextOccurrence(h24, mIdx, days)
    if (saveIt && !schedules.some(s => s.h === h24 && s.m === mIdx && s.label === label.trim() && s.days.join() === days.join())) setSchedules(s => [...s, { id: 'k' + Date.now(), label: label.trim(), h: h24, m: mIdx, days }])
    startJourney(t, label.trim())
  }
  return (
    <Frame>
      <Header title="Check in by" back="checkin" />
      <div className="px-6 mt-2"><div className="text-sm text-mauve mb-1.5">How long will you be?</div>
        <div className="flex gap-1.5" role="group" aria-label="Quick durations">{[[15, '15 min'], [30, '30 min'], [60, '1 hour'], [120, '2 hours']].map(([m, l]) => <button key={m} onClick={() => setIn(m as number)} className="t-small flex-1 h-10 rounded-full text-sm font-semibold border bg-white border-mauve/30 text-plum hover:bg-peach/70">{l}</button>)}</div></div>
      <div className="relative mx-6 mt-3 rounded-[22px] bg-white/40 border border-mauve/10 shadow-card py-2 flex justify-center items-center gap-1">
        <div className="absolute inset-x-3 top-1/2 -translate-y-1/2 h-11 rounded-xl bg-peach/60 pointer-events-none" aria-hidden="true" />
        <div className="relative flex items-center"><Wheel items={HOURS} index={hIdx} onChange={setH} label="Hour" width="w-20" /><span className="text-3xl font-semibold -mt-1">:</span><Wheel items={MINS} index={mIdx} onChange={setM} label="Minute" width="w-20" /><Wheel items={['AM', 'PM']} index={ap} onChange={setAp} label="AM or PM" width="w-20" /></div>
      </div>
      <p className="text-center text-sm mt-3 font-medium" aria-live="polite">{dayWord(deadline)} at {fmtClock(deadline)} <span className="text-mauve font-normal">· in {mmss(deadline - now)}</span></p>
      <div className="px-6 mt-3 flex flex-col gap-3">
        <input aria-label="Label" value={label} onChange={e => setLabel(e.target.value.slice(0, 30))} placeholder="Label (e.g. Reach home)" className="h-11 rounded-xl border border-mauve/30 bg-white px-3 text-sm" />
        <div><div className="text-sm text-mauve mb-1.5">{`Repeat · ${daysText(days)}`}</div>
          <div className="flex gap-1.5">{DAYS.map((d, i) => <button key={d} aria-label={d} aria-pressed={days.includes(i)} onClick={() => setDays(x => (x.includes(i) ? x.filter(v => v !== i) : [...x, i].sort()))} className={'t-small flex-1 h-10 rounded-full text-sm font-semibold border ' + (days.includes(i) ? 'bg-plum text-white border-plum' : 'bg-white border-mauve/30')}>{d[0]}</button>)}</div></div>
        <div className="flex items-center text-sm"><span className="flex-1">Save this check-in</span><Switch on={saveIt} onChange={setSaveIt} label="Save this check-in" /></div>
        <button onClick={inOneMin} className="text-sm text-mauve underline self-start">Test: set to 1 minute from now</button>
      </div>
      <div className="mt-auto px-6 pt-3 mb-4"><Button onClick={start}>Start Check-In</Button></div>
    </Frame>
  )
}

export function JourneyScreen() {
  const { journey, go, endJourney, fireAlert, selected, settings, closeJourney } = useApp()
  const now = useNow(!!journey, 250)
  if (!journey) { return <Frame><Header title="Journey" /><div className="p-8 text-center text-sm text-mauve">No journey in progress.<div className="mt-4"><Button onClick={() => go('checkin')}>Start one</Button></div></div></Frame> }
  const left = journey.deadline - now, over = left <= 0
  const total = journey.deadline - journey.startedAt
  const graceLeft = settings.grace * 60000 + left
  return (
    <Frame>
      <Header title="Journey in progress" />
      <p className="text-center text-sm text-mauve mt-1 px-8">{journey.label ? journey.label + ' · ' : ''}Check in by <b className="text-plum">{fmtClock(journey.deadline)}</b></p>
      <div className="flex justify-center mt-7"><Ring progress={over ? 1 : 1 - left / total} size={190} stroke={12} color={over ? '#B5483F' : '#502D55'}><div><div className="text-4xl font-bold tabular-nums">{fmt(over ? -left : left)}</div><div className="text-sm text-mauve">{over ? 'overdue' : 'remaining'}</div></div></Ring></div>
      <p className="text-center text-sm text-mauve mt-3 px-8">{over ? `Are you safe? Your circle is alerted in ${fmt(graceLeft)} unless you confirm.` : `Sharing with ${selected.map(c => c.name).join(', ')}`}</p>
      <div className="mt-auto px-6 mb-4 flex flex-col gap-3">
        <Button variant="secondary" arrow={false} onClick={() => go('extend')}>Extend Timer</Button>
        <button onClick={() => { closeJourney('cancelled'); go('checkin') }} className="text-sm text-mauve underline">Cancel this check-in</button>
        {over && <Button variant="danger" arrow={false} onClick={() => { closeJourney('cancelled'); fireAlert() }}>Alert my circle now</Button>}
        <Button onClick={endJourney}>I Have Arrived Safely</Button>
      </div>
    </Frame>
  )
}

export function ExtendTimer() {
  const { pendingExtend, setPendingExtend, extendJourney } = useApp()
  return (
    <Frame>
      <Header title="Extend timer" back="journey" />
      <div role="radiogroup" className="px-6 mt-5 flex flex-col gap-3">
        {[15, 30, 60].map(m => <Radio key={m} label={`Additional ${m} minutes`} selected={pendingExtend === m} onSelect={() => setPendingExtend(m)} />)}
      </div>
      <div className="mt-auto px-6 mb-4"><Button onClick={() => extendJourney(pendingExtend)}>Confirm Extension</Button></div>
    </Frame>
  )
}

export function Arrived() {
  const { go, setToast } = useApp()
  return (
    <Frame>
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
        <div className="pop w-24 h-24 rounded-full bg-[#4B7048] text-white grid place-items-center shadow-card"><Icon name="check" size={52} /></div>
        <h1 className="font-display text-3xl mt-6">Arrived safely</h1>
        <p className="text-sm text-mauve mt-2">Glad you made it. Your Trusted Circle has been told you&apos;re safe.</p>
      </div>
      <div className="px-6 mb-4 flex flex-col gap-3"><Button variant="secondary" arrow={false} onClick={() => setToast('Arrival confirmed')}>Confirm Arrival</Button><Button onClick={() => go('home')}>Back to Home</Button></div>
    </Frame>
  )
}

export function MissedArrival() {
  const { go, missed, sentTo, settings } = useApp()
  return (
    <Frame>
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
        <div className="pop w-24 h-24 rounded-full bg-[#B5483F] text-white grid place-items-center shadow-card"><Icon name="bell" size={48} /></div>
        <h1 className="font-display text-3xl mt-6">Missed arrival alert</h1>
        <p className="text-sm text-mauve mt-2">{missed ? <>You did not check in by <b className="text-plum">{fmtClock(missed.deadline)}</b>{missed.label ? ` (${missed.label})` : ''} and the {settings.grace}-minute grace period ended.</> : 'You did not check in on time.'}</p>
        <Card className="mt-6 p-4 text-sm w-full text-left"><span className="text-mauve">Your Trusted Circle was alerted</span><div className="font-semibold mt-0.5">{sentTo.join(', ') || 'No contacts were selected.'}</div></Card>
        <Card className="mt-3 p-4 text-sm w-full text-left">If you are safe, tell them now. If you are in danger, call <b>15</b> (Police) or <b>1122</b> (Rescue).</Card>
        <p className="text-xs text-mauve mt-3">Prototype: alerts are simulated and no real messages are sent.</p>
      </div>
      <div className="px-6 mb-4 flex flex-col gap-3"><Button variant="secondary" arrow={false} onClick={() => go('checkin')}>Start a new check-in</Button><Button onClick={() => go('home')}>I&apos;m Safe, Back to Home</Button></div>
    </Frame>
  )
}

export function SharingSaved() {
  const { go, selected } = useApp()
  return (
    <Frame>
      <div className="flex-1 overflow-y-auto flex flex-col items-center px-6 pt-8 pb-3 text-center">
        <div className="pop w-20 h-20 rounded-full bg-[#4B7048] text-white grid place-items-center shadow-card shrink-0"><Icon name="check" size={44} /></div>
        <h1 className="font-display text-3xl mt-4">Sharing saved</h1>
        <p className="text-sm text-mauve mt-1">Send each person your private link. Only they can follow your live location.</p>
        <div className="mt-3 w-full flex flex-col gap-2">{selected.map(c => <Card key={c.id} className="px-4 py-3 text-left"><div className="flex items-center gap-3"><span className="w-9 h-9 rounded-full bg-plum text-white grid place-items-center font-semibold">{c.name[0]?.toUpperCase()}</span><span className="font-semibold truncate">{c.name}</span></div><LiveSend phone={c.phone} /></Card>)}</div>
        <div className="mt-3 w-full"><LiveStatus /></div>
        <p className="text-xs text-mauve mt-3">You can stop sharing any time from Sharing details.</p>
      </div>
      <div className="px-6 mb-4 flex flex-col gap-3"><Button variant="secondary" arrow={false} onClick={() => go('sharing')}>Review sharing</Button><Button onClick={() => go('home')}>Back to Home</Button></div>
    </Frame>
  )
}

/* ---------- Overlays ---------- */
export function Overlays() {
  const { overlay, setOverlay, setFake, settings, fake, draft, setDraft, saveRating, spots, setSelSpot, go } = useApp()
  const [caller, setCaller] = useState('Mum'), [delay, setDelay] = useState(10)
  const [stars, setStars] = useState(0)
  const [savedId, setSavedId] = useState<string | null>(null)
  const now = useNow(!!fake || overlay === 'connected', 500)
  const [connectedAt, setConnectedAt] = useState(0)
  useEffect(() => { if (fake && overlay === null && now >= fake.at) setOverlay('ringing') }, [fake, now, overlay, setOverlay])
  useEffect(() => { if (overlay === 'ringing') { try { navigator.vibrate?.([300, 200, 300, 200, 300]) } catch { /* ignore */ } } }, [overlay])
  const close = () => setOverlay(null)
  const saved = spots.find(s => s.id === savedId)

  if (overlay === 'more') return (
    <Sheet title="More" onClose={close}>
      <div className="flex flex-col gap-2">
        {([['Settings', () => go('settings'), 'shield'], ['Fake Call', () => { setFake({ caller: settings.fakeName.trim() || 'Mum', at: Date.now() }); close() }, 'phone'], ['About and emergency numbers', () => setOverlay('about'), 'bell']] as const).map(([l, f, ic]) => (
          <Card key={l} onClick={f} className="h-14 px-4 flex items-center gap-3"><Icon name={ic} className="text-mauve" /><span className="flex-1 text-sm font-semibold">{l}</span><span className="text-mauve">›</span></Card>
        ))}
      </div>
    </Sheet>
  )
  if (overlay === 'about') return (
    <Sheet title="About SafeHer" onClose={close}>
      <p className="text-sm leading-6">SafeHer is a design prototype. Alerts, SMS codes, location sharing and calls are simulated and do not contact anyone.</p>
      <Card className="mt-3 p-3 text-sm"><b>In an emergency (Pakistan)</b><br />Police: 15 · Rescue: 1122</Card>
    </Sheet>
  )
  if (overlay === 'fakecall') return (
    <Sheet title="Fake Call" onClose={close}>
      <label className="text-sm text-mauve">Caller name</label>
      <input value={caller} onChange={e => setCaller(e.target.value)} className="w-full h-11 rounded-lg border border-mauve/30 px-3 bg-white mb-3 mt-1" />
      <div className="text-sm text-mauve mb-1">Ring after</div>
      <div role="radiogroup" className="flex gap-2 mb-4">{[0, 10, 30].map(d => <button key={d} role="radio" aria-checked={delay === d} onClick={() => setDelay(d)} className={'flex-1 h-10 rounded-full border text-sm ' + (delay === d ? 'bg-plum text-white border-plum' : 'bg-white border-mauve/30')}>{d === 0 ? 'Now' : d + 's'}</button>)}</div>
      <Button onClick={() => { setFake({ caller: caller.trim() || 'Mum', at: Date.now() + delay * 1000 }); setOverlay(null) }}>Start</Button>
    </Sheet>
  )
  if (overlay === 'ringing' || overlay === 'connected') {
    const c = fake?.caller ?? 'Mum'
    return (
      <div className="absolute inset-0 z-40 bg-plum text-white flex flex-col items-center pt-24 pb-12" role="dialog" aria-label="Phone call">
        <div className="text-sm opacity-70">{overlay === 'ringing' ? 'Incoming call' : fmt(now - connectedAt)}</div>
        <div className="font-display text-4xl mt-2">{c}</div>
        <div className={'mt-12 w-28 h-28 rounded-full bg-white/15 grid place-items-center text-5xl ' + (overlay === 'ringing' ? 'ringing' : '')}>{c[0]?.toUpperCase()}</div>
        <div className="mt-auto flex gap-16">
          <button aria-label="Decline" onClick={() => { setFake(null); close() }} className="w-16 h-16 rounded-full bg-[#B5483F] grid place-items-center"><Icon name="close" /></button>
          {overlay === 'ringing' && <button aria-label="Accept" onClick={() => { setConnectedAt(Date.now()); setOverlay('connected') }} className="w-16 h-16 rounded-full bg-[#6E8F6A] grid place-items-center"><Icon name="phone" /></button>}
        </div>
      </div>
    )
  }
  if (overlay === 'rate' && draft) return (
    <Sheet title="Rate This Place" onClose={() => { setStars(0); close() }}>
      {draft.id ? <p className="text-sm font-semibold mb-3">{draft.name}</p> : <input aria-label="Place name" value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value.slice(0, 40) })} placeholder="Name this place (e.g. Bus stop)" className="w-full h-11 rounded-lg border border-mauve/30 px-3 bg-white mb-3" />}
      <p className="text-sm text-mauve mb-2">How safe did you feel here?</p>
      <div className="flex justify-center gap-2 mb-4" role="radiogroup" aria-label="Stars">
        {[1, 2, 3, 4, 5].map(n => <button key={n} role="radio" aria-checked={stars === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setStars(n)}><Icon name="star" size={38} fill={n <= stars ? '#935073' : 'none'} className="text-mauve" /></button>)}
      </div>
      <Button disabled={stars === 0} onClick={async () => { const id = await saveRating(stars); if (!id) return; setSavedId(id); setSelSpot(id); setOverlay('rated') }}>Save rating</Button>
    </Sheet>
  )
  if (overlay === 'rated') return (
    <Sheet title="Rating saved" onClose={() => { setStars(0); setDraft(null); close() }}>
      <p className="text-sm">Thanks. {saved ? <>Average for {saved.name}: <b>{avgOf(saved.ratings).toFixed(1)}</b>.</> : 'Saved.'}</p>
      <div className="mt-4"><Button arrow={false} onClick={() => { setStars(0); setDraft(null); close(); go('map') }}>Done</Button></div>
    </Sheet>
  )
  return null
}
