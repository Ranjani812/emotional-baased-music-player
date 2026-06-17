/**
 * itunes.js — Fallback music source via Apple's public iTunes Search API.
 *
 * Docs: https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/iTuneSearchAPI/
 * No API key required, no signup. Returns metadata + a real 30-second
 * `previewUrl` MP3/AAC stream for almost every commercial track ever released.
 *
 * Used only when Jamendo has no results for a mood/tag (rare) or is down,
 * so the app never shows literally zero songs for a detected emotion.
 */

const ITUNES_BASE = 'https://itunes.apple.com/search'

// Real search terms per emotion — chosen to bias iTunes' search ranking
// toward genuinely matching commercial tracks (this is a search query,
// not song data — the actual songs returned are whatever iTunes ranks top).
const EMOTION_SEARCH_TERMS = {
  happy:     'happy upbeat pop',
  sad:       'sad acoustic ballad',
  angry:     'angry rock metal',
  calm:      'calm ambient relaxing',
  excited:   'energetic edm dance',
  romantic:  'romantic love song',
  neutral:   'chill mixed hits',
  surprised: 'upbeat fun pop',
  fearful:   'dark ambient soundtrack',
  disgusted: 'intense alternative',
}

export async function fetchITunesTracksForEmotion(emotion, limit = 8) {
  const fetch = (await import('node-fetch')).default
  const term = EMOTION_SEARCH_TERMS[emotion] || EMOTION_SEARCH_TERMS.neutral

  const params = new URLSearchParams({
    term,
    media: 'music',
    limit: String(limit),
  })

  const res = await fetch(`${ITUNES_BASE}?${params.toString()}`, { timeout: 10000 })
  if (!res.ok) throw new Error(`iTunes API responded ${res.status}`)

  const json = await res.json()
  return (json.results || [])
    .filter(t => t.previewUrl)   // only tracks with a real playable preview
    .map(normalizeITunesTrack(emotion))
}

export async function searchITunes(query, limit = 15) {
  const fetch = (await import('node-fetch')).default
  const params = new URLSearchParams({ term: query, media: 'music', limit: String(limit) })
  const res = await fetch(`${ITUNES_BASE}?${params.toString()}`, { timeout: 10000 })
  if (!res.ok) throw new Error(`iTunes API responded ${res.status}`)
  const json = await res.json()
  return (json.results || [])
    .filter(t => t.previewUrl)
    .map(normalizeITunesTrack('neutral'))
}

function normalizeITunesTrack(emotion) {
  return (t) => ({
    id: `itunes-${t.trackId}`,
    title: t.trackName,
    artist: t.artistName,
    album: t.collectionName || null,
    durationSec: Math.round((t.trackTimeMillis || 30000) / 1000),
    audioUrl: t.previewUrl,        // real 30s AAC/MP3 preview from Apple's CDN
    coverUrl: t.artworkUrl100 ? t.artworkUrl100.replace('100x100', '600x600') : null,
    emotion,
    source: 'itunes',
    license: null,                  // commercial track — preview only, not CC
    isPreview: true,                // frontend should label this "30s preview"
  })
}
