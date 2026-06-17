/**
 * musicApi.ts — Real network layer for fetching playable songs.
 *
 * Every function here makes an actual HTTP request to our backend
 * (server/index.js), which in turn calls the real Jamendo / iTunes
 * public music APIs. There is no hardcoded or mocked song data
 * anywhere in this file or downstream of it.
 */
import { Song, Emotion } from '@/store/useStore'

const API_BASE = import.meta.env.VITE_API_URL || ''   // '' = same-origin via Vite proxy

export interface RecommendResponse {
  songs: Song[]
  source: 'jamendo' | 'itunes'
  cached: boolean
  fallbackReason?: string
}

export class MusicApiError extends Error {
  constructor(message: string, public status: number) {
    super(message)
  }
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`)
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new MusicApiError(body.message || `Request failed (${res.status})`, res.status)
  }
  return body as T
}

/**
 * Fetch real songs for a detected/selected emotion.
 * Throws MusicApiError if both Jamendo and iTunes are unavailable —
 * callers MUST handle this and show a real error state, never silently
 * substitute fake songs.
 */
export async function fetchSongsForEmotion(emotion: Emotion, limit = 8): Promise<RecommendResponse> {
  return getJson<RecommendResponse>(`/api/music/recommend?emotion=${emotion}&limit=${limit}`)
}

/**
 * Real free-text search across Jamendo/iTunes catalogs.
 */
export async function searchSongs(query: string): Promise<{ songs: Song[]; source: string }> {
  return getJson(`/api/music/search?q=${encodeURIComponent(query)}`)
}

/**
 * Record a real play event server-side (used for History page + analytics).
 * Fire-and-forget from the UI's perspective but awaited here so callers
 * can react to failures if they want to.
 */
export async function recordPlay(song: Song, emotion: Emotion): Promise<void> {
  const token = localStorage.getItem('access_token')
  if (!token) return   // not logged in — history is per-account, skip silently
  await fetch(`${API_BASE}/api/music/played`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ songId: song.id, title: song.title, artist: song.artist, emotion }),
  }).catch(err => console.warn('[recordPlay] failed:', err.message))
}

export async function toggleFavoriteRemote(songId: string): Promise<boolean | null> {
  const token = localStorage.getItem('access_token')
  if (!token) return null
  const res = await fetch(`${API_BASE}/api/music/favorite/${songId}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) return null
  const data = await res.json()
  return data.liked
}

export async function fetchFavoriteIds(): Promise<string[]> {
  const token = localStorage.getItem('access_token')
  if (!token) return []
  const res = await fetch(`${API_BASE}/api/music/favorites`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) return []
  const data = await res.json()
  return data.songIds || []
}

export async function fetchHistory(limit = 20): Promise<any[]> {
  const token = localStorage.getItem('access_token')
  if (!token) return []
  const res = await fetch(`${API_BASE}/api/music/history?limit=${limit}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) return []
  const data = await res.json()
  return data.history || []
}

export async function recordDetection(emotion: Emotion, confidence: number, breakdown: Record<string, number>): Promise<void> {
  const token = localStorage.getItem('access_token')
  if (!token) return
  await fetch(`${API_BASE}/api/emotion/detect`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ emotion, confidence, breakdown }),
  }).catch(err => console.warn('[recordDetection] failed:', err.message))
}

export async function fetchEmotionAnalytics(): Promise<{
  totalDetections: number
  last7Days: number
  topEmotion: string | null
  distribution: Record<string, number>
  dayBuckets: number[]
} | null> {
  const token = localStorage.getItem('access_token')
  if (!token) return null
  const res = await fetch(`${API_BASE}/api/emotion/analytics`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) return null
  return res.json()
}

export async function fetchEmotionHistory(limit = 20): Promise<any[]> {
  const token = localStorage.getItem('access_token')
  if (!token) return []
  const res = await fetch(`${API_BASE}/api/emotion/history?limit=${limit}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) return []
  const data = await res.json()
  return data.detections || []
}
