import React, { useEffect } from 'react'
import { useAppStore, usePlayerStore, useMoodLibrary, Song } from '@/store/useStore'
import { EMOTION_CONFIG } from '@/utils/musicData'
import { toggleFavoriteRemote } from '@/utils/musicApi'
import toast from 'react-hot-toast'

function SongCard({ song, playlist }: { song: Song; playlist: Song[] }) {
  const { playSong } = usePlayerStore()
  return (
    <div onClick={() => { playSong(song, playlist, playlist.indexOf(song)); toast(`🎵 ${song.title}`) }}
         style={{ borderRadius:16, overflow:'hidden', cursor:'pointer', background:'#1a1a26', border:'1px solid rgba(255,255,255,.07)', transition:'all .25s' }}
         onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor='#8b5cf6'; (e.currentTarget as HTMLElement).style.transform='translateY(-3px)' }}
         onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor='rgba(255,255,255,.07)'; (e.currentTarget as HTMLElement).style.transform='' }}>
      <div style={{ aspectRatio:'1', display:'flex', alignItems:'center', justifyContent:'center', background: song.coverUrl ? `url(${song.coverUrl}) center/cover` : 'linear-gradient(135deg,#8b5cf6,#3b82f6)', position:'relative' }}>
        {!song.coverUrl && <span style={{ fontSize:36, color:'#fff' }}>🎵</span>}
        {song.isPreview && (
          <div style={{ position:'absolute', top:6, right:6, fontSize:9, fontWeight:700, padding:'2px 7px', borderRadius:6, background:'rgba(0,0,0,.6)', color:'#fbbf24' }}>30s PREVIEW</div>
        )}
      </div>
      <div style={{ padding:'10px 12px' }}>
        <div style={{ fontSize:13, fontWeight:600, overflow:'hidden', whiteSpace:'nowrap', textOverflow:'ellipsis' }}>{song.title}</div>
        <div style={{ fontSize:11, color:'rgba(255,255,255,.5)', marginTop:2, overflow:'hidden', whiteSpace:'nowrap', textOverflow:'ellipsis' }}>{song.artist}</div>
      </div>
    </div>
  )
}

function SongRow({ song, playlist }: { song: Song; playlist: Song[] }) {
  const { playSong, toggleFavorite, favorites, currentSong } = usePlayerStore()
  const active = currentSong?.id === song.id
  const liked = favorites.has(song.id)

  const onLike = async (e: React.MouseEvent) => {
    e.stopPropagation()
    toggleFavorite(song.id)
    const result = await toggleFavoriteRemote(song.id)
    if (result === null) toast('Sign in to save favorites permanently', { icon: 'ℹ️' })
    else toast(result ? '❤️ Saved!' : 'Removed')
  }

  return (
    <div onClick={() => playSong(song, playlist, playlist.indexOf(song))}
         style={{ display:'flex', alignItems:'center', gap:12, padding:'10px 12px', borderRadius:12, cursor:'pointer', background: active ? 'rgba(139,92,246,.1)' : 'transparent', transition:'background .2s' }}
         onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.background='rgba(255,255,255,.04)' }}
         onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.background='transparent' }}>
      <div style={{ width:44, height:44, borderRadius:10, flexShrink:0, background: song.coverUrl ? `url(${song.coverUrl}) center/cover` : 'linear-gradient(135deg,#8b5cf6,#3b82f6)', display:'flex', alignItems:'center', justifyContent:'center' }}>
        {!song.coverUrl && <span style={{ fontSize:18 }}>🎵</span>}
      </div>
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ fontSize:13, fontWeight:600, overflow:'hidden', whiteSpace:'nowrap', textOverflow:'ellipsis', color: active?'#a78bfa':undefined }}>{song.title}</div>
        <div style={{ fontSize:11, color:'rgba(255,255,255,.5)' }}>{song.artist}</div>
      </div>
      <span style={{ fontSize:10, padding:'2px 7px', borderRadius:6, background:'rgba(255,255,255,.06)', color:'rgba(255,255,255,.4)', flexShrink:0 }}>{song.source}</span>
      <button onClick={onLike} style={{ background:'none', border:'none', cursor:'pointer', fontSize:16, flexShrink:0 }}>
        {liked ? '❤️' : '🤍'}
      </button>
    </div>
  )
}

