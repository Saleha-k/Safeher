import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { avgOf, LatLng, Spot } from './store'

const pin = (color: string, ring: boolean, label = '') =>
  L.divIcon({ className: '', iconSize: [34, 42], iconAnchor: [17, 42], html: `<svg width="34" height="42" viewBox="0 0 32 40" style="filter:drop-shadow(0 3px 3px rgba(80,45,85,.35))"><path d="M16 38C6 26 3 21 3 15a13 13 0 0126 0c0 6-3 11-13 23z" fill="${color}" stroke="${ring ? '#502D55' : '#fff'}" stroke-width="${ring ? 3 : 2}"/><circle cx="16" cy="15" r="8" fill="#fff"/><text x="16" y="19" text-anchor="middle" font-size="11" font-weight="700" font-family="Poppins,sans-serif" fill="#502D55">${label}</text></svg>` })
const dot = (color: string) => L.divIcon({ className: '', iconSize: [20, 20], iconAnchor: [10, 10], html: `<div style="width:20px;height:20px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 0 0 6px ${color}33"></div>` })
const homeIcon = L.divIcon({ className: '', iconSize: [30, 30], iconAnchor: [15, 15], html: '<div style="width:30px;height:30px;border-radius:50%;background:#502D55;border:3px solid #fff;display:grid;place-items:center;color:#fff;font-size:14px">⌂</div>' })
const colorFor = (s: Spot) => { const a = avgOf(s.ratings); return a >= 4 ? '#6E8F6A' : a >= 3 ? '#C9923B' : '#B5483F' }

interface Props { center: LatLng; zoom?: number; user: (LatLng & { acc?: number }) | null; home: LatLng | null; spots: Spot[]; selectedId?: string | null; pin?: LatLng | null; onPick?: (p: LatLng) => void; onSelect?: (id: string) => void; focus?: { lat: number; lng: number; z: number; n: number } | null; className?: string }

// Fallback when street tiles can't load: a drawn grid of streets so pins still have context and the map pans/zooms normally.
function sketch(m: L.Map) {
  const G = L.GridLayer.extend({
    createTile(c: L.Coords) {
      const t = document.createElement('canvas'); t.width = t.height = 256; const x = t.getContext('2d')!
      x.fillStyle = '#F8F4E9'; x.fillRect(0, 0, 256, 256)
      let h = (c.x * 73856093) ^ (c.y * 19349663) ^ (c.z * 83492791); const r = () => { h = (h * 1664525 + 1013904223) | 0; return ((h >>> 8) & 0xffff) / 0xffff }
      x.strokeStyle = '#F6DBC0'; x.lineWidth = 7; x.lineCap = 'round'
      for (let i = 0; i < 3; i++) { const a = 30 + r() * 196; x.beginPath(); x.moveTo(0, a); x.lineTo(256, a + (r() - .5) * 40); x.stroke(); const b = 30 + r() * 196; x.beginPath(); x.moveTo(b, 0); x.lineTo(b + (r() - .5) * 40, 256); x.stroke() }
      x.strokeStyle = '#EDE3CF'; x.lineWidth = 1.5; x.strokeRect(0, 0, 256, 256)
      return t
    },
  })
  new (G as unknown as new (o: L.GridLayerOptions) => L.GridLayer)({ tileSize: 256 }).addTo(m)
}

export function MapView({ center, zoom = 13, user, home, spots, selectedId, pin: pending, onPick, onSelect, focus, className = '' }: Props) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null), layer = useRef<L.LayerGroup | null>(null)
  const pick = useRef(onPick), sel = useRef(onSelect)
  pick.current = onPick; sel.current = onSelect
  const [tiles, setTiles] = useState<'loading' | 'ok' | 'blocked'>('loading')

  useEffect(() => {
    if (!el.current) return
    const m = L.map(el.current, { zoomControl: true }).setView([center.lat, center.lng], zoom)
    let errs = 0, loaded = false
    // Street tiles: Esri World Street Map first (English labels), then OpenStreetMap, then a drawn sketch map.
    const SOURCES = [
      { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', max: 18, attr: 'Tiles &copy; Esri, HERE, Garmin, OpenStreetMap contributors' },
      { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', max: 19, attr: '&copy; OpenStreetMap contributors' },
    ]
    const use = (i: number) => {
      if (i >= SOURCES.length) { setTiles('blocked'); sketch(m); return }
      const src = SOURCES[i]; errs = 0; loaded = false
      const tl = L.tileLayer(src.url, { maxZoom: src.max, attribution: src.attr }).addTo(m)
      tl.on('tileload', () => { loaded = true; setTiles('ok') })
      tl.on('tileerror', () => { errs++; if (errs >= 3 && !loaded) { tl.off(); m.removeLayer(tl); use(i + 1) } })
    }
    use(0)
    m.on('click', (e: L.LeafletMouseEvent) => pick.current?.({ lat: e.latlng.lat, lng: e.latlng.lng }))
    layer.current = L.layerGroup().addTo(m); map.current = m
    const ro = new ResizeObserver(() => m.invalidateSize()); ro.observe(el.current)
    return () => { ro.disconnect(); m.remove(); map.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => { map.current?.setView([center.lat, center.lng], map.current.getZoom()) }, [center.lat, center.lng])

  useEffect(() => { if (focus) map.current?.flyTo([focus.lat, focus.lng], focus.z, { duration: 0.8 }) }, [focus])

  useEffect(() => {
    const g = layer.current; if (!g) return
    g.clearLayers()
    spots.forEach(s => L.marker([s.lat, s.lng], { icon: pin(colorFor(s), s.id === selectedId, avgOf(s.ratings).toFixed(1)), title: s.name, keyboard: true }).on('click', (e: L.LeafletMouseEvent) => { L.DomEvent.stopPropagation(e); sel.current?.(s.id) }).addTo(g))
    if (pending) L.marker([pending.lat, pending.lng], { icon: pin('#935073', true, '+') }).addTo(g)
    if (home) L.marker([home.lat, home.lng], { icon: homeIcon, title: 'Home' }).addTo(g)
    if (user) { if (user.acc && user.acc < 10000) L.circle([user.lat, user.lng], { radius: user.acc, color: '#935073', weight: 1, fillColor: '#935073', fillOpacity: 0.1, interactive: false }).addTo(g); L.marker([user.lat, user.lng], { icon: dot('#935073'), title: 'You' }).addTo(g) }
  }, [spots, selectedId, pending, home, user])

  return (
    <div className={'relative isolate z-0 overflow-hidden bg-cream ' + className}>
      <div ref={el} className="absolute inset-0" role="application" aria-label="Map" />
      {tiles === 'blocked' && <div className="absolute left-2 right-2 bottom-7 z-[500] bg-white/95 rounded-lg border border-mauve/20 px-2.5 py-1.5 text-[11px] leading-4 text-plum pointer-events-none">Street map unavailable here, so this is a simple sketch. Pins, search and ratings still work. The real street map shows when you run the app on your computer.</div>}
    </div>
  )
}
