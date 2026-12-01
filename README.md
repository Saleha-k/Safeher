# SafeHer

React + TypeScript + Tailwind app with a Node/Express + SQLite backend.

## Run it (Windows, Mac or Linux)

```
npm install
npm run dev
```

Open the address Vite prints (http://localhost:5173). `npm run dev` starts the API on port 3001 and the web app together.

One-process alternative: `npm start` builds the app and serves everything at http://localhost:3001.

Other commands: `npm run test:api` (34 backend tests), `npm run build`.

## Install on a phone (Add to Home Screen)

Open the live HTTPS link in Chrome on Android, tap the three-dot menu, then **Add to Home screen** (or **Install app**). SafeHer then opens full screen from its own icon. On iPhone use Safari, Share, **Add to Home Screen**. This needs the HTTPS link; it does not work from a WhatsApp file or http address.

## Languages (English and Urdu)

A language button sits on Sign Up, Login and Settings. It switches every screen between English and Urdu (اردو), flips the layout right to left, and remembers the choice. The translations live in `src/i18n.ts` (one list of English and Urdu pairs). To add a string, add a pair there; text with no pair stays in English. Names and numbers the user types are never translated.

## Put it online (HTTPS link for phones and the demo)

Phones only share exact location on HTTPS links, and the brief needs a live link, so host it:

1. Push this folder to GitHub (the `.gitignore` already keeps the database and `node_modules` out).
2. On https://render.com choose **New > Blueprint**, pick the repo. `render.yaml` sets everything up.
3. Open the `https://safeher-….onrender.com` link on your phone. Location, search and the map now work.

On Render's free plan the database file is reset when the service restarts. Attach a persistent disk at `/var/data` (paid) or run `npm run seed` after each restart before the demo. Railway and Fly.io work the same way with a volume.

Map search uses Photon (photon.komoot.io), map tiles come from Esri with OpenStreetMap as a backup, and the approximate-location fallback uses ipwho.is. All are free, key-free services with fair-use limits.

## Test login (for the demo and viva)

```
npm run seed
```

This adds a demo account, two contacts and four rated places. Then log in with:

- Phone: `+92 3001234567`
- Password: `Demo1234`
- OTP: printed in the server console (and shown on the OTP screen in development)

Or just create a new account from the Sign-up screen.

## Who built what

| Member | Roll number | Contribution |
|---|---|---|
| Saleha Kaleem | 24F-0627 | Working app (React front end), Node/Express backend, SQLite database, Phase 4 Sections 7 and 8 |
| Zainab Siddique | 24F-0824 | Figma design, design system, critique and prototype, documentation (edit to match your split) |
| Hadia Azeem | 24F-0829 | Screen-by-screen documentation, states and feedback, demo video (edit to match your split) |

## Generative AI declaration

Claude (Anthropic) was used to help write the app code and the backend from our Figma design. The group reviewed and tested it.

## Credits

Fonts: Playfair Display, Poppins and Nunito (Google Fonts). Map: Leaflet with OpenStreetMap tiles. Icons: drawn by the group.

## How sign-up and login work

1. **Sign up:** name, phone number (validated per country) and password (8+ characters, a letter and a number).
2. **OTP:** a 6-digit code is created. No SMS provider is connected, so in development the code is **printed in the server console and shown on the OTP screen**. To send real SMS, add a provider such as Twilio where the `TODO(production)` comment is in `server/index.ts`.
3. **Log in:** phone + password, then an OTP again. Passwords are hashed with scrypt.

Data (account, contacts, settings, check-ins, home location, ratings, alert history) is stored in `server/data/safeher.db`, so it follows you to any browser after login.

## Backend layout

- `server/schema.sql`: tables (see `docs/DATABASE.md` for the ER diagram)
- `server/db.ts`: opens SQLite and runs the schema
- `server/index.ts`: REST API (`/api/auth/*`, `/api/me`, `/api/contacts`, `/api/settings`, `/api/schedules`, `/api/places`, `/api/ratings`, `/api/journeys`, `/api/alerts`)
- `server/test.ts`: end-to-end API tests
- `src/api.ts`: browser client. If the server is not running, the app falls back to prototype mode.

## Limits

- SOS alerts and live location sharing are logged to the database but no real SMS or push is sent yet.
- Map search uses OpenStreetMap's free Nominatim service (light use only).
