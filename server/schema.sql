-- SafeHer database schema (SQLite). Run automatically on server start.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  name            TEXT    NOT NULL CHECK (length(name) BETWEEN 2 AND 60),
  phone           TEXT    NOT NULL UNIQUE,              -- "+92 3001234567"
  password_hash   TEXT    NOT NULL,                     -- scrypt, hex
  password_salt   TEXT    NOT NULL,
  phone_verified  INTEGER NOT NULL DEFAULT 0 CHECK (phone_verified IN (0,1)),
  onboarded       INTEGER NOT NULL DEFAULT 0 CHECK (onboarded IN (0,1)),
  home_lat        REAL,
  home_lng        REAL,
  created_at      INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS otp_codes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  phone       TEXT    NOT NULL,
  purpose     TEXT    NOT NULL CHECK (purpose IN ('signup','login')),
  code_hash   TEXT    NOT NULL,                         -- sha256 of the 6-digit code
  expires_at  INTEGER NOT NULL,
  attempts    INTEGER NOT NULL DEFAULT 0,
  consumed    INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_otp_phone ON otp_codes(phone, created_at);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash  TEXT    PRIMARY KEY,                      -- sha256 of the bearer token
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  INTEGER NOT NULL,
  expires_at  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS contacts (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name        TEXT    NOT NULL,
  phone       TEXT    NOT NULL,
  relation    TEXT    NOT NULL DEFAULT 'Other',
  selected    INTEGER NOT NULL DEFAULT 1 CHECK (selected IN (0,1)),
  created_at  INTEGER NOT NULL,
  UNIQUE (user_id, phone)
);

CREATE TABLE IF NOT EXISTS settings (
  user_id       INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  countdown     INTEGER NOT NULL DEFAULT 5  CHECK (countdown IN (3,5,10)),
  hold_ms       INTEGER NOT NULL DEFAULT 2000 CHECK (hold_ms IN (1000,2000,3000)),
  share_on_sos  INTEGER NOT NULL DEFAULT 1,
  vibrate       INTEGER NOT NULL DEFAULT 1,
  grace         INTEGER NOT NULL DEFAULT 5  CHECK (grace BETWEEN 1 AND 60),
  message       TEXT    NOT NULL DEFAULT 'I need help. Please check my live location.',
  fake_name     TEXT    NOT NULL DEFAULT 'Mum',
  fake_delay    INTEGER NOT NULL DEFAULT 0  CHECK (fake_delay IN (0,10,30))
);

CREATE TABLE IF NOT EXISTS schedules (               -- saved check-in times
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label     TEXT    NOT NULL DEFAULT '',
  hour      INTEGER NOT NULL CHECK (hour BETWEEN 0 AND 23),
  minute    INTEGER NOT NULL CHECK (minute BETWEEN 0 AND 59)
);
CREATE TABLE IF NOT EXISTS schedule_days (           -- repeat days (0 = Sunday ... 6 = Saturday)
  schedule_id INTEGER NOT NULL REFERENCES schedules(id) ON DELETE CASCADE,
  weekday     INTEGER NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  PRIMARY KEY (schedule_id, weekday)
);

CREATE TABLE IF NOT EXISTS places (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL CHECK (length(name) BETWEEN 1 AND 60),
  lat         REAL    NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng         REAL    NOT NULL CHECK (lng BETWEEN -180 AND 180),
  created_by  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_places_geo ON places(lat, lng);

CREATE TABLE IF NOT EXISTS ratings (                 -- one rating per user per place
  place_id    INTEGER NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  user_id     INTEGER NOT NULL REFERENCES users(id)  ON DELETE CASCADE,
  stars       INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
  updated_at  INTEGER NOT NULL,
  PRIMARY KEY (place_id, user_id)
);

CREATE TABLE IF NOT EXISTS journeys (                -- check-in history
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label       TEXT    NOT NULL DEFAULT '',
  started_at  INTEGER NOT NULL,
  deadline    INTEGER NOT NULL,
  ended_at    INTEGER,
  outcome     TEXT    CHECK (outcome IN ('arrived','missed','cancelled'))
);

CREATE TABLE IF NOT EXISTS alerts (                  -- SOS / missed check-in history
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind        TEXT    NOT NULL CHECK (kind IN ('sos','missed_checkin')),
  message     TEXT    NOT NULL,
  lat         REAL,
  lng         REAL,
  created_at  INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS alert_recipients (        -- who was notified (name/phone copied so history survives edits)
  alert_id       INTEGER NOT NULL REFERENCES alerts(id) ON DELETE CASCADE,
  contact_name   TEXT NOT NULL,
  contact_phone  TEXT NOT NULL,
  PRIMARY KEY (alert_id, contact_phone)
);

-- Live location sharing: one active share per person. The token in the link is the only thing a contact needs.
CREATE TABLE IF NOT EXISTS live_shares (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token       TEXT    NOT NULL UNIQUE,
  active      INTEGER NOT NULL DEFAULT 1,
  started_at  INTEGER NOT NULL,
  expires_at  INTEGER NOT NULL,
  ended_at    INTEGER
);
CREATE INDEX IF NOT EXISTS idx_live_user ON live_shares(user_id, active);
CREATE TABLE IF NOT EXISTS live_points (                -- the last few positions only; deleted when sharing stops or expires
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  share_id    INTEGER NOT NULL REFERENCES live_shares(id) ON DELETE CASCADE,
  lat         REAL    NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng         REAL    NOT NULL CHECK (lng BETWEEN -180 AND 180),
  acc         REAL,
  at          INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_live_points ON live_points(share_id, id);
