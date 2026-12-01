import { useEffect, useRef, useState } from 'react'
import { useApp, useNow } from './store'
import { Button, Card, ContactForm, Icon, LangToggle, PhoneField, fullPhone, phoneError, pickContacts } from './ui'
import { Frame } from './screens'

export function pwProblem(pw: string): string | null {
  if (pw.length < 8) return 'Password must be at least 8 characters'
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Password needs at least one letter and one number'
  return null
}
function PasswordField({ value, onChange, onEnter, inputRef, label = 'Password', autoComplete = 'new-password' }: { value: string; onChange: (v: string) => void; onEnter: () => void; inputRef?: React.Ref<HTMLInputElement>; label?: string; autoComplete?: string }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input ref={inputRef} aria-label={label} type={show ? 'text' : 'password'} value={value} onChange={e => onChange(e.target.value.slice(0, 100))} autoComplete={autoComplete} placeholder={label}
        enterKeyHint="go" onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); onEnter() } }} className="w-full h-12 rounded-xl border border-mauve/30 bg-white pl-3 pr-16 text-base" />
      <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(v => !v)} className="absolute right-1 top-1 h-10 px-3 text-sm font-semibold text-mauve">{show ? 'Hide' : 'Show'}</button>
    </div>
  )
}

export function Signup() {
  const { requestOtp, mode, go } = useApp()
  const [name, setName] = useState(''), [code, setCode] = useState('+92'), [num, setNum] = useState(''), [pw, setPw] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const phoneRef = useRef<HTMLInputElement>(null), pwRef = useRef<HTMLInputElement>(null)
  const submit = async () => {
    if (busy) return
    if (name.trim().length < 2) { setErr('Please enter your name'); return }
    const pe = phoneError(code, num); if (pe) { setErr(pe); return }
    const pp = pwProblem(pw); if (pp) { setErr(pp); return }
    setErr(''); setBusy(true)
    const e = await requestOtp(name.trim(), fullPhone(code, num), pw)
    setBusy(false); if (e) setErr(e)
  }
  return (
    <Frame nav={false}>
      <div className="flex justify-end px-4 pt-3"><LangToggle /></div>
      <div className="flex flex-col items-center mt-4 px-6">
        <div className="w-16 h-16 rounded-full bg-plum text-white grid place-items-center shadow-sos"><Icon name="shield" size={34} /></div>
        <h1 className="font-display text-[32px] mt-4">Create your account</h1>
        <p className="text-sm text-mauve text-center mt-1">Your name, number and a password. We&apos;ll text you a code to confirm it&apos;s you.</p>
      </div>
      <form className="px-6 mt-6 flex flex-col gap-3" onSubmit={e => { e.preventDefault(); void submit() }}>
        <label className="text-sm text-mauve -mb-1" htmlFor="nm">Name</label>
        <input id="nm" value={name} onChange={e => setName(e.target.value)} autoComplete="name" placeholder="Your name" enterKeyHint="next" onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); phoneRef.current?.focus() } }} className="h-12 rounded-xl border border-mauve/30 bg-white px-3 text-base" />
        <label className="text-sm text-mauve -mb-1">Phone number</label>
        <PhoneField code={code} setCode={setCode} number={num} setNumber={setNum} inputRef={phoneRef} onEnter={() => pwRef.current?.focus()} enterKeyHint="next" />
        <label className="text-sm text-mauve -mb-1">Password</label>
        <PasswordField value={pw} onChange={setPw} onEnter={() => void submit()} inputRef={pwRef} />
        <div className="text-xs text-mauve -mt-1 ml-1">At least 8 characters with a letter and a number.</div>
        {err && <div role="alert" className="text-sm text-[#B5483F]">{err}</div>}
      </form>
      <div className="mt-auto px-6 pb-6 pt-4">
        <Button onClick={() => void submit()} disabled={busy}>{busy ? 'Sending…' : 'Send code'}</Button>
        {mode === 'server' && <button onClick={() => go('login')} className="block mx-auto mt-3 text-sm text-mauve">Already have an account? <span className="font-semibold underline">Log in</span></button>}
        {mode !== 'server' && <p className="text-xs text-plum text-center mt-3 relative z-10 bg-cream/90 rounded-xl px-3 py-1">Prototype: no real SMS is sent. The code appears on the next screen.</p>}
      </div>
    </Frame>
  )
}

