# Amor Astral ☾

Horoscope-guided dating app: every day the stars reveal 5 people in tune with
you, and the daily horoscope can be liked or sent as an opener to start a
conversation.

**Stack:** React 19 + Vite (frontend), Express + MongoDB/Mongoose (backend in
`server/`), Auth0 for login. Same structure as `achehoje-client`.

## Features

- **Auth0 login** (redirect / Universal Login). Without Auth0 credentials
  configured, it runs in *demo mode* for local development.
- **Onboarding**: name + birth date (the sign is computed on the server) and
  an 8-question quiz — the core of the matching algorithm.
- **Daily reading**: horoscope of the day and 5 matches revealed per day,
  cached in MongoDB — the reading is stable all day and changes at midnight.
- **Horoscope messages**: fetched on demand from a free public API
  ([Ohmanda](https://ohmanda.com/api/horoscope/)), translated to pt-BR
  ([MyMemory](https://mymemory.translated.net/doc/spec.php)) and stored in the
  `horoscopes` collection — one message per sign per day, so a year of
  distinct messages accumulates as the app runs. The API only publishes each
  day's text on the day (no past/future dates), and a local deterministic
  generator covers API outages. `npm run fetch:horoscopes` warms all 12 signs
  at once (good as a daily cron).
- **Like counts**: likes are tallied per horoscope message, and the card shows
  how many people liked today's ("N pessoas curtiram este horóscopo").
- **Matching**: 45% astrological affinity (fire/earth/air/water elements) +
  55% quiz answer similarity.
- **Gender & orientation (Tinder-style)**: gender (homem/mulher/não-binário)
  plus a "Mostrar-me" preference (homens/mulheres/todos) filter the daily
  matches mutually — both sides' preferences must accept each other. Sexual
  orientation (up to 3 picks) is identity display behind an opt-out toggle,
  never a match filter. Pre-feature profiles fail open.
- **Max distance**: cities are geocoded on profile save (free Nominatim/OSM),
  and each user can cap how far matches may live. The tighter of the two caps
  applies, and profiles without coordinates are never filtered out.
- **Conversation cap**: at most 10 conversations at a time — starting an 11th
  is blocked (existing threads and receiving always flow).
- **Living constellation**: each day you chat with a match their star drifts
  closer; each silent day it drifts away (±7 steps over a 14-day window,
  derived from message history).
- **Photos, earned**: up to 3 profile photos (stored as client-resized data
  URLs). A match only sees them after BOTH sides sent 50 messages each — the
  profile shows the progress until then.
- **Interactive constellation**: the day's matches as stars around you;
  brightness = compatibility, distance = relative affinity of the day (the
  best match sits closest). List and map highlight each other.
- **Like & break the ice**: like the daily horoscope or send it as a first
  message to a match.
- **Messages**: 1:1 conversations persisted in MongoDB.
- **Reporting & moderation**: anyone can report a profile with a mandatory
  reason (fake profile, harassment, spam…, one report per person per target).
  At 10 distinct reporters the account is frozen — locked out of the app,
  hidden from matches/profiles/messages — and marked for manual review
  (`User.reviewRequestedAt` + the `reports` collection hold the evidence).
- **Responsive**: single column + tab bar on mobile, two equal-height columns
  on desktop (900px breakpoint).

## Running locally

Requirements: Node 20+, local MongoDB (or Docker).

```bash
# 1. Backend
cd server
npm install
npm run seed     # loads 16 demo profiles (subs "seed|*")
npm run dev      # API at http://localhost:3000

# optional: pre-fetch today's horoscopes for all 12 signs (also happens
# on demand per sign when someone opens the app)
npm run fetch:horoscopes

# 2. Frontend (at the repo root)
npm install
npm run dev      # http://localhost:5173 — /api is proxied to :3000
```

Without `AUTH0_*` in the environment, the backend accepts the identity via the
`x-demo-sub` header and the frontend shows a demo login — useful for
developing without an Auth0 tenant. **Never use demo mode in production.**

Horoscope fetching is configured via env (see `server/.env.example`):
`HOROSCOPE_REMOTE=off` disables the external API (offline dev / tests);
`MYMEMORY_EMAIL` raises MyMemory's free translation quota from ~5k to ~50k
chars/day (recommended — a full day of 12 signs needs ~10k); and
`HOROSCOPE_API_URL` / `TRANSLATE_API_URL` override the endpoints.

### Docker (full stack)

```bash
docker compose up --build
# Frontend → http://localhost:8080 (nginx proxies /api)
# API      → http://localhost:3000
```

## Configuring Auth0

1. At [manage.auth0.com](https://manage.auth0.com), create an **Application →
   Single Page Application**. Under *Allowed Callback URLs*, *Logout URLs*
   and *Web Origins*, add `http://localhost:5173` (and the production URL).
2. Create an **API** (Applications → APIs) and note the *Identifier* — it is
   the `AUDIENCE`. Prefer a URN identifier (e.g. `urn:amor-astral:api`):
   `https://` identifiers on domains you don't own can be registered but then
   rejected at `/authorize` with a misleading *"Service not found"*. If the
   tenant defaults to per-app authorization, also enable **User-delegated
   Access** for the SPA under the API's *Application Access* tab.
3. Fill in the envs:

```bash
# .env (frontend — see .env.example)
VITE_AUTH0_DOMAIN=your-tenant.us.auth0.com
VITE_AUTH0_CLIENT_ID=xxxxxxxx
VITE_AUTH0_AUDIENCE=https://api.amorastral.com

# server/.env (backend — see server/.env.example)
AUTH0_DOMAIN=your-tenant.us.auth0.com
AUTH0_AUDIENCE=https://api.amorastral.com
```

The backend validates the JWT via JWKS (`express-oauth2-jwt-bearer`); the
token's `sub` identifies the user (`User.sub`).

## Tests

```bash
cd server
npm test         # node --test — unit (zodiac/compatibility/horoscope)
                 # + API (supertest against in-memory MongoDB)

# frontend (at the repo root)
npm test         # node --test — unit (constellation geometry)
```

Set `MONGO_TEST_URI` to run the API tests against an existing MongoDB instead
of `mongodb-memory-server`.

## Structure

```
src/                  # frontend (Vite + React)
  api/                # API layer (fetch + Auth0 token)
  auth/               # AuthProvider (Auth0 ⇄ demo mode)
  components/         # Navbar, HoroscopeCard, DailyReveal, ConstellationMap...
  pages/              # Entrar, Cadastro, Hoje, Perfil, Mensagens, Conversa
  utils/              # zodiac (mirrored in server), dates, constellation geometry
  data/quiz.js        # the 8 quiz questions
server/
  src/models/         # User, Reading (daily reading), Horoscope, Message
  src/routes/         # /api/users, /api/daily, /api/messages
  src/utils/          # zodiac, compatibility, horoscope, geo, closeness, identity
  src/seed.js         # demo profiles
  src/fetchHoroscopes.js  # warm today's 12 messages (daily cron)
  test/               # node --test + supertest (external APIs stubbed)
```

## API

All routes require authentication (Auth0 Bearer JWT, or `x-demo-sub` in demo
mode).

| Method | Route                 | Description                                  |
| ------ | --------------------- | -------------------------------------------- |
| GET    | `/api/users/me`       | Own profile incl. photos (404 → onboarding)  |
| PUT    | `/api/users/me`       | Create/update profile (+ `maxDistanceKm`)    |
| POST   | `/api/users/me/photos`| Add profile photo (data URL, max 3)          |
| DELETE | `/api/users/me/photos/:i` | Remove photo by index                    |
| GET    | `/api/users/:id`      | Public profile + affinity % + distance + gated photos |
| POST   | `/api/users/:id/report` | Report a user (`reason` required)          |
| GET    | `/api/daily`          | Daily horoscope (+ like count) + 5 matches   |
| POST   | `/api/daily/like`     | Like/unlike today's horoscope → `{liked, likes}` |
| GET    | `/api/messages`       | `{max, conversations}` — list + slot cap     |
| GET    | `/api/messages/:id`   | Thread with one person                       |
| POST   | `/api/messages/:id`   | Send message (400 when starting past the cap)|
