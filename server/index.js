import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'

import { db } from './db.js'
import { fetchTracksForEmotion, searchTracks, EMOTION_TAG_MAP } from './jamendo.js'
import { fetchITunesTracksForEmotion, searchITunes } from './itunes.js'

const app = express()
const PORT = process.env.PORT || 8080
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production'

app.use(cors())
app.use(express.json({ limit: '2mb' }))

// ── In-memory cache for music results (avoid hammering Jamendo/iTunes) ──────
const musicCache = new Map()   // key: `${source}:${emotion}` -> { data, expiresAt }
const CACHE_TTL_MS = 10 * 60 * 1000   // 10 minutes

function getCached(key) {
  const hit = musicCache.get(key)
  if (hit && hit.expiresAt > Date.now()) return hit.data
  return null
}
function setCached(key, data) {
  musicCache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS })
}

// ── Auth middleware ──────────────────────────────────────────────────────────
function authRequired(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) return res.status(401).json({ message: 'Missing Authorization header' })
  try {
    req.user = jwt.verify(token, JWT_SECRET)
    next()
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' })
  }
}

// ════════════════════════════════════════════════════════════════════════════
// AUTH ROUTES — real bcrypt hashing, real JWT, real JSON-file persistence
// ════════════════════════════════════════════════════════════════════════════

app.post('/api/auth/register', async (req, res) => {
  const { username, email, password, displayName } = req.body || {}
  if (!username || !email || !password) {
    return res.status(400).json({ message: 'username, email, and password are required' })
  }
  const users = db.users.all()
  if (users.some(u => u.username === username)) {
    return res.status(409).json({ message: 'Username already taken' })
  }
  if (users.some(u => u.email === email)) {
    return res.status(409).json({ message: 'Email already registered' })
  }

  const passwordHash = await bcrypt.hash(password, 10)
  const user = {
    id: crypto.randomUUID(),
    username,
    email,
    passwordHash,
    displayName: displayName || username,
    plan: 'FREE',
    createdAt: new Date().toISOString(),
  }
  users.push(user)
  db.users.save(users)

  const accessToken = jwt.sign({ sub: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' })
  res.json({ accessToken, refreshToken: accessToken, username: user.username, displayName: user.displayName, plan: user.plan })
})

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body || {}
  if (!username || !password) return res.status(400).json({ message: 'username and password are required' })

  const users = db.users.all()
  const user = users.find(u => u.username === username)
  if (!user) return res.status(401).json({ message: 'Invalid username or password' })

  const valid = await bcrypt.compare(password, user.passwordHash)
  if (!valid) return res.status(401).json({ message: 'Invalid username or password' })

  const accessToken = jwt.sign({ sub: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' })
  res.json({ accessToken, refreshToken: accessToken, username: user.username, displayName: user.displayName, plan: user.plan })
})

// ════════════════════════════════════════════════════════════════════════════
// MUSIC ROUTES — real Jamendo tracks, real iTunes fallback, real caching
// ════════════════════════════════════════════════════════════════════════════

/**
 * GET /api/music/recommend?emotion=sad&limit=8
 * Returns REAL streamable songs for the given emotion.
 * Tries Jamendo first (full CC tracks); falls back to iTunes previews
 * if Jamendo errors or returns nothing. Never returns hardcoded songs.
 */
app.get('/api/music/recommend', async (req, res) => {
  const emotion = (req.query.emotion || 'neutral').toLowerCase()
  const limit = Math.min(Number(req.query.limit) || 8, 20)

  if (!EMOTION_TAG_MAP[emotion]) {
    return res.status(400).json({ message: `Unknown emotion '${emotion}'`, validEmotions: Object.keys(EMOTION_TAG_MAP) })
  }

  const cacheKey = `recommend:${emotion}:${limit}`
  const cached = getCached(cacheKey)
  if (cached) return res.json({ songs: cached, source: cached[0]?.source, cached: true })

  try {
    const songs = await fetchTracksForEmotion(emotion, limit)
    if (songs.length === 0) throw new Error('Jamendo returned zero tracks')
    setCached(cacheKey, songs)
    return res.json({ songs, source: 'jamendo', cached: false })
  } catch (jamendoErr) {
    console.warn(`[music] Jamendo failed for "${emotion}": ${jamendoErr.message}. Falling back to iTunes.`)
    try {
      const songs = await fetchITunesTracksForEmotion(emotion, limit)
      setCached(cacheKey, songs)
      return res.json({ songs, source: 'itunes', cached: false, fallbackReason: jamendoErr.message })
    } catch (itunesErr) {
      console.error(`[music] Both providers failed for "${emotion}":`, itunesErr.message)
      return res.status(503).json({
        message: 'Music providers are temporarily unavailable',
        jamendoError: jamendoErr.message,
        itunesError: itunesErr.message,
      })
    }
  }
})

/**
 * GET /api/music/search?q=...
 * Real free-text search across Jamendo, falling back to iTunes.
 */
app.get('/api/music/search', async (req, res) => {
  const q = (req.query.q || '').trim()
  if (!q) return res.status(400).json({ message: 'Query param "q" is required' })

  try {
    const songs = await searchTracks(q, 15)
    return res.json({ songs, source: 'jamendo' })
  } catch (err) {
    console.warn(`[search] Jamendo failed: ${err.message}. Falling back to iTunes.`)
    try {
      const songs = await searchITunes(q, 15)
      return res.json({ songs, source: 'itunes' })
    } catch (err2) {
      return res.status(503).json({ message: 'Search providers unavailable', error: err2.message })
    }
  }
})

// ── Favorites — real per-user persistence ────────────────────────────────────
app.post('/api/music/favorite/:songId', authRequired, (req, res) => {
  const { songId } = req.params
  const favorites = db.favorites.all()
  const existing = favorites.find(f => f.userId === req.user.sub && f.songId === songId)

  if (existing) {
    const remaining = favorites.filter(f => f !== existing)
    db.favorites.save(remaining)
    return res.json({ liked: false, songId })
  } else {
    favorites.push({ userId: req.user.sub, songId, addedAt: new Date().toISOString() })
    db.favorites.save(favorites)
    return res.json({ liked: true, songId })
  }
})

app.get('/api/music/favorites', authRequired, (req, res) => {
  const favorites = db.favorites.all().filter(f => f.userId === req.user.sub)
  res.json({ songIds: favorites.map(f => f.songId) })
})

// ── Listening history — real per-user persistence ────────────────────────────
app.post('/api/music/played', authRequired, (req, res) => {
  const { songId, title, artist, emotion } = req.body || {}
  if (!songId) return res.status(400).json({ message: 'songId is required' })

  const history = db.history.all()
  history.unshift({
    userId: req.user.sub,
    songId, title, artist, emotion,
    playedAt: new Date().toISOString(),
  })
  db.history.save(history.slice(0, 5000))   // cap file growth
  res.json({ recorded: true })
})

app.get('/api/music/history', authRequired, (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 100)
  const history = db.history.all()
    .filter(h => h.userId === req.user.sub)
    .slice(0, limit)
  res.json({ history })
})

// ════════════════════════════════════════════════════════════════════════════
// EMOTION ROUTES — real per-user detection history + analytics computed from it
// ════════════════════════════════════════════════════════════════════════════

app.post('/api/emotion/detect', authRequired, (req, res) => {
  const { emotion, confidence, breakdown } = req.body || {}
  if (!emotion || typeof confidence !== 'number') {
    return res.status(400).json({ message: 'emotion (string) and confidence (number) are required' })
  }

  const detections = db.detections.all()
  detections.unshift({
    userId: req.user.sub,
    emotion, confidence, breakdown: breakdown || {},
    detectedAt: new Date().toISOString(),
  })
  db.detections.save(detections.slice(0, 10000))
  res.json({ recorded: true })
})

app.get('/api/emotion/history', authRequired, (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 200)
  const detections = db.detections.all()
    .filter(d => d.userId === req.user.sub)
    .slice(0, limit)
  res.json({ detections })
})