function ErrorBox({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div style={{ padding:24, borderRadius:16, background:'rgba(248,113,113,.06)', border:'1px solid rgba(248,113,113,.25)', textAlign:'center' }}>
      <div style={{ fontSize:28, marginBottom:8 }}>⚠️</div>
      <div style={{ fontSize:13, color:'#f87171', marginBottom:4, fontWeight:600 }}>Couldn't load songs</div>
      <div style={{ fontSize:12, color:'rgba(255,255,255,.45)', marginBottom:14 }}>{message}</div>
      <button onClick={onRetry} style={{ padding:'8px 18px', borderRadius:10, border:'1px solid rgba(255,255,255,.2)', background:'transparent', color:'#f8f8ff', fontSize:12, cursor:'pointer' }}>
        ↻ Retry
      </button>
    </div>
  )
}

function SkeletonGrid() {
  return (
    <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12 }}>
      {[0,1,2,3].map(i => (
        <div key={i} style={{ borderRadius:16, overflow:'hidden', background:'#1a1a26', border:'1px solid rgba(255,255,255,.07)' }}>
          <div style={{ aspectRatio:'1', background:'rgba(255,255,255,.04)', animation:'shimmer 1.4s ease infinite' }} />
          <div style={{ padding:'10px 12px' }}>
            <div style={{ height:10, width:'70%', background:'rgba(255,255,255,.08)', borderRadius:4, marginBottom:6 }} />
            <div style={{ height:8, width:'45%', background:'rgba(255,255,255,.05)', borderRadius:4 }} />
          </div>
        </div>
      ))}
      <style>{`@keyframes shimmer{0%,100%{opacity:.5}50%{opacity:1}}`}</style>
    </div>
  )
}

export default function HomePage() {
  const { currentEmotion } = useAppStore()
  const { playSong }       = usePlayerStore()
  const { songsByEmotion, loadingEmotion, errorByEmotion, sourceByEmotion, loadEmotion } = useMoodLibrary()

  useEffect(() => { loadEmotion(currentEmotion) }, [currentEmotion])

  const songs    = songsByEmotion[currentEmotion] ?? []
  const loading  = loadingEmotion === currentEmotion
  const error    = errorByEmotion[currentEmotion]
  const source   = sourceByEmotion[currentEmotion]
  const cfg      = EMOTION_CONFIG[currentEmotion]

  return (
    <div style={{ padding:24 }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:12 }}>
        <div style={{ fontSize:15, fontWeight:700 }}>
          {cfg.emoji} Real songs for your {cfg.label} mood
        </div>
        {source && (
          <span style={{ fontSize:11, color:'rgba(255,255,255,.4)' }}>
            via {source === 'jamendo' ? 'Jamendo (Creative Commons)' : 'iTunes (30s previews)'}
          </span>
        )}
      </div>

      {loading && <SkeletonGrid />}
      {!loading && error && <ErrorBox message={error} onRetry={() => loadEmotion(currentEmotion, true)} />}
      {!loading && !error && songs.length === 0 && (
        <div style={{ padding:40, textAlign:'center', color:'rgba(255,255,255,.35)', fontSize:13 }}>No songs found for this mood yet.</div>
      )}
      {!loading && !error && songs.length > 0 && (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:28 }}>
          {songs.map(s => <SongCard key={s.id} song={s} playlist={songs} />)}
        </div>
      )}

      <div style={{ fontSize:15, fontWeight:700, marginBottom:10 }}>All loaded tracks</div>
      {songs.length === 0 ? (
        <div style={{ fontSize:12, color:'rgba(255,255,255,.35)' }}>Nothing playing yet — pick a mood above.</div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:2 }}>
          {songs.map(s => <SongRow key={s.id} song={s} playlist={songs} />)}
        </div>
      )}
    </div>
  )
}
