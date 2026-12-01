import { ReactNode, useEffect, useRef, useState } from 'react'
import { useApp, Screen, RELATIONS } from './store'
import { useLang, setLang } from './i18n'
import { COUNTRIES, byDial, flag, phoneProblem, phoneRule, resolvePhone } from './countries'

const P: Record<string, ReactNode> = {
  home: <path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10" />,
  map: <path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" />,
  check: <><circle cx="12" cy="12" r="9" /><path d="M8 12l3 3 5-6" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M3 20v-1.5A3.5 3.5 0 016.5 15h5a3.5 3.5 0 013.5 3.5V20M16 4.7a3.5 3.5 0 010 6.6M21 20v-1.5a3.5 3.5 0 00-2.5-3.3" /></>,
  more: <><circle cx="5" cy="12" r="1.2" fill="currentColor" /><circle cx="12" cy="12" r="1.2" fill="currentColor" /><circle cx="19" cy="12" r="1.2" fill="currentColor" /></>,
  profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></>,
  back: <path d="M15 5l-7 7 7 7" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>,
  bell: <path d="M6 16v-5a6 6 0 1112 0v5l1.5 2h-15zM10 21a2 2 0 004 0" />,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" />,
  shield: <><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M9 12l2 2 4-4" /></>,
  share: <path d="M4 12v7h16v-7M12 15V3M8 7l4-4 4 4" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  locate: <><circle cx="12" cy="12" r="3" /><circle cx="12" cy="12" r="8" /><path d="M12 1v3M12 20v3M1 12h3M20 12h3" /></>,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />,
  plus: <path d="M12 5v14M5 12h14" />,
}
export type IconName = keyof typeof P
export function Icon({ name, size = 24, className = '', fill = 'none' }: { name: IconName; size?: number; className?: string; fill?: string }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">{P[name]}</svg>
}

export function Button({ children, onClick, variant = 'primary', disabled, arrow = true, className = '' }:
  { children: ReactNode; onClick?: () => void; variant?: 'primary' | 'secondary' | 'danger'; disabled?: boolean; arrow?: boolean; className?: string }) {
  const base = 'w-full h-[52px] rounded-pill px-5 flex items-center gap-2 text-sm font-semibold transition disabled:cursor-not-allowed '
  const v = variant === 'primary' ? 'bg-gradient-to-b from-[#6a3d70] to-plum text-white shadow-btn hover:from-mauve hover:to-mauve lift' : variant === 'danger' ? 'bg-white text-plum border border-mauve/40 tap-mauve lift' : 'bg-white text-plum border border-mauve/20 shadow-card tap-mauve lift'
  return <button onClick={onClick} disabled={disabled} className={base + v + ' ' + className}><span className="flex-1 text-center">{children}</span>{arrow && <span className="text-xl">→</span>}</button>
}

export function Header({ title, back, right }: { title?: string; back?: Screen; right?: ReactNode }) {
  const { go } = useApp()
  return (
    <div className="flex items-center h-11 px-3 mt-9 shrink-0">
      {back ? <button aria-label="Back" onClick={() => go(back)} className="w-12 h-12 grid place-items-center text-plum"><Icon name="back" /></button> : <span className="w-12" />}
      <h1 className="flex-1 text-center font-display text-[22px] text-plum">{title}</h1>
      <div className="w-12 grid place-items-center">{right}</div>
    </div>
  )
}

const TABS: { key: string; label: string; icon: IconName; screen?: Screen }[] = [
  { key: 'home', label: 'Home', icon: 'home', screen: 'home' },
  { key: 'map', label: 'Safety Map', icon: 'map', screen: 'map' },
  { key: 'checkin', label: 'Check-In', icon: 'check', screen: 'checkin' },
  { key: 'share', label: 'Trusted Circle', icon: 'users', screen: 'share' },
  { key: 'more', label: 'More', icon: 'more' },
]
const TAB_OF: Partial<Record<Screen, string>> = { home: 'home', map: 'map', checkin: 'checkin', duration: 'checkin', journey: 'checkin', extend: 'checkin', arrived: 'checkin', share: 'share', sharing: 'share' }

