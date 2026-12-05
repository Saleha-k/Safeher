import React from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { LiveView } from './live'
import { initI18n } from './i18n'
const liveToken = new URLSearchParams(location.search).get('live')
// a contact opening a private live-location link sees only the map, never the app
createRoot(document.getElementById('root')!).render(<React.StrictMode>{liveToken ? <LiveView token={liveToken} /> : <App />}</React.StrictMode>)
initI18n()
if (!liveToken && 'serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') { try { void navigator.serviceWorker?.register('/sw.js') } catch { /* not available here */ } }
