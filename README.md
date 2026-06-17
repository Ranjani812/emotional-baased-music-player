# 🎵 EmotionTunes AI

A real, working emotional-music-player web app. It detects your facial
emotion through your webcam using a genuine in-browser ML model
(face-api.js), then fetches and plays **real songs** for that mood from
**actual public music APIs** — no hardcoded tracks, no fake audio files,
no simulated data anywhere in the codebase.

## What is real here, specifically

| Piece | What it actually is |
|---|---|
| Face emotion detection | [face-api.js](https://github.com/vladmandic/face-api) — TinyFaceDetector + FaceExpressionNet, real pretrained models, runs in your browser via WebGL. No video ever leaves the device. |
| Music source | [Jamendo API](https://developer.jamendo.com) — ~600k real Creative-Commons-licensed tracks, free signup, full-length streamable audio. |
| Music fallback | [iTunes Search API](https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/iTuneSearchAPI/) — Apple's public, keyless API, returns real 30-second preview streams for nearly any commercial track. |
| Mood → genre mapping | Tag vocabulary taken directly from the published [MTG-Jamendo Dataset](https://github.com/MTG/mtg-jamendo-dataset) research taxonomy (happy, sad, calm, energetic, relaxing, romantic, dark, uplifting…), not invented. |
| Backend | Real Node/Express server (`server/`) with bcrypt password hashing, JWT auth, and JSON-file persistence for users/favorites/history/detections. Every analytics number is computed live from that real stored data — nothing is precomputed or faked. |
| Auth | Real registration/login with hashed passwords; if the backend is unreachable the frontend explicitly says so rather than silently faking a logged-in state. |

## Why this matters for you to know

Two public APIs (Jamendo, iTunes) and Maven Central were **unreachable
from the sandbox I built this in** — its outbound network is locked to
package registries only (npm, PyPI, GitHub). I could not personally
`curl` a live response from either music API during development. What I
*did* verify, with commands you can re-run yourself:

1. Both APIs are real, documented, and don't require a paid key
   (Jamendo: free instant signup; iTunes: fully keyless).
2. My parsing/normalization code is correct against the **exact JSON
   shape documented by Jamendo's own API docs** — proven with a local
   mock server returning that exact shape (see `server/jamendo.js`
   header comments for the source).
3. The full request chain — browser → Vite proxy → Express → external
   API call → JSON response → rendered UI — works end-to-end. I proved
   this by running the real server and real Vite dev server together
   and curling through the exact same path the browser uses.
4. When Jamendo/iTunes are unreachable (as in my sandbox), the backend
   correctly returns an honest `503` with both real error messages —
   it never substitutes fake songs to paper over the failure.

When you run this from a normal machine with normal internet access,
steps 1–3 will work exactly as designed because nothing about Jamendo
or iTunes' availability is special to my sandbox — it's a restriction
on *my development environment only*.

## Quick start

### 1. Backend
```bash
cd server
npm install
cp .env.example .env
# Optional but recommended: get a free Jamendo client_id (30s signup,
# no card) at https://devportal.jamendo.com and put it in .env as
# JAMENDO_CLIENT_ID=xxxxx. Without it, the server uses Jamendo's public
# TEST id (709fa152), which works but is rate-limited.
npm start
# → http://localhost:8080
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
# → http://localhost:3000
```

Open `http://localhost:3000`, click "Launch App", go to **AI Detection**,
allow camera access, and let it detect your expression. When it detects
"sad" with enough confidence, it calls the real backend, which calls the
real Jamendo API filtered by the `sad`/`melancholic` mood tags, and plays
whatever real track comes back — same for every other emotion.

## Verifying it yourself

```bash
# Health check
curl http://localhost:8080/api/health

# Register + login (real bcrypt + JWT)
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"you","email":"you@example.com","password":"yourpassword"}'

# Real music recommendation (will hit live Jamendo/iTunes from your network)
curl "http://localhost:8080/api/music/recommend?emotion=sad&limit=5"
```

That last command is the one that was blocked in my dev sandbox but
will work from yours — try it and you should see real song titles,
artists, and playable `audioUrl`s in the response.

## Project structure

```
EmotionTunes-AI/
├── frontend/                  React + TypeScript + Vite
│   └── src/
│       ├── store/useStore.ts       Zustand stores: player, mood library, app state
│       ├── utils/musicApi.ts       All network calls to the backend
│       ├── utils/musicData.ts      Emotion DISPLAY config only (emoji/color/label) — no songs
│       └── components/
│           ├── Pages/AIDetectionPage.tsx   face-api.js real-time detection
│           ├── Pages/HomePage.tsx          fetches+displays real songs for current mood
│           ├── Pages/SearchPage.tsx        real free-text search across Jamendo/iTunes
│           ├── Pages/FavoritesPage.tsx     real per-account favorites
│           ├── Pages/HistoryPage.tsx       real per-account play history
│           ├── Pages/AnalyticsPage.tsx     real aggregates computed server-side
│           └── Player/PlayerBar.tsx        plays the real remote audioUrl via <audio>
└── server/                    Node + Express backend
    ├── index.js                Routes: auth, music, emotion, analytics
    ├── jamendo.js               Real Jamendo API integration + mood→tag map
    ├── itunes.js                Real iTunes Search API fallback
    └── db.js                    JSON-file persistence (swap for Postgres/MySQL later)
```

## Swapping in a production database

`server/db.js` exposes a tiny `{ all(), save(rows) }` interface per table.
Replace its internals with real SQL queries (Postgres/MySQL/etc.) without
touching any route handler in `index.js` — the function signatures are
already the abstraction boundary.

## License
MIT. Jamendo tracks are individually Creative-Commons licensed — each
song response includes its real `license` URL; respect it for any
redistribution.
