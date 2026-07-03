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
- **Daily reading**: horoscope of the day (deterministic per sign + date) and
  5 matches revealed per day, cached in MongoDB — the reading is stable all
  day and changes at midnight.
- **Matching**: 45% astrological affinity (fire/earth/air/water elements) +
  55% quiz answer similarity.
- **Interactive constellation**: the day's matches as stars around you;
  brightness = compatibility, distance = relative affinity of the day (the
  best match sits closest). List and map highlight each other.
- **Like & break the ice**: like the daily horoscope or send it as a first
  message to a match.
- **Messages**: 1:1 conversations persisted in MongoDB.
- **Responsive**: single column + tab bar on mobile, two columns with a fixed
  sky on desktop (900px breakpoint).

## Running locally

Requirements: Node 20+, local MongoDB (or Docker).

```bash
# 1. Backend
cd server
npm install
npm run seed     # loads 16 demo profiles (subs "seed|*")
npm run dev      # API at http://localhost:3000

# 2. Frontend (at the repo root)
npm install
npm run dev      # http://localhost:5173 — /api is proxied to :3000
```

Without `AUTH0_*` in the environment, the backend accepts the identity via the
`x-demo-sub` header and the frontend shows a demo login — useful for
developing without an Auth0 tenant. **Never use demo mode in production.**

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
   the `AUDIENCE`.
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
  src/models/         # User, Reading (daily reading), Message
  src/routes/         # /api/users, /api/daily, /api/messages
  src/utils/          # zodiac, compatibility, horoscope (source of truth)
  src/seed.js         # demo profiles
  test/               # node --test + supertest
```

## API

All routes require authentication (Auth0 Bearer JWT, or `x-demo-sub` in demo
mode).

| Method | Route                 | Description                                  |
| ------ | --------------------- | -------------------------------------------- |
| GET    | `/api/users/me`       | Own profile (404 → do onboarding)            |
| PUT    | `/api/users/me`       | Create/update profile + quiz answers         |
| GET    | `/api/users/:id`      | Public profile + affinity %                  |
| GET    | `/api/daily`          | Daily horoscope + 5 revealed matches         |
| POST   | `/api/daily/like`     | Like/unlike today's horoscope                |
| GET    | `/api/messages`       | Conversation list                            |
| GET    | `/api/messages/:id`   | Thread with one person                       |
| POST   | `/api/messages/:id`   | Send message (`isOpener` = horoscope)        |
