import { create } from 'zustand'
import { fetchSongsForEmotion, recordPlay, recordDetection } from '@/utils/musicApi'

// ─── Types ────────────────────────────────────────────────────────────────────
export type Emotion =
  | 'happy' | 'sad' | 'angry' | 'calm' | 'excited'
  | 'romantic' | 'neutral' | 'surprised' | 'fearful' | 'disgusted'

export interface Song {
  id: string                 // real remote id, e.g. "jamendo-391002" or "itunes-1440857781"
  title: string
  artist: string
  album?: string | null
  durationSec: number
  audioUrl: string            // real streamable URL from Jamendo or iTunes
  coverUrl?: string | null
  emotion: Emotion
  source: 'jamendo' | 'itunes'
  license?: string | null
  isPreview?: boolean          // true for iTunes 30s previews
}

export interface EmotionResult {
  emotion: Emotion
  confidence: number
  breakdown: Record<string, number>
  timestamp: string
}

export interface User {
  username: string
  displayName: string
  plan: string
}

// ─── Singleton audio element ─────────────────────────────────────────────────
const _audio = new Audio()
_audio.preload = 'auto'
export const getAudio = () => _audio

// ─── Player Store ─────────────────────────────────────────────────────────────
interface PlayerState {
  currentSong: Song | null
  playlist:    Song[]
  currentIdx:  number
  isPlaying:   boolean
  isShuffle:   boolean
  isRepeat:    boolean
  volume:      number
  progressSec: number
  progressPct: number
  audioDur:    number
  isLoading:   boolean
  audioError:  string | null
  favorites:   Set<string>

  playSong:      (song: Song, playlist?: Song[], idx?: number, emotionContext?: Emotion) => void
  togglePlay:    () => void
  nextSong:      () => void
  prevSong:      () => void
  toggleShuffle: () => void
  toggleRepeat:  () => void
  setVolume:     (v: number) => void
  seekTo:        (pct: number) => void
  toggleFavorite:(id: string) => void
  setFavorites:  (ids: string[]) => void
  _setProgress:  (sec: number, pct: number) => void
  _setDuration:  (dur: number) => void
  _setLoading:   (v: boolean) => void
  _setError:     (e: string | null) => void
  _onEnded:      () => void
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentSong: null,
  playlist:    [],
  currentIdx:  0,
  isPlaying:   false,
  isShuffle:   false,
  isRepeat:    false,
  volume:      80,
  progressSec: 0,
  progressPct: 0,
  audioDur:    0,
  isLoading:   false,
  audioError:  null,
  favorites:   new Set(),

  playSong: (song, playlist = [], idx = 0, emotionContext) => {
    const audio = getAudio()
    audio.pause()

    set({
      currentSong: song,
      playlist: playlist.length ? playlist : [song],
      currentIdx: idx,
      isPlaying: false,
      progressSec: 0,
      progressPct: 0,
      audioDur: song.durationSec,
      isLoading: true,
      audioError: null,
    })

    audio.volume = get().volume / 100
    audio.loop   = get().isRepeat
    audio.src    = song.audioUrl   // real remote stream URL — Jamendo CDN or Apple CDN
    audio.load()
    audio.play()
      .then(() => set({ isPlaying: true, isLoading: false }))
      .catch(err => {
        console.error('[Audio] play() failed:', err)
        set({ isLoading: false, isPlaying: false, audioError: 'Stream unavailable — try another song' })
      })

    // Fire real history-tracking call to backend (no-op silently if logged out)
    recordPlay(song, emotionContext ?? song.emotion)
  },

  togglePlay: () => {
    const audio = getAudio()
    const state = get()
    if (!state.currentSong) return
    if (state.isPlaying) {
      audio.pause()
      set({ isPlaying: false })
    } else {
      audio.play().then(() => set({ isPlaying: true })).catch(err => set({ audioError: String(err) }))
    }
  },

  nextSong: () => {
    const { playlist, currentIdx, isShuffle } = get()
    if (!playlist.length) return
    const next = isShuffle ? Math.floor(Math.random() * playlist.length) : (currentIdx + 1) % playlist.length
    get().playSong(playlist[next], playlist, next)
  },

