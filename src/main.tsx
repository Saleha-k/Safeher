import React from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { initI18n } from './i18n'
createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>)
initI18n()
if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') { try { void navigator.serviceWorker?.register('/sw.js') } catch { /* not available here */ } }
