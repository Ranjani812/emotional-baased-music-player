import React, { useEffect } from 'react'
import { usePlayerStore, getAudio } from '@/store/useStore'
import toast from 'react-hot-toast'

const WAVE_BARS = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  h:     Math.random() * 22 + 6,
  dur:   (Math.random() * 0.5 + 0.3).toFixed(2),
  delay: (Math.random() * 0.4).toFixed(2),
}))

const fmt = (s: number) => {
  if (!s || !isFinite(s)) return '0:00'
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}

export default function PlayerBar() {
  const {
    currentSong, isPlaying, isShuffle, isRepeat,
    volume, progressSec, progressPct, audioDur,
    isLoading, audioError, favorites,
    togglePlay, nextSong, prevSong,
    toggleShuffle, toggleRepeat,
    setVolume, seekTo, toggleFavorite,
    _setProgress, _setDuration, _setLoading, _setError, _onEnded,
  } = usePlayerStore()

  // ── Wire all audio element events once ──────────────────────────────────
  useEffect(() => {
    const audio = getAudio()

    const onTimeUpdate    = () => {
      const dur = audio.duration || 0
      const cur = audio.currentTime || 0
      _setProgress(cur, dur > 0 ? (cur / dur) * 100 : 0)
    }
    const onDurationChange = () => {
      if (isFinite(audio.duration) && audio.duration > 0) _setDuration(audio.duration)
    }
    const onWaiting  = () => _setLoading(true)
    const onCanPlay  = () => _setLoading(false)
    const onPlaying  = () => { _setLoading(false); usePlayerStore.setState({ isPlaying: true }) }
    const onPause    = () => usePlayerStore.setState({ isPlaying: false })
    const onEnded    = () => _onEnded()
    const onError    = () => {
      const err = audio.error
      _setError(err ? `Audio error ${err.code}` : 'Playback failed')
      _setLoading(false)
      usePlayerStore.setState({ isPlaying: false })
    }

    audio.addEventListener('timeupdate',     onTimeUpdate)
    audio.addEventListener('durationchange', onDurationChange)
    audio.addEventListener('waiting',        onWaiting)
    audio.addEventListener('canplay',        onCanPlay)
    audio.addEventListener('playing',        onPlaying)
    audio.addEventListener('pause',          onPause)
    audio.addEventListener('ended',          onEnded)
    audio.addEventListener('error',          onError)

    return () => {
      audio.removeEventListener('timeupdate',     onTimeUpdate)
      audio.removeEventListener('durationchange', onDurationChange)
      audio.removeEventListener('waiting',        onWaiting)
      audio.removeEventListener('canplay',        onCanPlay)
      audio.removeEventListener('playing',        onPlaying)
      audio.removeEventListener('pause',          onPause)
      audio.removeEventListener('ended',          onEnded)
      audio.removeEventListener('error',          onError)
    }
  }, []) // mount once — handlers read store via closures

  if (!currentSong) return null

  const isLiked = favorites.has(currentSong.id)
  const totalDur = audioDur || currentSong.durationSec

  const handleSeekClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    seekTo(Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)))
  }

  return (
    <div style={{ background:'#13131a', borderTop:'1px solid rgba(255,255,255,.07)', padding:'12px 24px', flexShrink:0 }}>
      <div style={{ display:'flex', alignItems:'center', gap:16 }}>

        {/* ── Now Playing ───────────────────────────────────────────── */}
        <div style={{ display:'flex', alignItems:'center', gap:12, width:230, minWidth:0, flexShrink:0 }}>
          <div style={{
            width:48, height:48, borderRadius:12, flexShrink:0,
            background: currentSong.coverUrl ? `url(${currentSong.coverUrl}) center/cover` : 'linear-gradient(135deg,#8b5cf6,#3b82f6)',
            display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:22, position:'relative',
          }}>
            {!currentSong.coverUrl && <span style={{ color:'#fff' }}>🎵</span>}
            {isLoading && (
              <div style={{
                position:'absolute', inset:0, background:'rgba(0,0,0,.6)',
                borderRadius:12, display:'flex', alignItems:'center', justifyContent:'center',
              }}>
                <div className="spin-ring" />
              </div>
            )}
          </div>
          <div style={{ minWidth:0, flex:1 }}>
            <div style={{ fontSize:13, fontWeight:600, overflow:'hidden', whiteSpace:'nowrap', textOverflow:'ellipsis' }}>
              {currentSong.title}
            </div>
            <div style={{ fontSize:11, color: audioError ? '#f87171' : 'rgba(255,255,255,.5)', overflow:'hidden', whiteSpace:'nowrap', textOverflow:'ellipsis' }}>
              {audioError || currentSong.artist}
            </div>
          </div>
          <button onClick={() => { toggleFavorite(currentSong.id); toast(isLiked ? 'Removed' : '❤️ Saved!') }}
                  className="icon-btn" style={{ fontSize:17, marginLeft:4 }}>
            {isLiked ? '❤️' : '🤍'}
          </button>
        </div>

        {/* ── Controls + Progress ───────────────────────────────────── */}
        <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:8 }}>
          {/* Buttons */}
          <div style={{ display:'flex', alignItems:'center', gap:20 }}>
            <button className="icon-btn" onClick={() => { toggleShuffle(); toast(isShuffle?'Shuffle off':'🔀 On') }}
                    style={{ color: isShuffle ? '#8b5cf6' : 'rgba(255,255,255,.45)', fontSize:15 }}>🔀</button>
            <button className="icon-btn" onClick={prevSong}
                    style={{ color:'rgba(255,255,255,.8)', fontSize:20 }}>⏮</button>
            <button onClick={togglePlay} style={{
              width:42, height:42, borderRadius:'50%',
              background:'white', border:'none', cursor:'pointer',
              display:'flex', alignItems:'center', justifyContent:'center',
              fontSize:17, color:'#000', flexShrink:0,
            }}>
              {isLoading ? <div className="spin-ring dark" /> : isPlaying ? '⏸' : '▶'}
            </button>
            <button className="icon-btn" onClick={nextSong}
                    style={{ color:'rgba(255,255,255,.8)', fontSize:20 }}>⏭</button>
            <button className="icon-btn" onClick={() => { toggleRepeat(); toast(isRepeat?'Repeat off':'🔁 On') }}
                    style={{ color: isRepeat ? '#8b5cf6' : 'rgba(255,255,255,.45)', fontSize:15 }}>🔁</button>
          </div>

          {/* Progress row */}
          <div style={{ display:'flex', alignItems:'center', gap:10, width:'100%', maxWidth:500 }}>
            <span style={{ fontSize:11, color:'rgba(255,255,255,.5)', minWidth:34, flexShrink:0 }}>
              {fmt(progressSec)}
            </span>

            {/* Seek bar */}
            <div onClick={handleSeekClick} style={{
              flex:1, height:5, borderRadius:3,
              background:'rgba(255,255,255,.15)', cursor:'pointer', position:'relative',
            }}>
              <div style={{
                position:'absolute', left:0, top:0, height:'100%', borderRadius:3,
                width:`${progressPct}%`,
                background:'linear-gradient(90deg,#8b5cf6,#06b6d4)',
                transition:'width .25s linear',
              }} />
            </div>

            <span style={{ fontSize:11, color:'rgba(255,255,255,.5)', minWidth:34, flexShrink:0 }}>
              {fmt(totalDur)}
            </span>

            {/* Waveform visualizer */}
            <div style={{ display:'flex', alignItems:'center', gap:1.5, height:26, flexShrink:0 }}>
              {WAVE_BARS.map(b => (
                <div key={b.id} style={{
                  width:2.5, borderRadius:1,
                  background:'linear-gradient(to top,#8b5cf6,#06b6d4)',
                  opacity: isPlaying ? 1 : 0.2,
                  height: isPlaying ? undefined : 3,
                  animation: isPlaying ? `waveBar ${b.dur}s ${b.delay}s ease-in-out infinite alternate` : 'none',
                  ['--wh' as any]: `${b.h}px`,
                }} />
              ))}
            </div>
          </div>
        </div>

        {/* ── Volume + Extras ───────────────────────────────────────── */}
        <div style={{ display:'flex', alignItems:'center', gap:10, minWidth:175, justifyContent:'flex-end', flexShrink:0 }}>
          <span style={{ fontSize:15 }}>🔊</span>
          <input type="range" min={0} max={100} value={volume}
                 onChange={e => setVolume(Number(e.target.value))}
                 style={{ width:80, accentColor:'#8b5cf6', cursor:'pointer' }} />
          <button className="icon-btn" onClick={() => toast('Queue coming soon!')}
                  style={{ color:'rgba(255,255,255,.4)', fontSize:15 }}>☰</button>
        </div>
      </div>

      <style>{`
        .icon-btn { background:none; border:none; cursor:pointer; transition:transform .15s; padding:3px; }
        .icon-btn:hover { transform:scale(1.15); }
        @keyframes waveBar { from { height:3px; } to { height:var(--wh,18px); } }
        @keyframes spinAnim { to { transform:rotate(360deg); } }
        .spin-ring {
          width:16px; height:16px; border-radius:50%;
          border:2.5px solid rgba(139,92,246,.4);
          border-top-color:#8b5cf6;
          animation: spinAnim .7s linear infinite;
        }
        .spin-ring.dark {
          border-color:rgba(0,0,0,.2);
          border-top-color:#000;
        }
      `}</style>
    </div>
  )
}