export function BottomNav() {
  const { screen, go, setOverlay } = useApp()
  const active = TAB_OF[screen]
  return (
    <nav className="shrink-0 px-4 pb-3 pt-6" aria-label="Main">
      <div className="relative h-[66px] rounded-[28px] bg-white shadow-[0_8px_26px_rgba(80,45,85,.18)] border border-mauve/10 flex">
        {TABS.map(t => {
          const on = active === t.key
          const act = () => (t.screen ? go(t.screen) : setOverlay('more'))
          return (
            <button key={t.key} onClick={act} aria-current={on ? 'page' : undefined} className="group flex-1 h-full relative flex flex-col items-center justify-end pb-2">
              <span className={'absolute left-1/2 grid place-items-center rounded-full -translate-x-1/2 transition-all duration-500 ease-[cubic-bezier(.34,1.4,.5,1)] ' + (on ? 'top-[-22px] w-[50px] h-[50px] bg-plum text-white shadow-btn border-4 border-cream' : 'top-[9px] w-8 h-8 text-plum/60 group-hover:text-mauve group-active:text-mauve')}><Icon name={t.icon} size={on ? 23 : 21} /></span>
              <span className={'font-ui text-[11px] leading-3 transition-colors duration-300 ' + (on ? 'font-semibold text-plum' : 'font-medium text-plum/60 group-hover:text-mauve')}>{t.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

export function Card({ children, className = '', onClick, style, soft }: { children: ReactNode; className?: string; onClick?: () => void; style?: React.CSSProperties; soft?: boolean }) {
  const cls = (soft ? 'bg-cream/90' : 'bg-white') + ' border border-mauve/10 shadow-card rounded-card ' + className
  return onClick ? <button onClick={onClick} style={style} className={cls + ' text-left w-full tap-mauve lift'}>{children}</button> : <div style={style} className={cls}>{children}</div>
}

export function Ring({ progress, size = 150, stroke = 10, children, color = '#502D55' }: { progress: number; size?: number; stroke?: number; children?: ReactNode; color?: string }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#F6DBC0" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, Math.max(0, progress)))} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  )
}

export function HoldSos({ onActivate, holdMs = 2000 }: { onActivate: () => void; holdMs?: number }) {
  const [p, setP] = useState(0)
  const [tilt, setTilt] = useState({ x: 0, y: 0 })
  const raf = useRef(0), start = useRef(0), done = useRef(false)
  const stop = () => { cancelAnimationFrame(raf.current); start.current = 0; setP(0) }
  const tick = () => {
    const pr = (performance.now() - start.current) / holdMs
    if (pr >= 1 && !done.current) { done.current = true; setP(1); onActivate(); return }
    setP(pr); raf.current = requestAnimationFrame(tick)
  }
  const begin = () => { if (start.current) return; done.current = false; start.current = performance.now(); raf.current = requestAnimationFrame(tick) }
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  const move = (e: React.PointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    setTilt({ x: -((e.clientY - r.top) / r.height - 0.5) * 18, y: ((e.clientX - r.left) / r.width - 0.5) * 18 })
  }
  const leave = () => { stop(); setTilt({ x: 0, y: 0 }) }
  return (
    <div className="relative w-[176px] h-[176px] no-select">
      <span className="ripple absolute inset-[10px] rounded-full border-2 border-mauve/50" aria-hidden="true" />
      <span className="ripple absolute inset-[10px] rounded-full border-2 border-mauve/40" style={{ animationDelay: '1.2s' }} aria-hidden="true" />
      <span className="absolute inset-0 rounded-full bg-peach/70" />
      <svg className="absolute inset-0 -rotate-90" width="176" height="176" aria-hidden="true">
        <circle cx="88" cy="88" r="85" fill="none" stroke="#935073" strokeWidth="5" strokeLinecap="round" strokeDasharray={2 * Math.PI * 85} strokeDashoffset={2 * Math.PI * 85 * (1 - p)} />
      </svg>
      <button aria-label="SOS. Press and hold to send an alert"
        onPointerDown={begin} onPointerUp={stop} onPointerMove={move} onPointerLeave={leave} onPointerCancel={leave}
        onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); begin() } }} onKeyUp={e => { if (e.key === ' ' || e.key === 'Enter') stop() }}
        onContextMenu={e => e.preventDefault()}
        style={{
          transform: `perspective(520px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale(${1 - p * 0.07})`,
          transition: 'transform .14s ease-out', background: 'radial-gradient(circle at 34% 26%, #7c4f85 0%, #502D55 52%, #3a1f40 100%)',
          boxShadow: `0 ${18 - p * 10}px ${30 - p * 14}px rgba(80,45,85,.42), inset 0 -10px 16px rgba(0,0,0,.25), inset 0 8px 12px rgba(255,255,255,.28)`,
        }}
        className="absolute left-[14px] top-[14px] w-[148px] h-[148px] rounded-full text-white flex flex-col items-center justify-center">
        <span className="text-[38px] font-bold leading-[42px] drop-shadow">SOS</span>
        <span className="font-ui text-xs font-medium mt-1 opacity-90">{`Hold for ${holdMs / 1000} second${holdMs === 1000 ? '' : 's'}`}</span>
      </button>
    </div>
  )
}

export function Sheet({ children, onClose, title }: { children: ReactNode; onClose: () => void; title: string }) {
  return (
    <div className="absolute inset-0 z-30 flex items-end bg-plum/40" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className="sheet w-full bg-cream rounded-t-[28px] p-5 pb-6 max-h-[88%] overflow-auto" onClick={e => e.stopPropagation()}>
        <div className="w-10 h-1 bg-mauve/30 rounded mx-auto mb-3" />
        <div className="flex items-center mb-3">
          <h2 className="flex-1 font-display text-2xl text-plum">{title}</h2>
          <button aria-label="Close" onClick={onClose} className="w-9 h-9 grid place-items-center text-plum"><Icon name="close" size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={'w-12 h-7 rounded-full p-0.5 transition ' + (on ? 'bg-plum' : 'bg-mauve/30')}><span className={'block w-6 h-6 rounded-full bg-white transition-transform ' + (on ? 'translate-x-5' : '')} /></button>
}

export function Radio({ label, sub, selected, onSelect }: { label: string; sub?: string; selected: boolean; onSelect: () => void }) {
  return (
    <button role="radio" aria-checked={selected} onClick={onSelect} className={'w-full h-16 rounded-card px-4 flex items-center gap-3 text-left border transition ' + (selected ? 'bg-peach/70 border-mauve' : 'bg-white border-mauve/10 shadow-card')}>
      <span className={'w-5 h-5 rounded-full border-2 grid place-items-center ' + (selected ? 'border-plum' : 'border-mauve/40')}>{selected && <span className="w-2.5 h-2.5 rounded-full bg-plum" />}</span>
      <span className="flex-1"><span className="block text-base font-semibold">{label}</span>{sub && <span className="block text-sm text-mauve">{sub}</span>}</span>
    </button>
  )
}

export function fmt(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60)
  const mm = String(m).padStart(2, '0'), ss = String(s % 60).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

const H = 44
export function Wheel({ items, index, onChange, label, width = 'w-20' }: { items: string[]; index: number; onChange: (i: number) => void; label: string; width?: string }) {
  const ref = useRef<HTMLDivElement>(null), t = useRef(0)
  useEffect(() => { const el = ref.current; if (el && Math.abs(el.scrollTop - index * H) > 2) el.scrollTo({ top: index * H }) }, [index])
  const onScroll = () => {
    window.clearTimeout(t.current)
    t.current = window.setTimeout(() => { const el = ref.current; if (!el) return; const i = Math.min(items.length - 1, Math.max(0, Math.round(el.scrollTop / H))); if (i !== index) onChange(i) }, 90)
  }
  return (
    <div className={'relative ' + width} role="listbox" aria-label={label}>
      <div ref={ref} onScroll={onScroll} className="no-scrollbar h-[132px] overflow-y-scroll snap-y snap-mandatory">
        <div style={{ height: H }} />
        {items.map((it, i) => (
          <div key={it} role="option" aria-selected={i === index} onClick={() => { onChange(i); ref.current?.scrollTo({ top: i * H, behavior: 'smooth' }) }}
            className={'h-11 snap-center grid place-items-center cursor-pointer select-none transition-colors ' + (i === index ? 'text-3xl font-semibold text-plum' : 'text-xl text-mauve/50')}>{it}</div>
        ))}
        <div style={{ height: H }} />
      </div>
    </div>
  )
}

export function cleanNumber(n: string) { return n.replace(/\D/g, '').replace(/^0+/, '') }
export function validPhone(code: string, n: string) { return phoneError(code, n) === null }
export function phoneError(code: string, n: string) { const r = resolvePhone(code, n); return phoneProblem(r.code, r.local) }
export function fullPhone(code: string, n: string) { const r = resolvePhone(code, n); return `${r.code} ${r.local}` }

function CountryRow({ c, onPick }: { c: { iso: string; name: string; dial: string }; onPick: () => void }) {
  return <button type="button" onMouseDown={e => e.preventDefault()} onClick={onPick} className="w-full flex items-center gap-2.5 px-3 h-11 text-left text-sm hover:bg-peach/60 active:bg-peach"><span className="text-xl leading-none">{flag(c.iso)}</span><span className="flex-1 truncate">{c.name}</span><span className="text-mauve">{c.dial}</span></button>
}

export function PhoneField({ code, setCode, number, setNumber, label = 'Phone number', onEnter, enterKeyHint = 'go', inputRef }:
  { code: string; setCode: (v: string) => void; number: string; setNumber: (v: string) => void; label?: string; onEnter?: () => void; enterKeyHint?: 'go' | 'next' | 'done'; inputRef?: React.Ref<HTMLInputElement> }) {
  const [open, setOpen] = useState(false), [q, setQ] = useState('')
  const own = useRef<HTMLInputElement | null>(null)
  const setRefs = (el: HTMLInputElement | null) => { own.current = el; if (typeof inputRef === 'function') inputRef(el); else if (inputRef) (inputRef as React.MutableRefObject<HTMLInputElement | null>).current = el }
  const cur = byDial(code)
  const typed = number.trim().startsWith('+') ? number.replace(/\D/g, '') : ''
  const suggestions = typed ? COUNTRIES.filter(c => typed.startsWith(c.dial.slice(1)) || c.dial.slice(1).startsWith(typed)).slice(0, 5) : []
  const list = COUNTRIES.filter(c => (c.name + ' ' + c.dial).toLowerCase().includes(q.trim().toLowerCase().replace(/^\+?/, '')))
  const choose = (c: { dial: string }) => { setCode(c.dial); setOpen(false); setQ(''); setTimeout(() => own.current?.focus(), 0); if (typed) setNumber(typed.startsWith(c.dial.slice(1)) ? typed.slice(c.dial.length - 1) : '') }
  return (
    <div className="relative">
      <div className="flex gap-2">
        <button type="button" aria-label={`Country: ${cur.name} ${cur.dial}. Change`} aria-expanded={open} onClick={() => setOpen(o => !o)} className="h-12 shrink-0 rounded-xl border border-mauve/30 bg-white px-2.5 flex items-center gap-1.5 text-sm tap-mauve"><span className="text-xl leading-none">{flag(cur.iso)}</span><span className="font-medium">{cur.dial}</span><span className="text-[11px] text-mauve">▾</span></button>
        <input aria-label={label} ref={setRefs} inputMode="tel" enterKeyHint={enterKeyHint} autoComplete="tel-national" placeholder={phoneRule(code).example} value={number}
          onChange={e => { const v = e.target.value; if (v.trim().startsWith('+') || v.trim().startsWith('00')) { setNumber(v.replace(/[^\d+]/g, '').slice(0, 18)); return } const raw = v.replace(/\D/g, ''); const lead = raw.match(/^0*/)?.[0].length ?? 0; setNumber(raw.slice(0, phoneRule(code).max + Math.min(lead, 1))) }}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (suggestions.length) choose(suggestions[0]); else onEnter?.() } }}
          className="flex-1 min-w-0 h-12 rounded-xl border border-mauve/30 bg-white px-3 text-base" />
      </div>
      <div className="text-xs text-mauve mt-1 ml-1">{flag(cur.iso)} {cur.name} <span className="opacity-70">· {phoneRule(code).min === phoneRule(code).max ? phoneRule(code).min : `${phoneRule(code).min}-${phoneRule(code).max}`} digits, e.g. {phoneRule(code).example}</span></div>
      {suggestions.length > 0 && !open && <div role="listbox" aria-label="Matching countries" className="absolute z-40 left-0 right-0 top-[52px] bg-white rounded-xl border border-mauve/20 shadow-sos overflow-hidden rise">{suggestions.map(c => <CountryRow key={c.iso} c={c} onPick={() => choose(c)} />)}</div>}
      {open && (
        <div className="absolute z-40 left-0 right-0 top-[52px] bg-white rounded-xl border border-mauve/20 shadow-sos overflow-hidden rise">
          <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Search country or code" aria-label="Search country" className="w-full h-11 px-3 text-sm border-b border-mauve/15 bg-cream" />
          <div role="listbox" className="max-h-56 overflow-y-auto">{list.map(c => <CountryRow key={c.iso} c={c} onPick={() => choose(c)} />)}{list.length === 0 && <div className="p-3 text-sm text-mauve">No match</div>}</div>
        </div>
      )}
    </div>
  )
}

export function ContactForm({ onAdd, submitLabel = 'Add contact' }: { onAdd: (c: { name: string; phone: string; relation: string }) => void; submitLabel?: string }) {
  const [name, setName] = useState(''), [code, setCode] = useState('+92'), [num, setNum] = useState(''), [rel, setRel] = useState('Friend'), [err, setErr] = useState('')
  const phoneRef = useRef<HTMLInputElement>(null)
  const submit = () => {
    if (!name.trim()) { setErr('Enter a name'); return }
    const pe = phoneError(code, num); if (pe) { setErr(pe); return }
    onAdd({ name: name.trim(), phone: fullPhone(code, num), relation: rel }); setName(''); setNum(''); setRel('Friend'); setErr('')
  }
  return (
    <div className="bg-white/40 rounded-card border border-mauve/20 p-3 flex flex-col gap-2.5">
      <input value={name} onChange={e => setName(e.target.value)} placeholder="Name" aria-label="Contact name" enterKeyHint="next" onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); phoneRef.current?.focus() } }} className="h-12 rounded-xl border border-mauve/30 px-3 text-base bg-cream" />
      <PhoneField code={code} setCode={setCode} number={num} setNumber={setNum} label="Contact phone number" inputRef={phoneRef} onEnter={submit} />
      <div><div className="text-sm text-mauve mb-1.5">Relationship</div>
        <div role="radiogroup" aria-label="Relationship" className="flex flex-wrap gap-1.5">{RELATIONS.map(r => <button key={r} role="radio" aria-checked={rel === r} onClick={() => setRel(r)} className={'px-3 h-8 rounded-full text-sm font-medium border transition ' + (rel === r ? 'bg-plum text-white border-plum' : 'bg-white border-mauve/30 tap-mauve')}>{r}</button>)}</div></div>
      {err && <div role="alert" className="text-sm text-[#B5483F]">{err}</div>}
      <button onClick={submit} className="h-11 rounded-full bg-plum text-white text-sm font-semibold hover:bg-mauve transition active:scale-95">{submitLabel}</button>
    </div>
  )
}

