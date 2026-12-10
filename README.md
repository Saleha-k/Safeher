<div align="center">

# SafeHer

**A community-driven personal safety app for women.**
Hold to send an SOS, check in on every journey, rate how safe a place feels, and share your live location with only the people you trust.

[![Live demo](https://img.shields.io/badge/live%20demo-open-502D55?style=for-the-badge)](https://safeher-seven-omega.vercel.app)
![React](https://img.shields.io/badge/React-19-935073?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-502D55?style=flat-square&logo=typescript&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-3-935073?style=flat-square&logo=tailwindcss&logoColor=white)
![Node](https://img.shields.io/badge/Node-%E2%89%A5%2022.13-502D55?style=flat-square&logo=nodedotjs&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-node%3Asqlite-935073?style=flat-square&logo=sqlite&logoColor=white)
![Tests](https://img.shields.io/badge/API%20tests-54%20passing-4B7048?style=flat-square)

<img src="docs/screenshots/overview.png" alt="SafeHer screens: Home, Safety Map, Sharing saved, Journey, Missed arrival and the contact's live view" width="100%">

</div>

---

## Contents

- [About](#about)
- [Features](#features)
- [Screenshots](#screenshots)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Project structure](#project-structure)
- [API overview](#api-overview)
- [Testing](#testing)
- [Deployment](#deployment)
- [Privacy and security](#privacy-and-security)
- [Accessibility and languages](#accessibility-and-languages)
- [Known limitations](#known-limitations)
- [Team](#team)
- [Credits](#credits)

## About

SafeHer was built for **CS3014 Applied Human Computer Interaction** at FAST-NUCES (Fall 2026). Phases 1 to 3 covered research, personas, information architecture and low-fidelity wireframes. Phase 4, in this repository, is the **high-fidelity design and the working application**.

The design goal is simple: when someone feels unsafe, the next step must be one gesture away, and everything else must be calm and easy to understand. That led to a large hold-to-send SOS button, a short cancel window against false alarms, plain-language messages and a palette of cream, plum and mauve that stays readable (all text pairs pass WCAG AA).

## Features

| Area | What it does |
|---|---|
| **SOS** | Press and hold (1, 2 or 3 seconds) to start a countdown (3, 5 or 10 seconds) that can be cancelled. Then the trusted circle is alerted with a custom message and the user's location. |
| **Live location sharing** | Each trusted contact gets a private link (WhatsApp, SMS or copy). They open it in any browser with no login and follow a live map. Sharing ends with one tap, after 8 hours, or on logout, and the stored positions are deleted. |
| **Check-in journeys** | Choose a time to check in by (quick chips for 15 min, 30 min, 1 hour and 2 hours, or an exact clock time with optional weekday repeat). Extend, cancel or confirm arrival. If you miss it, the circle is alerted after a grace period (3, 5 or 10 minutes). |
| **Server-side backstop** | If the phone is off or the browser is closed, the server raises the missed check-in alert itself (it checks every 30 seconds). |
| **Safety Map** | Live map with place search, filters, a colour key and ratings shared by all users. Pins show the rating number as well as a colour. Falls back to approximate location or a pin on the map if GPS is blocked. |
| **Trusted Circle** | Add contacts from the phone or by hand, choose who sees your location, remove anyone at any time. |
| **Fake Call** | One tap starts a realistic incoming call with a chosen caller name and ring delay. |
| **Accounts** | Phone number and password, then a one-time code. Country-specific phone rules are checked in the app and on the server. |
| **English and Urdu** | One toggle switches every screen and flips the layout right to left. |
| **Works offline** | Without the server the app runs in offline mode with data on the device. It is also installable as a PWA. |

## Screenshots

### Account and onboarding

<table>
<tr>
<td align="center" valign="top"><img src="docs/screenshots/signup_default.png" width="190" alt="Sign up"><br><sub><b>Sign up</b></sub></td><td align="center" valign="top"><img src="docs/screenshots/login_default.png" width="190" alt="Log in"><br><sub><b>Log in</b></sub></td><td align="center" valign="top"><img src="docs/screenshots/otp.png" width="190" alt="OTP check"><br><sub><b>OTP check</b></sub></td><td align="center" valign="top"><img src="docs/screenshots/contactsetup.png" width="190" alt="Add trusted contacts"><br><sub><b>Add trusted contacts</b></sub></td>
</tr>
</table>

### Home and SOS

<table>
<tr>
<td align="center" valign="top"><img src="docs/screenshots/home.png" width="190" alt="Home"><br><sub><b>Home</b></sub></td><td align="center" valign="top"><img src="docs/screenshots/sos_holding.png" width="190" alt="Holding SOS"><br><sub><b>Holding SOS</b></sub></td><td align="center" valign="top"><img src="docs/screenshots/countdown.png" width="190" alt="Cancel window"><br><sub><b>Cancel window</b></sub></td><td align="center" valign="top"><img src="docs/screenshots/alert_sent.png" width="190" alt="Alert sent"><br><sub><b>Alert sent</b></sub></td>
</tr>
</table>

### Safety Map

<table>
<tr>
<td align="center" valign="top"><img src="docs/screenshots/map.png" width="190" alt="Map and search"><br><sub><b>Map and search</b></sub></td><td align="center" valign="top"><img src="docs/screenshots/rate_sheet.png" width="190" alt="Rate a place"><br><sub><b>Rate a place</b></sub></td><td align="center" valign="top"><img src="docs/screenshots/rating_saved.png" width="190" alt="Rating saved"><br><sub><b>Rating saved</b></sub></td><td align="center" valign="top"><img src="docs/screenshots/location_denied.png" width="190" alt="Location off"><br><sub><b>Location off</b></sub></td>
</tr>
</table>

### Trusted Circle and live location

<table>
<tr>
<td align="center" valign="top"><img src="docs/screenshots/circle.png" width="190" alt="Trusted Circle"><br><sub><b>Trusted Circle</b></sub></td><td align="center" valign="top"><img src="docs/screenshots/sharing_details.png" width="190" alt="Sharing details"><br><sub><b>Sharing details</b></sub></td><td align="center" valign="top"><img src="docs/screenshots/sharing_saved.png" width="190" alt="Private links"><br><sub><b>Private links</b></sub></td><td align="center" valign="top"><img src="docs/screenshots/live_viewer.png" width="190" alt="Contact’s live view"><br><sub><b>Contact’s live view</b></sub></td>
</tr>
</table>

### Check-in journeys

<table>
<tr>
<td align="center" valign="top"><img src="docs/screenshots/checkin.png" width="190" alt="Check-In"><br><sub><b>Check-In</b></sub></td><td align="center" valign="top"><img src="docs/screenshots/duration.png" width="190" alt="Pick a time"><br><sub><b>Pick a time</b></sub></td><td align="center" valign="top"><img src="docs/screenshots/journey.png" width="190" alt="Journey"><br><sub><b>Journey</b></sub></td><td align="center" valign="top"><img src="docs/screenshots/extend.png" width="190" alt="Extend timer"><br><sub><b>Extend timer</b></sub></td>
</tr>
</table>

### Outcomes, Fake Call and settings

<table>
<tr>
<td align="center" valign="top"><img src="docs/screenshots/arrived.png" width="190" alt="Arrived safely"><br><sub><b>Arrived safely</b></sub></td><td align="center" valign="top"><img src="docs/screenshots/missed.png" width="190" alt="Missed arrival"><br><sub><b>Missed arrival</b></sub></td><td align="center" valign="top"><img src="docs/screenshots/fake_ring.png" width="190" alt="Fake call"><br><sub><b>Fake call</b></sub></td><td align="center" valign="top"><img src="docs/screenshots/settings.png" width="190" alt="Settings"><br><sub><b>Settings</b></sub></td>
</tr>
</table>

### Languages and system states

<table>
<tr>
<td align="center" valign="top"><img src="docs/screenshots/signup_urdu.png" width="190" alt="Urdu, right to left"><br><sub><b>Urdu, right to left</b></sub></td><td align="center" valign="top"><img src="docs/screenshots/home_offline.png" width="190" alt="Offline banner"><br><sub><b>Offline banner</b></sub></td><td align="center" valign="top"><img src="docs/screenshots/session_expired.png" width="190" alt="Session expired"><br><sub><b>Session expired</b></sub></td><td align="center" valign="top"><img src="docs/screenshots/fake_call.png" width="190" alt="Call connected"><br><sub><b>Call connected</b></sub></td>
</tr>
</table>

## How it works

### System overview

```mermaid
flowchart LR
  subgraph Phone["User's phone (browser or installed PWA)"]
    UI["React + TypeScript app"]
    LS[("Local storage<br/>(offline mode)")]
    UI <--> LS
  end
  subgraph Server["Node + Express API"]
    API["REST API"]
    SW["Sweeper<br/>every 30 s"]
    DB[("SQLite<br/>node:sqlite")]
    API <--> DB
    SW --> DB
  end
  subgraph Contact["Trusted contact (no login)"]
    LV["Live view page<br/>?live=TOKEN"]
  end
  UI -- "HTTPS + bearer token" --> API
  LV -- "GET /api/live/:token" --> API
  UI -. "WhatsApp / SMS / copy link" .-> LV
```

### Live location sharing

```mermaid
sequenceDiagram
  participant U as User's phone
  participant S as SafeHer server
  participant C as Trusted contact
  U->>S: POST /api/live/start (selected contacts)
  S-->>U: private token
  U->>C: link sent by WhatsApp, SMS or copy
  loop while sharing (about every 8 s, heartbeat every 20 s)
    U->>S: POST /api/live/update (lat, lng)
  end
  C->>S: GET /api/live/:token
  S-->>C: first name and recent positions only
  U->>S: POST /api/live/stop
  S->>S: delete stored positions, link stops working
```

### Missed check-in

1. The user starts a check-in for a chosen time.
2. At the deadline the app shows "Are you safe?" with a grace countdown.
3. If the user confirms, the circle is told they arrived safely.
4. If the grace period ends, the app raises the alert. If the phone is off, the server does it 60 seconds later, and an alert is never raised twice for the same journey.

## Tech stack

| Layer | Technology |
|---|---|
| Front end | React 19, TypeScript, Tailwind CSS 3, Vite (single-file build), PWA manifest and service worker |
| Map | Leaflet with Esri tiles (OpenStreetMap as backup), Photon place search |
| Back end | Node.js 22.13+, Express 5, TypeScript run with `tsx` |
| Database | SQLite through Node's built-in `node:sqlite` (14 tables, nothing to compile) |
| Security | scrypt password hashing, hashed OTP and session tokens, input validation on every route |
| Fonts | Playfair Display, Poppins, Nunito, Noto Sans Arabic (Urdu) |

## Getting started

### Prerequisites

- **Node.js 22.13 or newer** (check with `node -v`; Node 24 works). No C++ build tools are needed.

### Install and run

```bash
git clone https://github.com/Saleha-k/Safeher.git
cd Safeher
npm install
npm run seed     # optional: demo account, contacts and rated places
npm run dev      # API on :3001 and the web app on :5173
```

Open **http://localhost:5173**. For one process that serves the built app and the API together, run `npm start` and open **http://localhost:3001**.

### Demo login

After `npm run seed`:

| Field | Value |
|---|---|
| Phone | `+92 3001234567` |
| Password | `Demo1234` |
| OTP | Shown on the OTP screen and printed in the server console (no SMS provider is connected) |

You can also create a new account from the Sign Up screen.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | API and web app with live reload |
| `npm start` | Start the API (serves `dist/` if it exists) |
| `npm run build` | Type-check and build the front end to `dist/` |
| `npm run seed` | Add the demo account and sample places |
| `npm run test:api` | Run the 54 end-to-end API checks |

### Try it on a phone

Phones share exact location only over HTTPS. Use a hosted link (see [Deployment](#deployment)) or a free tunnel such as `ssh -R 80:localhost:3001 nokey@localhost.run` while `npm start` is running. Then open the link in Chrome and choose **Add to Home screen** to install the app.

## Configuration

All settings come from environment variables. No secrets are stored in the repository.

| Variable | Used by | Purpose |
|---|---|---|
| `PORT` | Server | Port to listen on (default `3001`) |
| `DEV_OTP` | Server | `1` shows the OTP on screen and in the console. On by default outside production; set it to `1` on a hosted demo, since no SMS provider is connected |
| `DB_FILE` | Server | Path of the SQLite file (default `server/data/safeher.db`) |
| `CORS_ORIGIN` | Server | Allowed web origin when the front end is hosted elsewhere (default allows all) |
| `VITE_API_URL` | Front end (build time) | Address of the API. Leave empty to use the same origin, or to run in offline mode when no server exists |

## Project structure

```
Safeher/
├── src/                  React front end
│   ├── App.tsx           Screen router and layout
│   ├── store.tsx         App state: account, contacts, journeys, live sharing
│   ├── screens.tsx       Home, SOS, map, circle, check-in and result screens
│   ├── onboarding.tsx    Sign up, login, OTP, contact setup
│   ├── settings.tsx      Settings screen
│   ├── map.tsx           Leaflet map, search and ratings
│   ├── live.tsx          The contact's live view page
│   ├── api.ts            Browser client for the REST API
│   ├── i18n.ts           English and Urdu strings
│   └── ui.tsx            Shared components (button, input, card, navigation)
├── server/               Node + Express API
│   ├── index.ts          Routes, validation, sweeper
│   ├── db.ts             node:sqlite adapter
│   ├── schema.sql        Tables and constraints
│   ├── seed.ts           Demo data
│   └── test.ts           54 end-to-end checks
├── public/               PWA manifest, service worker, icons
├── docs/
│   ├── DATABASE.md       ER diagram and table notes
│   └── screenshots/      Images used in this README
├── render.yaml           API-only blueprint (optional)
└── vercel.json           Front-end build settings
```

## API overview

All routes are under `/api`. Routes marked 🔒 need the `Authorization: Bearer <token>` header.

| Route | Method | Purpose |
|---|---|---|
| `/auth/signup`, `/auth/login` | POST | Create an account or check the password, then send an OTP |
| `/auth/verify`, `/auth/resend` | POST | Check or resend the one-time code |
| `/auth/logout` 🔒 | POST | End the session and any live sharing |
| `/me` 🔒 | GET, PATCH, DELETE | Read, update or delete the profile and all data |
| `/contacts` 🔒 | POST, PATCH, DELETE | Manage trusted contacts |
| `/settings` 🔒 | PUT | Save SOS, fake call and check-in settings |
| `/schedules` 🔒 | POST, DELETE | Saved check-ins |
| `/places` 🔒 | GET | Rated places, with search |
| `/ratings` 🔒 | POST, DELETE | Save or clear the user's ratings |
| `/journeys` 🔒 | POST, PATCH | Log check-in journeys and their outcome |
| `/alerts` 🔒 | POST, GET | Log SOS and missed check-in alerts |
| `/live/start`, `/live/update`, `/live/stop` 🔒 | POST | Live location sharing |
| `/live/:token` | GET | Public view for a contact (first name and position only) |
| `/health` | GET | Health check |

The database design is documented in [docs/DATABASE.md](docs/DATABASE.md).

## Testing

```bash
npm run test:api
```

The 54 checks start the server on a temporary database and cover sign up and login, OTP limits, validation, ownership of every record, ratings, journeys, the overdue sweeper, duplicate-alert prevention, and live sharing (start, update, public view, first name only, stop, expiry).

## Deployment

The app is two parts and each can be hosted separately.

- **Front end (Vercel, free).** Import the repository. `vercel.json` sets the build. With no `VITE_API_URL` the app runs in offline mode with data on the device, which is what the public demo link uses.
- **Back end.** Any host that runs Node 22.13+ works (set `NODE_VERSION=22`, build command `npm install`, start command `npm start`, and `DEV_OTP=1` for demos). `render.yaml` is included for Render. For the front end to use it, set `VITE_API_URL` to the API address, with no trailing slash, and set `CORS_ORIGIN` to the front end address.
- **One process.** `npm run build && npm start` serves the built app and the API on a single port.

On free hosting the database file is cleared on restart, so run `npm run seed` again before a demo.

## Privacy and security

- Passwords are hashed with **scrypt**; OTP codes and session tokens are stored only as **SHA-256 hashes**.
- OTP codes expire after 5 minutes, allow 5 attempts and need 30 seconds between resends.
- Every route validates its input (phone rules by country, password strength, numeric ids, length limits) and checks that the record belongs to the signed-in user.
- A live-sharing link uses an unguessable 144-bit token. A contact sees only the **first name**, the position and a short trail. The link ends when sharing is stopped, after 8 hours, on logout and when the account is deleted, and the stored positions are deleted with it.
- Deleting an account removes all of its data.

## Accessibility and languages

- Colour contrast follows **WCAG 2.2 AA** (4.5:1 for text, 3:1 for large text).
- Every button, tab, radio and switch is at least 48 × 48 px.
- Colour is never the only signal: errors, status and map pins also use words or numbers.
- **English and Urdu** with a right-to-left layout; strings live in `src/i18n.ts`.
- Labels sit above fields, not only as placeholders; screens keep plain-language messages.

## Known limitations

- **SMS and push are not connected.** SOS and missed check-in alerts are saved to the database and the user can send the live link by WhatsApp or SMS from their own phone, but the app does not send messages itself. OTP codes are shown on screen for the demo. Adding a provider such as Twilio is the next step (see the `TODO(production)` note in `server/index.ts`).
- Live location is sent while the sharing page stays open in the browser; a native app would send it in the background.
- Free hosting sleeps when idle and resets the database on restart.
- The public front-end demo runs in offline mode, so live sharing needs the server version.

## Team

Group project for CS3014 Applied Human Computer Interaction, section 5E, FAST-NUCES.

| Member | Roll number | Main contribution |
|---|---|---|
| Saleha Kaleem | 24F-0627 | Working app, Node/Express back end, SQLite database, live location sharing |
| Zainab Siddique | 24F-0824 | Figma design, design system, critique and prototype |
| Hadia Azeem | 24F-0829 | Screen-by-screen documentation, states and feedback, demo video |

### Use of generative AI

Claude (Anthropic) was used to help write the app and back-end code from the group's Figma design, to generate test and screenshot scripts and to help draft documentation. The group reviewed, tested and edited all output.

## Credits

- Map data © [OpenStreetMap](https://www.openstreetmap.org) contributors, tiles by Esri, rendered with [Leaflet](https://leafletjs.com); place search by [Photon](https://photon.komoot.io).
- Fonts from [Google Fonts](https://fonts.google.com) (SIL Open Font License).
- Icons were drawn by the group.
- Heuristics: Nielsen's 10 usability heuristics and Shneiderman's Eight Golden Rules.