export function Login() {
  const { login, go } = useApp()
  const [code, setCode] = useState('+92'), [num, setNum] = useState(''), [pw, setPw] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const pwRef = useRef<HTMLInputElement>(null)
  const submit = async () => {
    if (busy) return
    const pe = phoneError(code, num); if (pe) { setErr(pe); return }
    if (!pw) { setErr('Enter your password'); return }
    setErr(''); setBusy(true)
    const e = await login(fullPhone(code, num), pw)
    setBusy(false); if (e) setErr(e)
  }
  return (
    <Frame nav={false}>
      <div className="flex justify-end px-4 pt-3"><LangToggle /></div>
      <div className="flex flex-col items-center mt-6 px-6">
        <div className="w-16 h-16 rounded-full bg-plum text-white grid place-items-center shadow-sos"><Icon name="shield" size={34} /></div>
        <h1 className="font-display text-[32px] mt-4">Welcome back</h1>
        <p className="text-sm text-mauve text-center mt-1">Log in with your number and password. We&apos;ll text you a code to confirm it&apos;s you.</p>
      </div>
      <form className="px-6 mt-8 flex flex-col gap-3" onSubmit={e => { e.preventDefault(); void submit() }}>
        <label className="text-sm text-mauve -mb-1">Phone number</label>
        <PhoneField code={code} setCode={setCode} number={num} setNumber={setNum} onEnter={() => pwRef.current?.focus()} enterKeyHint="next" />
        <label className="text-sm text-mauve -mb-1">Password</label>
        <PasswordField value={pw} onChange={setPw} onEnter={() => void submit()} inputRef={pwRef} autoComplete="current-password" />
        {err && <div role="alert" className="text-sm text-[#B5483F]">{err}</div>}
      </form>
      <div className="mt-auto px-6 pb-6 pt-4">
        <Button onClick={() => void submit()} disabled={busy}>{busy ? 'Checking…' : 'Log in'}</Button>
        <button onClick={() => go('signup')} className="block mx-auto mt-3 text-sm text-mauve">New here? <span className="font-semibold underline">Create an account</span></button>
      </div>
    </Frame>
  )
}

export function Otp() {
  const { otp, account, resendOtp, verifyOtp, go, onboarded } = useApp()
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', ''])
  const [err, setErr] = useState(''), [done, setDone] = useState(false), [busy, setBusy] = useState(false)
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const now = useNow(true, 500)
  const wait = otp ? Math.max(0, 30 - Math.floor((now - otp.sentAt) / 1000)) : 0
  useEffect(() => { refs.current[0]?.focus() }, [])
  useEffect(() => { if (done) { const t = setTimeout(() => go(onboarded ? 'home' : 'contactsetup'), 1500); return () => clearTimeout(t) } }, [done, go, onboarded])
  if (!otp && !done) return <Frame nav={false}><div className="p-8 text-center"><Button onClick={() => go('signup')} arrow={false}>Start again</Button></div></Frame>
  const set = (i: number, v: string) => {
    const d = v.replace(/\D/g, '')
    if (d.length > 1) { const arr = d.slice(0, 6).split(''); setDigits(Array.from({ length: 6 }, (_, k) => arr[k] ?? '')); refs.current[Math.min(5, arr.length)]?.focus(); return }
    setDigits(ds => ds.map((x, k) => (k === i ? d : x))); setErr('')
    if (d && i < 5) refs.current[i + 1]?.focus()
  }
  const check = async (c: string) => { if (busy) return; setBusy(true); const r = await verifyOtp(c); setBusy(false); if (r === true) setDone(true); else setErr(r) }
  useEffect(() => { if (digits.every(d => d) && !done) void check(digits.join('')) }, [digits]) // eslint-disable-line react-hooks/exhaustive-deps
  const verify = () => { const c = digits.join(''); if (c.length < 6) { setErr('Enter the 6-digit code'); return } void check(c) }
  if (done) return (
    <Frame nav={false}><div className="flex-1 flex flex-col items-center justify-center text-center px-6">
      <div className="pop w-24 h-24 rounded-full bg-[#4B7048] text-white grid place-items-center shadow-card"><Icon name="check" size={52} /></div>
      <h1 className="font-display text-3xl mt-6">{otp?.login ? 'Welcome back' : 'Account created'}</h1><p className="text-sm text-mauve mt-2">Welcome, {account?.name ?? otp?.name}.</p>
    </div></Frame>
  )
  if (!otp) return null
  return (
    <Frame nav={false}>
      <div className="mt-14 px-6 text-center">
        <button aria-label="Back" onClick={() => go(otp?.login ? 'login' : 'signup')} className="absolute left-3 top-9 w-11 h-11 grid place-items-center"><Icon name="back" /></button>
        <h1 className="font-display text-[30px]">Enter the code</h1>
        <p className="text-sm text-mauve mt-1">We sent a 6-digit code to <b className="text-plum">{otp.phone}</b></p>
      </div>
      {otp.code && <Card className="mx-6 mt-5 p-3 bg-peach text-sm"><div className="text-xs text-plum">Demo message (no SMS provider connected)</div>Your SafeHer code is <b className="tracking-widest">{otp.code}</b></Card>}
      <div className="flex justify-center gap-2 mt-6 px-4" onPaste={e => { const t = e.clipboardData.getData('text'); if (t) { e.preventDefault(); set(0, t) } }}>
        {digits.map((d, i) => (
          <input key={i} ref={el => { refs.current[i] = el }} value={d} inputMode="numeric" maxLength={6} aria-label={`Digit ${i + 1}`} onChange={e => set(i, e.target.value)}
            onKeyDown={e => { if (e.key === 'Backspace' && !d && i > 0) refs.current[i - 1]?.focus(); if (e.key === 'Enter') verify() }}
            className="w-11 h-14 rounded-xl border border-mauve/40 bg-white text-center text-2xl font-semibold focus:border-plum" />
        ))}
      </div>
      {err && <div role="alert" className="text-sm text-[#B5483F] text-center mt-3">{err}</div>}
      <div className="text-center mt-4 text-sm">{wait > 0 ? <span className="text-mauve">{`Resend code in ${wait}s`}</span> : <button className="font-semibold text-mauve underline" onClick={async () => { const e = await resendOtp(); setDigits(['', '', '', '', '', '']); setErr(e ?? '') }}>Resend code</button>}</div>
      <div className="mt-auto px-6 pb-6"><Button onClick={verify}>Verify</Button></div>
    </Frame>
  )
}

