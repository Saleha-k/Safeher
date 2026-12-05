import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

/** The page a contact sees when they open the private link (?live=TOKEN). No login: the link is the key. */
interface Pt { lat: number; lng: number; acc: number | null; at: number }
interface Data { name: string; active: boolean; startedAt: number; expiresAt: number; last: Pt | null; trail: Pt[] }
const BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? '') + '/api'
const dot = L.divIcon({ className: '', iconSize: [26, 26], iconAnchor: [13, 13], html: '<div style="width:26px;height:26px;border-radius:50%;background:#502D55;border:4px solid #fff;box-shadow:0 0 0 8px rgba(147,80,115,.3),0 4px 10px rgba(80,45,85,.4)"></div>' })

function ago(ms: number) { const s = Math.max(0, Math.round(ms / 1000)); return s < 5 ? 'just now' : s < 60 ? `${s} s ago` : s < 3600 ? `${Math.round(s / 60)} min ago` : `${Math.round(s / 3600)} h ago` }

export function LiveView({ token }: { token: string }) {
  const [data, setData] = useState<Data | null>(null)
  const [err, setErr] = useState<'none' | 'invalid' | 'network'>('none')
  const [now, setNow] = useState(Date.now())
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null), marker = useRef<L.Marker | null>(null), acc = useRef<L.Circle | null>(null), trail = useRef<L.Polyline | null>(null), first = useRef(true)

  // fetch now and then every 7 seconds until the share ends
  useEffect(() => {
    let stop = false, timer: number | undefined
    const load = async () => {
      try {
        const r = await fetch(`${BASE}/live/${token}`, { cache: 'no-store' })
        if (r.status === 404) { if (!stop) setErr('invalid'); return }
        if (!r.ok) throw new Error('bad')
        const d = (await r.json()) as Data
        if (stop) return
        setData(d); setErr('none')
        if (!d.active) return
      } catch { if (!stop) setErr('network') }
      if (!stop) timer = window.setTimeout(load, 7000)
    }
    void load()
    const t = window.setInterval(() => setNow(Date.now()), 1000)
    return () => { stop = true; window.clearTimeout(timer); window.clearInterval(t) }
  }, [token])

  // the map
  useEffect(() => {
    if (!el.current) return
    const m = L.map(el.current, { zoomControl: true }).setView([30.3753, 69.3451], 5)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(m)
    map.current = m
    const ro = new ResizeObserver(() => m.invalidateSize()); ro.observe(el.current)
    return () => { ro.disconnect(); m.remove(); map.current = null; marker.current = null; acc.current = null; trail.current = null }
  }, [])
  useEffect(() => {
    const m = map.current, p = data?.last; if (!m || !p || !data?.active) return
    const ll = L.latLng(p.lat, p.lng)
    if (!marker.current) marker.current = L.marker(ll, { icon: dot, keyboard: false }).addTo(m); else marker.current.setLatLng(ll)
    if (p.acc) { if (!acc.current) acc.current = L.circle(ll, { radius: p.acc, color: '#935073', weight: 1, fillOpacity: 0.08 }).addTo(m); else acc.current.setLatLng(ll).setRadius(p.acc) }
    const pts = data.trail.map(t => L.latLng(t.lat, t.lng))
    if (!trail.current) trail.current = L.polyline(pts, { color: '#935073', weight: 4, opacity: 0.6 }).addTo(m); else trail.current.setLatLngs(pts)
    if (first.current) { m.setView(ll, 16); first.current = false } else if (!m.getBounds().pad(-0.2).contains(ll)) m.panTo(ll)
  }, [data])
  useEffect(() => { document.title = data ? `${data.name}’s live location · SafeHer` : 'Live location · SafeHer' }, [data])

  const last = data?.last ?? null, age = last ? now - last.at : 0
  let tone = 'bg-peach/70 text-plum', msg = 'Loading…'
  if (err === 'invalid') { tone = 'bg-white text-[#B5483F]'; msg = 'This link is not valid, or it has been removed.' }
  else if (data && !data.active) { tone = 'bg-white text-mauve'; msg = 'Sharing has ended. This link no longer shows a location.' }
  else if (data && !last) msg = 'Waiting for the first location…'
  else if (data && last) { tone = age < 120000 ? 'bg-[#E4EEDF] text-[#2F4D2C]' : 'bg-[#FBE9CF] text-[#7A5416]'; msg = (age < 120000 ? 'Live · updated ' : 'Last seen ') + ago(age) + (age < 120000 ? '' : '. They may be out of signal.') }
  if (err === 'network' && data?.active) msg += ' (Can’t reach the server, trying again…)'
  else if (err === 'network' && !data) msg = 'Can’t reach the server. Trying again…'
  const gone = err === 'invalid' || (!!data && !data.active)

  return (
    <div className="h-dvh flex flex-col bg-cream text-plum">
      <header className="px-5 pt-4 pb-3 flex items-center gap-3">
        <span className="w-10 h-10 rounded-full bg-plum text-white grid place-items-center font-display text-lg" aria-hidden="true">S</span>
        <div className="min-w-0"><h1 className="font-display text-xl leading-tight truncate">{data ? `${data.name} is sharing a live location` : 'Live location'}</h1><p className="text-xs text-mauve">Shared privately with you through SafeHer</p></div>
      </header>
      <div className={`mx-5 mb-3 rounded-2xl px-4 py-3 text-sm font-semibold ${tone}`} role="status" aria-live="polite">{msg}</div>
      <div className="relative flex-1 mx-5 mb-3 rounded-3xl overflow-hidden border border-mauve/15 shadow-card min-h-[240px]">
        <div ref={el} className="absolute inset-0" aria-label="Map of the live location" />
        {gone && <div className="absolute inset-0 bg-cream/85 grid place-items-center text-center px-8 text-mauve">{err === 'invalid' ? 'No location to show.' : 'The person stopped sharing, or the link ran out.'}</div>}
      </div>
      {!gone && last && <div className="mx-5 mb-4 flex gap-3">
        <a className="flex-1 h-12 rounded-full bg-plum text-white font-semibold grid place-items-center" href={`https://www.google.com/maps?q=${last.lat},${last.lng}`} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>
        <button className="h-12 px-5 rounded-full bg-white border border-mauve/30 font-semibold" onClick={() => { map.current?.setView([last.lat, last.lng], 16) }}>Recenter</button>
      </div>}
      <p className="text-xs text-mauve text-center px-6 pb-4">Only the first name and the position are shown. The link stops working when sharing ends or after 8 hours.{last?.acc ? ` Accuracy about ${Math.round(last.acc)} m.` : ''}</p>
    </div>
  )
}