  prevSong: () => {
    const { playlist, currentIdx } = get()
    const audio = getAudio()
    if (audio.currentTime > 3) { audio.currentTime = 0; return }
    if (!playlist.length) return
    const prev = (currentIdx - 1 + playlist.length) % playlist.length
    get().playSong(playlist[prev], playlist, prev)
  },

  toggleShuffle: () => set(s => ({ isShuffle: !s.isShuffle })),
  toggleRepeat: () => {
    const next = !get().isRepeat
    getAudio().loop = next
    set({ isRepeat: next })
  },
  setVolume: (v) => { getAudio().volume = v / 100; set({ volume: v }) },
  seekTo: (pct) => {
    const audio = getAudio()
    const dur = audio.duration
    if (dur && isFinite(dur)) audio.currentTime = (pct / 100) * dur
  },

  toggleFavorite: (id) => {
    const favs = new Set(get().favorites)
    favs.has(id) ? favs.delete(id) : favs.add(id)
    set({ favorites: favs })
  },
  setFavorites: (ids) => set({ favorites: new Set(ids) }),

  _setProgress: (sec, pct) => set({ progressSec: sec, progressPct: pct }),
  _setDuration: (dur)       => set({ audioDur: dur }),
  _setLoading:  (v)         => set({ isLoading: v }),
  _setError:    (e)         => set({ audioError: e }),
  _onEnded:     ()          => { if (!get().isRepeat) get().nextSong() },
}))

// ─── Mood Library Store — fetches REAL songs over the network ────────────────
interface MoodLibraryState {
  songsByEmotion: Partial<Record<Emotion, Song[]>>
  loadingEmotion: Emotion | null
  errorByEmotion: Partial<Record<Emotion, string>>
  sourceByEmotion: Partial<Record<Emotion, 'jamendo' | 'itunes'>>

  loadEmotion: (emotion: Emotion, force?: boolean) => Promise<Song[]>
}

export const useMoodLibrary = create<MoodLibraryState>((set, get) => ({
  songsByEmotion: {},
  loadingEmotion: null,
  errorByEmotion: {},
  sourceByEmotion: {},

  loadEmotion: async (emotion, force = false) => {
    const existing = get().songsByEmotion[emotion]
    if (existing && existing.length && !force) return existing

    set({ loadingEmotion: emotion, errorByEmotion: { ...get().errorByEmotion, [emotion]: undefined } })
    try {
      const { songs, source } = await fetchSongsForEmotion(emotion, 8)
      set(s => ({
        songsByEmotion: { ...s.songsByEmotion, [emotion]: songs },
        sourceByEmotion: { ...s.sourceByEmotion, [emotion]: source },
        loadingEmotion: null,
      }))
      return songs
    } catch (err: any) {
      set(s => ({
        errorByEmotion: { ...s.errorByEmotion, [emotion]: err.message || 'Failed to load songs' },
        loadingEmotion: null,
      }))
      return []
    }
  },
}))

// ─── App Store ────────────────────────────────────────────────────────────────
interface AppState {
  user:           User | null
  currentEmotion: Emotion
  activePage:     string
  emotionHistory: EmotionResult[]

  setUser:             (u: User | null) => void
  setEmotion:          (e: Emotion) => void
  setActivePage:       (p: string) => void
  addEmotionHistory:   (r: EmotionResult) => void
}

export const useAppStore = create<AppState>((set, get) => ({
  user:           null,
  currentEmotion: 'happy',
  activePage:     'home',
  emotionHistory: [],

  setUser:       (user)    => set({ user }),
  setEmotion:    (emotion) => set({ currentEmotion: emotion }),
  setActivePage: (page)    => set({ activePage: page }),
  addEmotionHistory: (result) => {
    set(s => ({ emotionHistory: [result, ...s.emotionHistory].slice(0, 100) }))
    recordDetection(result.emotion, result.confidence, result.breakdown)
  },
}))