export function Segmented({ options, value, onChange, label }: { options: { v: number; l: string }[]; value: number; onChange: (v: number) => void; label: string }) {
  return <div role="radiogroup" aria-label={label} className="flex gap-2">{options.map(o => <button key={o.v} role="radio" aria-checked={value === o.v} onClick={() => onChange(o.v)} className={'flex-1 h-10 rounded-full border text-sm ' + (value === o.v ? 'bg-plum text-white border-plum' : 'bg-white border-mauve/30')}>{o.l}</button>)}</div>
}

type Picker = { contacts?: { select: (p: string[], o: { multiple: boolean }) => Promise<{ name?: string[]; tel?: string[] }[]> } }
/** Opens the phone's contact picker. Returns the chosen contacts plus a message to show the person. */
export async function pickContacts(): Promise<{ list: { name: string; phone: string; relation: string }[]; msg: string }> {
  const nav = navigator as unknown as Picker
  if (!nav.contacts || !('ContactsManager' in window)) return { list: [], msg: 'Your browser can\u2019t open your contacts here. Tap \u201cAdd manually\u201d to enter them.' }
  try {
    const picked = await nav.contacts.select(['name', 'tel'], { multiple: true })
    const list = picked.filter(p => p.tel?.[0]).map(p => ({ name: p.name?.[0] ?? 'Contact', phone: p.tel![0].replace(/\s+/g, ' '), relation: 'Other' }))
    return { list, msg: list.length ? `Added ${list.length} contact${list.length > 1 ? 's' : ''}.` : 'No contacts with phone numbers were selected.' }
  } catch { return { list: [], msg: 'Access to contacts was not allowed. Tap \u201cAdd manually\u201d to enter them.' } }
}

/** Language switch: English / Urdu (اردو). The label is always shown in the other language so it is easy to find. */
export function LangToggle({ className = '' }: { className?: string }) {
  const lang = useLang()
  return (
    <button type="button" data-no-i18n aria-label={lang === 'ur' ? 'Switch to English' : 'اردو میں بدلیں'} onClick={() => setLang(lang === 'ur' ? 'en' : 'ur')}
      className={'t-small h-10 px-4 rounded-full bg-white border border-mauve/30 text-sm font-semibold text-plum tap-mauve flex items-center gap-1.5 ' + className}>
      <span aria-hidden className="text-base leading-none">🌐</span>{lang === 'ur' ? 'English' : 'اردو'}
    </button>
  )
}
