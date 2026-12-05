import { AppProvider, useApp } from './store'
import { Sheet } from './ui'
import { Signup, Login, Otp, ContactSetup } from './onboarding'
import { SettingsScreen } from './settings'
import { useEffect } from 'react'
import { useNow } from './store'
import { Arrived, CheckIn, Countdown, Duration, ExtendTimer, Home, JourneyScreen, MissedArrival, Overlays, SafetyMap, Sent, SharingDetails, SharingSaved, TrustedCircle } from './screens'

function Router() {
  const { screen, toast, journey, settings, setJourney, fireAlert, setMissed, confirmBox, setConfirmBox, offline } = useApp()
  const now = useNow(!!journey, 1000)
  useEffect(() => { if (journey && now > journey.deadline + settings.grace * 60000) { setMissed({ deadline: journey.deadline, label: journey.label }); fireAlert('missed_checkin'); setJourney(null) } }, [journey, now, settings.grace, setJourney, setMissed, fireAlert])
  const map = { home: Home, countdown: Countdown, sent: Sent, map: SafetyMap, share: TrustedCircle, sharing: SharingDetails, checkin: CheckIn, duration: Duration, journey: JourneyScreen, extend: ExtendTimer, arrived: Arrived, missed: MissedArrival, saved: SharingSaved, signup: Signup, login: Login, otp: Otp, contactsetup: ContactSetup, settings: SettingsScreen } as const
  const Screen = map[screen]
  return (
    <div className="relative h-full">
      <Screen />
      <Overlays />
      {offline && <div role="status" className="absolute top-0 inset-x-0 z-40 bg-plum text-white text-sm text-center px-4 py-2">You are offline. SOS and your saved data still work on this device. Syncing resumes when you reconnect.</div>}
      {confirmBox && (
        <Sheet title={confirmBox.title} onClose={() => setConfirmBox(null)}>
          <p className="text-sm mb-4">{confirmBox.body}</p>
          <div className="flex gap-3"><button onClick={() => setConfirmBox(null)} className="flex-1 h-12 rounded-full border border-mauve/30 bg-white font-semibold text-sm tap-mauve">Cancel</button><button onClick={() => { const r = confirmBox.run; setConfirmBox(null); r() }} className="flex-1 h-12 rounded-full bg-[#B5483F] text-white font-semibold text-sm">{confirmBox.label}</button></div>
        </Sheet>
      )}
      {toast && <div role="status" className="absolute left-1/2 -translate-x-1/2 bottom-24 z-50 bg-plum text-white text-sm px-4 py-2 rounded-full shadow-sos">{toast}</div>}
    </div>
  )
}

export default function App() {
  return (
    <div className="h-full flex items-center justify-center sm:p-4">
      <div className="w-full h-full sm:h-[800px] sm:max-h-full sm:w-[380px] sm:rounded-[30px] sm:shadow-2xl overflow-hidden bg-cream">
        <AppProvider><Router /></AppProvider>
      </div>
    </div>
  )
}
