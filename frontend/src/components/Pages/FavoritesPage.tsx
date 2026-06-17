import React, { useEffect, useState } from 'react'
import { usePlayerStore, useMoodLibrary } from '@/store/useStore'
import { fetchFavoriteIds, toggleFavoriteRemote } from '@/utils/musicApi'
import { ALL_EMOTIONS } from '@/utils/musicData'
import { Song } from '@/store/useStore'
import toast from 'react-hot-toast'

/**
 * Favorites are stored server-side by song id. To display them with full
 * metadata we need the actual Song objects, which only exist once their
 * emotion bucket has been loaded via useMoodLibrary. On mount we load
 * every emotion bucket once (cheap, cached after first load) so any
 * favorited song — regardless of which mood it came from — can be found.
 */
export default function FavoritesPage() {
  const { favorites, setFavorites, playSong } = usePlayerStore()
  const { songsByEmotion, loadEmotion } = useMoodLibrary()
  const [loadingFavs, setLoadingFavs] = useState(true)
  const [serverUnavailable, setServerUnavailable] = useState(false)

  useEffect(() => {
    (async () => {
      const ids = await fetchFavoriteIds()
      setFavorites(ids)
      setLoadingFavs(false)
      if (ids.length === 0) return
      // Ensure we have song metadata for every emotion bucket that might
      // contain a favorited track.
      await Promise.all(ALL_EMOTIONS.map(em => loadEmotion(em)))
    })()
  }, [])

  const allLoaded: Song[] = Object.values(songsByEmotion).flat() as Song[]
  const favSongs = allLoaded.filter(s => favorites.has(s.id))
  const token = localStorage.getItem('access_token')

  if (!token) {
    return (
      <div style={{ padding:24 }}>
        <h2 style={{ fontSize:20, fontWeight:900, marginBottom:6 }}>❤️ Your Favorites</h2>
        <div style={{ textAlign:'center', padding:80, color:'rgba(255,255,255,.4)', fontSize:13 }}>
          Sign in to save favorites across sessions.
        </div>
      </div>
    )
  }

  return (
    <div style={{ padding:24 }}>
      <h2 style={{ fontSize:20, fontWeight:900, marginBottom:6 }}>❤️ Your Favorites</h2>
      <p style={{ fontSize:13, color:'rgba(255,255,255,.5)', marginBottom:20 }}>
        {loadingFavs ? 'Loading…' : `${favSongs.length} saved song${favSongs.length !== 1 ? 's' : ''}`}
      </p>
      {loadingFavs ? (
        <div style={{ textAlign:'center', padding:60, color:'rgba(255,255,255,.4)' }}>
          <div style={{ width:24, height:24, border:'3px solid rgba(139,92,246,.25)', borderTopColor:'#8b5cf6', borderRadius:'50%', margin:'0 auto', animation:'spin .7s linear infinite' }} />
        </div>
      ) : favSongs.length === 0 ? (
        <div style={{ textAlign:'center', padding:80, color:'rgba(255,255,255,.35)', fontSize:14 }}>
          No favorites yet. Hit 🤍 on any song to save it here.
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:2 }}>
          {favSongs.map(s => (
            <div key={s.id} onClick={() => playSong(s, favSongs, favSongs.indexOf(s))}
                 style={{ display:'flex', alignItems:'center', gap:12, padding:'10px 12px', borderRadius:12, cursor:'pointer', transition:'background .15s' }}
                 onMouseEnter={e=>(e.currentTarget as HTMLElement).style.background='rgba(255,255,255,.04)'}
                 onMouseLeave={e=>(e.currentTarget as HTMLElement).style.background='transparent'}>
              <div style={{ width:44, height:44, borderRadius:10, flexShrink:0, background: s.coverUrl ? `url(${s.coverUrl}) center/cover` : 'linear-gradient(135deg,#8b5cf6,#3b82f6)' }} />
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontSize:13, fontWeight:600, overflow:'hidden', whiteSpace:'nowrap', textOverflow:'ellipsis' }}>{s.title}</div>
                <div style={{ fontSize:11, color:'rgba(255,255,255,.5)' }}>{s.artist}</div>
              </div>
              <button onClick={async e=>{ e.stopPropagation(); await toggleFavoriteRemote(s.id); setFavorites(Array.from(favorites).filter(id=>id!==s.id)); toast('Removed from favorites') }}
                      style={{ background:'none', border:'none', cursor:'pointer', fontSize:16, flexShrink:0 }}>❤️</button>
            </div>
          ))}
        </div>
      )}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}
