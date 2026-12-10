# SafeHer database (SQLite)

File: `server/data/safeher.db` (created automatically). Schema: `server/schema.sql`.

## ER diagram

```mermaid
erDiagram
  users ||--|| settings : has
  users ||--o{ contacts : "trusts"
  users ||--o{ schedules : "saves"
  schedules ||--o{ schedule_days : "repeats on"
  users ||--o{ sessions : "signed in"
  users ||--o{ journeys : "check-ins"
  users ||--o{ alerts : "raises"
  alerts ||--o{ alert_recipients : "notified"
  users ||--o{ live_shares : "shares"
  live_shares ||--o{ live_points : "positions"
  users ||--o{ ratings : "gives"
  places ||--o{ ratings : "receives"
  users ||--o{ places : "creates"
  users { int id PK
    text name
    text phone UK
    text password_hash
    text password_salt
    int phone_verified
    int onboarded
    real home_lat
    real home_lng }
  otp_codes { int id PK
    text phone
    text purpose
    text code_hash
    int expires_at
    int attempts
    int consumed }
  sessions { text token_hash PK
    int user_id FK
    int expires_at }
  contacts { int id PK
    int user_id FK
    text name
    text phone
    text relation
    int selected }
  settings { int user_id PK
    int countdown
    int hold_ms
    int grace
    text message
    text fake_name
    int fake_delay }
  schedules { int id PK
    int user_id FK
    text label
    int hour
    int minute }
  schedule_days { int schedule_id PK
    int weekday PK }
  places { int id PK
    text name
    real lat
    real lng
    int created_by FK }
  ratings { int place_id PK
    int user_id PK
    int stars }
  journeys { int id PK
    int user_id FK
    int started_at
    int deadline
    text outcome }
  alerts { int id PK
    int user_id FK
    text kind
    text message
    real lat
    real lng }
  alert_recipients { int alert_id PK
    text contact_phone PK
    text contact_name }
  live_shares { int id PK
    int user_id FK
    text token UK
    int active
    int started_at
    int expires_at
    int ended_at }
  live_points { int id PK
    int share_id FK
    real lat
    real lng
    real acc
    int at }
```

## Tables

| Table | Purpose | Key rules |
|---|---|---|
| users | Account: name, phone, password hash, home location | phone UNIQUE; password stored as salted scrypt hash, never plain text |
| otp_codes | One-time codes for sign-up and login | code stored as SHA-256 hash; expires in 5 min; max 5 wrong tries; 30 s resend cooldown |
| sessions | Login sessions | token stored as SHA-256 hash; 30-day expiry |
| contacts | Trusted Circle | UNIQUE (user_id, phone) so no duplicates |
| settings | One row per user (SOS, check-in, fake call options) | CHECK constraints limit values (e.g. hold 1/2/3 s) |
| schedules + schedule_days | Saved check-in times and repeat weekdays | Repeat days are a separate table (normalised, 1NF) |
| places | Map places created by any user | lat/lng range CHECKs |
| ratings | One rating per user per place | PRIMARY KEY (place_id, user_id), stars 1 to 5 |
| journeys | Check-in history | outcome: arrived / missed / cancelled |
| live_shares + live_points | Live location sharing | Private token per share; expires after 8 hours; points deleted when sharing stops or expires |
| alerts + alert_recipients | SOS and missed check-in history | Recipient name/phone copied so history survives contact edits |

All personal tables use `ON DELETE CASCADE` from `users`, so deleting an account (`DELETE /api/me`) removes its data. Ratings from deleted users disappear and places left with no ratings are tidied away.

## Useful queries

```sql
-- community average per place (what the map shows)
SELECT p.name, COUNT(*) AS ratings, ROUND(AVG(r.stars),2) AS avg
FROM places p JOIN ratings r ON r.place_id = p.id GROUP BY p.id ORDER BY avg DESC;

-- who was notified by each alert
SELECT a.id, a.kind, a.created_at, r.contact_name FROM alerts a JOIN alert_recipients r ON r.alert_id = a.id;
```