type Picker = { contacts?: { select: (p: string[], o: { multiple: boolean }) => Promise<{ name?: string[]; tel?: string[] }[]> } }
export function ContactSetup() {
  const { contacts, addContacts, removeContact, finishOnboarding, ask } = useApp()
  const [manual, setManual] = useState(false), [msg, setMsg] = useState('')
  const importContacts = async () => { setMsg(''); const r = await pickContacts(); if (r.list.length) addContacts(r.list); setMsg(r.msg) }
  return (
    <Frame nav={false}>
      <div className="mt-14 px-6 text-center"><h1 className="font-display text-[30px]">Add your trusted contacts</h1><p className="text-sm text-mauve mt-1">They&apos;ll be alerted when you need help. Add at least one.</p></div>
      <div className="px-6 mt-5 flex flex-col gap-3">
        <Card onClick={importContacts} className="p-4 flex items-center gap-3"><Icon name="users" className="text-mauve" /><span className="flex-1"><span className="block font-semibold text-base">Allow access to contacts</span><span className="block text-sm text-mauve">Choose people from your phone</span></span><span className="text-mauve">›</span></Card>
        <Card onClick={() => setManual(m => !m)} className="p-4 flex items-center gap-3"><Icon name="plus" className="text-mauve" /><span className="flex-1"><span className="block font-semibold text-base">Add manually</span><span className="block text-sm text-mauve">Type a name, number and relationship</span></span><span className="text-mauve">{manual ? '⌃' : '›'}</span></Card>
        {msg && <div role="status" className="text-sm text-mauve px-1">{msg}</div>}
        {manual && <ContactForm onAdd={c => { addContacts([c]); setMsg(`Added ${c.name}.`) }} />}
        {contacts.map(c => (
          <div key={c.id} className="flex items-center gap-3 bg-white rounded-card border border-mauve/10 shadow-card px-3 h-16">
            <span className="w-10 h-10 rounded-full bg-plum text-white grid place-items-center font-semibold">{c.name[0]?.toUpperCase()}</span>
            <span className="flex-1 min-w-0"><span className="block font-semibold text-base truncate">{c.name}</span><span className="block text-sm text-mauve">{c.relation} · {c.phone}</span></span>
            <button aria-label={`Remove ${c.name}`} onClick={() => ask({ title: `Remove ${c.name}?`, body: 'They will not be alerted when you need help.', label: 'Remove', run: () => removeContact(c.id) })} className="w-12 h-12 grid place-items-center text-mauve"><Icon name="trash" size={18} /></button>
          </div>
        ))}
      </div>
      <div className="mt-auto px-6 pb-6 pt-4 flex flex-col gap-2">
        <Button disabled={contacts.length === 0} onClick={finishOnboarding}>Continue</Button>
        <button onClick={finishOnboarding} className="text-sm text-mauve underline py-1">Skip for now</button>
      </div>
    </Frame>
  )
}
