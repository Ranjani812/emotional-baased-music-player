import React, { useEffect, useState } from 'react'
import { useAppStore, usePlayerStore, useMoodLibrary } from '@/store/useStore'
import { EMOTION_CONFIG, ALL_EMOTIONS } from '@/utils/musicData'
import { toggleFavoriteRemote } from '@/utils/musicApi'
import { Emotion } from '@/store/useStore'
import toast from 'react-hot-toast'

export default function PlaylistsPage() {
  const { currentEmotion } = useAppStore()
  const { playSong, toggleFavorite, favorites, currentSong } = usePlayerStore()
  const { songsByEmotion, loadingEmotion, errorByEmotion, sourceByEmotion, loadEmotion } = useMoodLibrary()
  const [activeEmotion, setActiveEmotion] = useState<Emotion>(currentEmotion)

  useEffect(() => { loadEmotion(activeEmotion) }, [activeEmotion])

  const cfg     = EMOTION_CONFIG[activeEmotion]
  const songs   = songsByEmotion[activeEmotion] ?? []
  const loading = loadingEmotion === activeEmotion
  const error   = errorByEmotion[activeEmotion]
  const source  = sourceByEmotion[activeEmotion]

  return (
    <div style={{ padding:24 }}>
      <div style={{ display:'flex', alignItems:'center', gap:24, padding:24, borderRadius:20, marginBottom:24, background:`linear-gradient(135deg,${cfg.color}12,rgba(59,130,246,.06))`, border:'1px solid rgba(255,255,255,.07)' }}>
        <div style={{ width:140, height:140, borderRadius:18, display:'flex', alignItems:'center', justifyContent:'center', fontSize:60, flexShrink:0, background:`linear-gradient(135deg,${cfg.color}60,${cfg.color}20)` }}>
          {cfg.emoji}
        </div>
        <div>
          <div style={{ fontSize:11, fontWeight:600, textTransform:'uppercase', letterSpacing:'.1em', color:'#a78bfa', marginBottom:6 }}>
            Real-time playlist {source ? `· via ${source}` : ''}
          </div>
          <h2 style={{ fontSize:26, fontWeight:900, marginBottom:6 }}>{cfg.emoji} {cfg.label} Mix</h2>
          <p style={{ fontSize:13, color:'rgba(255,255,255,.5)', marginBottom:16 }}>{cfg.description} {songs.length > 0 && `• ${songs.length} tracks loaded`}</p>
          <div style={{ display:'flex', gap:10 }}>
            <button onClick={() => songs.length && playSong(songs[0], songs, 0)} disabled={!songs.length}
                    style={{ padding:'10px 24px', borderRadius:12, border:'none', cursor: songs.length?'pointer':'not-allowed', background: songs.length ? 'linear-gradient(135deg,#8b5cf6,#3b82f6)' : 'rgba(255,255,255,.1)', color:'#fff', fontWeight:600, fontSize:13, opacity: songs.length?1:.5 }}>
              ▶ Play All
            </button>
            <button onClick={() => loadEmotion(activeEmotion, true)}
                    style={{ padding:'10px 18px', borderRadius:12, border:'1px solid rgba(255,255,255,.2)', background:'transparent', color:'#f8f8ff', fontSize:13, cursor:'pointer' }}>
              ↻ Refresh
            </button>
          </div>
        </div>
      </div>

      <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom:20 }}>
        {ALL_EMOTIONS.map(em => {
          const ecfg = EMOTION_CONFIG[em]
          return (
            <button key={em} onClick={() => setActiveEmotion(em)}
                    style={{ padding:'8px 16px', borderRadius:12, fontSize:13, fontWeight:500, cursor:'pointer', transition:'all .2s',
                      background: activeEmotion===em ? 'rgba(139,92,246,.2)' : 'rgba(255,255,255,.05)',
                      border: `1px solid ${activeEmotion===em ? '#8b5cf6' : 'rgba(255,255,255,.1)'}`,
                      color: activeEmotion===em ? '#a78bfa' : 'rgba(255,255,255,.55)' }}>
              {ecfg.emoji} {ecfg.label}
            </button>
          )
        })}
      </div>

      {loading && (
        <div style={{ textAlign:'center', padding:40, color:'rgba(255,255,255,.4)', fontSize:13 }}>
          <div style={{ width:24, height:24, border:'3px solid rgba(139,92,246,.25)', borderTopColor:'#8b5cf6', borderRadius:'50%', margin:'0 auto 12px', animation:'spin .7s linear infinite' }} />
          Fetching real {cfg.label.toLowerCase()} tracks…
        </div>
      )}
      {!loading && error && (
        <div style={{ padding:24, borderRadius:16, background:'rgba(248,113,113,.06)', border:'1px solid rgba(248,113,113,.25)', textAlign:'center', color:'#f87171', fontSize:13 }}>
          ⚠ {error}
        </div>
      )}
      {!loading && !error && (
        <div style={{ display:'flex', flexDirection:'column', gap:2 }}>
          {songs.map((s, i) => {
            const active = currentSong?.id === s.id
            const liked  = favorites.has(s.id)
            return (
              <div key={s.id} onClick={() => playSong(s, songs, i)}
                   style={{ display:'flex', alignItems:'center', gap:12, padding:'10px 12px', borderRadius:12, cursor:'pointer', background: active ? 'rgba(139,92,246,.1)' : 'transparent', transition:'background .2s' }}
                   onMouseEnter={e=>{ if (!active) (e.currentTarget as HTMLElement).style.background='rgba(255,255,255,.04)' }}
                   onMouseLeave={e=>{ if (!active) (e.currentTarget as HTMLElement).style.background='transparent' }}>
                <span style={{ fontSize:11, width:20, textAlign:'center', color:'rgba(255,255,255,.3)', flexShrink:0 }}>{i+1}</span>
                <div style={{ width:42, height:42, borderRadius:10, flexShrink:0, background: s.coverUrl ? `url(${s.coverUrl}) center/cover` : 'linear-gradient(135deg,#8b5cf6,#3b82f6)' }} />
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:13, fontWeight:600, overflow:'hidden', whiteSpace:'nowrap', textOverflow:'ellipsis', color: active?'#a78bfa':undefined }}>{s.title}</div>
                  <div style={{ fontSize:11, color:'rgba(255,255,255,.5)' }}>{s.artist}{s.album ? ` • ${s.album}` : ''}</div>
                </div>
                <button onClick={async e=>{ e.stopPropagation(); toggleFavorite(s.id); const r = await toggleFavoriteRemote(s.id); toast(r===null?'Sign in to save':(r?'❤️ Saved!':'Removed')) }}
                        style={{ background:'none', border:'none', cursor:'pointer', fontSize:16, flexShrink:0 }}>
                  {liked?'❤️':'🤍'}
                </button>
              </div>
            )
          })}
        </div>
      )}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}
