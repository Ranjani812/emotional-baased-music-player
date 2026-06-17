/**
 * musicData.ts — Emotion DISPLAY configuration only.
 *
 * IMPORTANT: This file intentionally contains ZERO song data.
 * Every song the app plays comes from a real network call to:
 *   GET /api/music/recommend?emotion=<emotion>
 * which the backend serves from the Jamendo API (Creative Commons full
 * tracks) with an iTunes Search API fallback. See backend/jamendo.js and
 * backend/itunes.js for the real integration and backend/README.md for
 * how to obtain a free Jamendo client_id.
 *
 * The only thing defined here is how each emotion LOOKS in the UI
 * (emoji/color/label) — never what plays.
 */
import { Emotion } from '@/store/useStore'

export const EMOTION_CONFIG: Record<string, {
  emoji: string; color: string; label: string; description: string
}> = {
  happy:     { emoji: '😊', color: '#facc15', label: 'Happy',     description: 'Upbeat, feel-good tracks'        },
  sad:       { emoji: '😢', color: '#60a5fa', label: 'Sad',       description: 'Emotional, melancholic music'     },
  angry:     { emoji: '😤', color: '#f87171', label: 'Angry',     description: 'Heavy, intense, powerful sounds'  },
  calm:      { emoji: '😌', color: '#86efac', label: 'Calm',      description: 'Relaxing, meditative melodies'    },
  excited:   { emoji: '🤩', color: '#c084fc', label: 'Excited',   description: 'Energetic, upbeat party tracks'   },
  romantic:  { emoji: '🥰', color: '#f9a8d4', label: 'Romantic',  description: 'Love songs and tender melodies'   },
  neutral:   { emoji: '😐', color: '#94a3b8', label: 'Neutral',   description: 'Soft background music'           },
  surprised: { emoji: '😲', color: '#fbbf24', label: 'Surprised', description: 'Fun, groovy, unexpected sounds'   },
  fearful:   { emoji: '😨', color: '#a78bfa', label: 'Fearful',   description: 'Dark, atmospheric soundscapes'    },
  disgusted: { emoji: '🤢', color: '#4ade80', label: 'Disgusted', description: 'Heavy, dramatic, cathartic music' },
}

export const ALL_EMOTIONS: Emotion[] = Object.keys(EMOTION_CONFIG) as Emotion[]
