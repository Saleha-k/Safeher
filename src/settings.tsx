import { useState } from 'react'
import { DEFAULT_CENTER, useApp } from './store'
import { Card, Header, Icon, Segmented, Switch, Button, LangToggle } from './ui'
import { Frame } from './screens'
import { MapView } from './map'

function Section({ title, children, soft = true }: { title: string; children: React.ReactNode; soft?: boolean }) {
  return <section className="px-6 mt-5"><h2 className="text-xs font-semibold tracking-[.1em] text-mauve mb-2">{title.toUpperCase()}</h2><Card soft={soft} className="p-4 flex flex-col gap-4">{children}</Card></section>
}
function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return <div><div className="text-sm font-semibold mb-1.5">{label}</div>{children}{hint && <div className="text-xs text-mauve mt-1.5 leading-4">{hint}</div>}</div>
}

export function SettingsScreen() {
  const { account, setAccount, settings, setSettings, home, setHome, user, setUser, spots, clearMyRatings, setToast, logout, setOverlay, ask } = useApp()
  const [name, setName] = useState(account?.name ?? ''), [confirm, setConfirm] = useState(false)
  const set = <K extends keyof typeof settings>(k: K, v: (typeof settings)[K]) => setSettings({ ...settings, [k]: v })
  const locate = () => {
    if (!navigator.geolocation) { setToast('Location isn’t available here'); return }
    try { navigator.geolocation.getCurrentPosition(p => { const l = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }; setUser(l); setHome({ lat: l.lat, lng: l.lng }); setToast('Home set to your current location') }, () => setToast('Couldn’t get location. Tap the map to set home instead.'), { timeout: 6000 }) } catch { setToast('Couldn’t get location') }
  }
  return (
    <Frame nav={false}>
      <Header title="Settings" back="home" />
      <Section title="Language">
        <Row label="Language" hint="Choose the app language."><LangToggle /></Row>
      </Section>
      <Section title="Account" soft={false}>
        <Row label="Name"><div className="flex gap-2"><input aria-label="Name" value={name} onChange={e => setName(e.target.value)} className="flex-1 min-w-0 h-11 rounded-xl border border-mauve/30 px-3 bg-cream text-base" />
          <button disabled={!name.trim() || name.trim() === account?.name} onClick={() => { if (account) { setAccount({ ...account, name: name.trim() }); setToast('Name updated') } }} className="px-4 rounded-full bg-plum text-white text-sm font-semibold disabled:opacity-40">Save</button></div></Row>
        <Row label="Phone"><div className="text-sm text-mauve">{account?.phone}</div></Row>
      </Section>
      <Section title="SOS">
        <Row label="Hold to activate" hint="How long you press the SOS button."><Segmented label="Hold duration" value={settings.holdMs} onChange={v => set('holdMs', v)} options={[{ v: 1000, l: '1 s' }, { v: 2000, l: '2 s' }, { v: 3000, l: '3 s' }]} /></Row>
        <Row label="Cancel window" hint="Time to cancel before the alert is sent."><Segmented label="Countdown" value={settings.countdown} onChange={v => set('countdown', v)} options={[{ v: 3, l: '3 s' }, { v: 5, l: '5 s' }, { v: 10, l: '10 s' }]} /></Row>
        <Row label="Alert message"><textarea aria-label="Alert message" rows={2} value={settings.message} onChange={e => set('message', e.target.value.slice(0, 160))} className="w-full rounded-xl border border-mauve/30 bg-cream px-3 py-2 text-sm" /></Row>
        <div className="flex items-center"><span className="flex-1 text-sm">Share live location with SOS</span><Switch on={settings.shareOnSos} onChange={v => set('shareOnSos', v)} label="Share location on SOS" /></div>
        <div className="flex items-center"><span className="flex-1 text-sm">Vibration feedback</span><Switch on={settings.vibrate} onChange={v => set('vibrate', v)} label="Vibration" /></div>
      </Section>
      <Section title="Fake call">
        <Row label="Caller name" hint="Shown on the screen when the fake call rings."><input aria-label="Caller name" value={settings.fakeName} onChange={e => set('fakeName', e.target.value.slice(0, 30))} placeholder="Mum" className="w-full h-11 rounded-xl border border-mauve/30 px-3 bg-cream text-base" /></Row>
        <Row label="Ring after" hint="The Fake Call button on Home starts the call straight away using these settings."><Segmented label="Ring delay" value={settings.fakeDelay} onChange={v => set('fakeDelay', v)} options={[{ v: 0, l: 'Now' }, { v: 10, l: '10 s' }, { v: 30, l: '30 s' }]} /></Row>
      </Section>
      <Section title="Check-In">
        <Row label="Grace period" hint="If you haven't confirmed arrival this long after your check-in time, your Trusted Circle is alerted."><Segmented label="Grace period" value={settings.grace} onChange={v => set('grace', v)} options={[{ v: 1, l: '1 min' }, { v: 5, l: '5 min' }, { v: 10, l: '10 min' }, { v: 15, l: '15 min' }]} /></Row>
      </Section>
      <Section title="Home location">
        <p className="text-sm text-mauve -mb-2">Tap the map to set where home is, or use your current location.</p>
        <MapView className="h-[210px] rounded-xl border border-mauve/10" center={home ?? user ?? DEFAULT_CENTER} zoom={home ? 15 : 11} user={user} home={home} spots={[]} onPick={p => { setHome(p); setToast('Home location saved') }} />
        <div className="flex gap-2">
          <button onClick={locate} className="flex-1 h-10 rounded-full border border-mauve/30 text-sm font-medium flex items-center justify-center gap-1.5"><Icon name="locate" size={16} />Use my location</button>
          <button disabled={!home} onClick={() => setHome(null)} className="px-4 h-10 rounded-full border border-mauve/30 text-sm disabled:opacity-40">Clear</button>
        </div>
        <div className="text-xs text-mauve">{home ? `Home: ${home.lat.toFixed(4)}, ${home.lng.toFixed(4)}` : 'No home location set'}</div>
      </Section>
      <Section title="Data">
        <Button variant="secondary" arrow={false} onClick={() => ask({ title: 'Clear your ratings?', body: 'Your safety ratings will be removed from the shared map. Other people\u2019s ratings stay.', label: 'Clear ratings', run: () => { void clearMyRatings(); setToast('Your ratings were cleared') } })} disabled={!spots.some(x => x.mine !== undefined)}>Clear my place ratings</Button>
        <Button variant="secondary" arrow={false} onClick={() => setOverlay('about')}>About and emergency numbers</Button>
        {confirm ? (
          <div className="rounded-card border border-[#B5483F]/40 p-3 text-sm"><p>Log out and remove your contacts, ratings and settings from this browser?</p>
            <div className="flex gap-2 mt-3"><button onClick={() => setConfirm(false)} className="flex-1 h-10 rounded-full border border-mauve/30">Cancel</button><button onClick={logout} className="flex-1 h-10 rounded-full bg-[#B5483F] text-white font-semibold">Log out</button></div></div>
        ) : <button onClick={() => setConfirm(true)} className="h-11 rounded-full border border-[#B5483F]/50 text-[#B5483F] text-sm font-semibold">Log out and reset</button>}
      </Section>
      <div className="h-6 shrink-0" />
    </Frame>
  )
}