/**
 * GET /api/emotion/analytics
 * Computes REAL aggregates from the user's actual stored detections —
 * no synthetic chart data. If the user hasn't detected anything yet,
 * every field is honestly zero/empty.
 */
app.get('/api/emotion/analytics', authRequired, (req, res) => {
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
  const all = db.detections.all().filter(d => d.userId === req.user.sub)
  const recent = all.filter(d => new Date(d.detectedAt).getTime() >= sevenDaysAgo)

  const distribution = {}
  for (const d of recent) distribution[d.emotion] = (distribution[d.emotion] || 0) + 1

  const topEmotion = Object.entries(distribution).sort((a, b) => b[1] - a[1])[0]?.[0] || null

  // Real day-of-week bucket counts from actual timestamps (last 7 days)
  const dayBuckets = [0, 0, 0, 0, 0, 0, 0]   // Sun..Sat
  for (const d of recent) dayBuckets[new Date(d.detectedAt).getDay()]++

  res.json({
    totalDetections: all.length,
    last7Days: recent.length,
    topEmotion,
    distribution,
    dayBuckets,
  })
})

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    jamendoConfigured: Boolean(process.env.JAMENDO_CLIENT_ID),
    time: new Date().toISOString(),
  })
})

app.listen(PORT, () => {
  console.log(`EmotionTunes server listening on http://localhost:${PORT}`)
  if (!process.env.JAMENDO_CLIENT_ID) {
    console.warn('⚠ Using Jamendo TEST client_id — set JAMENDO_CLIENT_ID in .env for production')
  }
})
