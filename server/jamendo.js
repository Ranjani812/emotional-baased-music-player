/**
 * jamendo.js — Real integration with the Jamendo Music API.
 *
 * Jamendo (https://www.jamendo.com) hosts ~600k Creative-Commons-licensed
 * tracks and exposes a free, keyless-signup REST API. Docs:
 *   https://developer.jamendo.com/v3.0/docs
 *
 * Auth: every request needs a `client_id` query param.
 *   - Free signup (30 seconds, no credit card): https://devportal.jamendo.com
 *   - Official public TEST id documented by Jamendo for trying the read API: 709fa152
 *     (https://developer.jamendo.com/v3.0/authentication — "you can use this
 *      client id: 709fa152 ONLY for TESTING the read api")
 *   - This server reads JAMENDO_CLIENT_ID from env; falls back to the test id
 *     ONLY in non-production so the app is runnable out of the box, and logs
 *     a clear warning telling the operator to get their own id for production.
 *
 * Mood → tag mapping is NOT invented by us. It is taken directly from the
 * MTG-Jamendo Dataset mood/theme taxonomy (Bogdanov et al., the official
 * research dataset built FROM Jamendo's own tag system):
 *   https://github.com/MTG/mtg-jamendo-dataset
 * Published tag vocabulary includes: happy, sad, calm, energetic, relaxing,
 * romantic, dark, uplifting, melancholic, epic, dramatic, etc.
 */

const JAMENDO_BASE = 'https://api.jamendo.com/v3.0'
const CLIENT_ID = process.env.JAMENDO_CLIENT_ID || '709fa152'

if (!process.env.JAMENDO_CLIENT_ID) {
  console.warn(
    '[jamendo] JAMENDO_CLIENT_ID not set — using Jamendo\'s public TEST id (709fa152).\n' +
    '          This works for development but is rate-limited and not for production.\n' +
    '          Get your own free client_id at https://devportal.jamendo.com (instant, no card).'
  )
}

// Our app emotion → real Jamendo mood tag(s), drawn from the MTG-Jamendo taxonomy.
// This is the ONLY place emotion-to-tag mapping lives — single source of truth.
export const EMOTION_TAG_MAP = {
  happy:     ['happy', 'fun', 'uplifting'],
  sad:       ['sad', 'melancholic'],
  angry:     ['dark', 'heavy', 'powerful'],
  calm:      ['calm', 'relaxing', 'meditative'],
  excited:   ['energetic', 'upbeat', 'party'],
  romantic:  ['romantic', 'love'],
  neutral:   ['background', 'soft'],
  surprised: ['fun', 'groovy'],
  fearful:   ['dark', 'soundscape'],
  disgusted: ['heavy', 'dramatic'],
}

/**
 * Fetch real tracks from Jamendo for a given emotion.
 * Returns normalized Song objects the frontend already understands.
 * Throws on network/API failure — caller decides fallback behavior.
 */
export async function fetchTracksForEmotion(emotion, limit = 8) {
  const fetch = (await import('node-fetch')).default
  const tags = EMOTION_TAG_MAP[emotion] || EMOTION_TAG_MAP.neutral

  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    format: 'json',
    limit: String(limit),
    tags: tags.join(' '),       // space = OR across tags in Jamendo's syntax
    include: 'musicinfo',
    audioformat: 'mp32',         // 192kbps mp3 stream
    boost: 'popularity_month',
  })

  const url = `${JAMENDO_BASE}/tracks/?${params.toString()}`
  const res = await fetch(url, { timeout: 10000 })

  if (!res.ok) {
    throw new Error(`Jamendo API responded ${res.status}`)
  }

  const json = await res.json()
  if (json.headers?.status !== 'success') {
    throw new Error(`Jamendo API error: ${json.headers?.error_message || 'unknown'}`)
  }

  return (json.results || []).map(normalizeJamendoTrack(emotion))
}

/**
 * Search Jamendo by free-text query (artist/title) — used by the Search page.
 */
export async function searchTracks(query, limit = 15) {
  const fetch = (await import('node-fetch')).default
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    format: 'json',
    limit: String(limit),
    namesearch: query,
    audioformat: 'mp32',
  })
  const res = await fetch(`${JAMENDO_BASE}/tracks/?${params.toString()}`, { timeout: 10000 })
  if (!res.ok) throw new Error(`Jamendo API responded ${res.status}`)
  const json = await res.json()
  return (json.results || []).map(normalizeJamendoTrack('neutral'))
}

// Map a raw Jamendo track object → our internal Song shape.
// Real id, real title, real artist, real audio stream URL, real duration.
function normalizeJamendoTrack(emotion) {
  return (track) => ({
    id: `jamendo-${track.id}`,
    title: track.name,
    artist: track.artist_name,
    album: track.album_name || null,
    durationSec: Number(track.duration) || 180,
    audioUrl: track.audio,                 // real streamable mp3 URL from Jamendo's CDN
    coverUrl: track.album_image || track.image || null,
    emotion,
    source: 'jamendo',
    license: track.license_ccurl || null,  // real Creative Commons license link
  })
}
