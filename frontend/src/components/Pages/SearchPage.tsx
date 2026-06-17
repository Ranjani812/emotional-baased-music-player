import React, { useState, useRef } from 'react'
import { usePlayerStore, Song } from '@/store/useStore'
import { searchSongs } from '@/utils/musicApi'
import { EMOTION_CONFIG, ALL_EMOTIONS } from '@/utils/musicData'
import { useAppStore, useMoodLibrary } from '@/store/useStore'
import toast from 'react-hot-toast'

export default function SearchPage() {
  const [query, setQuery]     = useState('')
  const [results, setResults] = useState<Song[]>([])
  const [source, setSource]   = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState<string | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>()

  const { playSong } = usePlayerStore()
  const { setEmotion } = useAppStore()
  const { loadEmotion } = useMoodLibrary()

  const runSearch = async (q: string) => {
    if (!q.trim()) { setResults([]); setError(null); return }
    setLoading(true); setError(null)
    try {
      const res = await searchSongs(q)
      setResults(res.songs)
      setSource(res.source)
    } catch (err: any) {
      setError(err.message || 'Search failed')
      setResults([])
    } finally {
      setLoading(false)
    }
  }

  const onChange = (v: string) => {
    setQuery(v)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => runSearch(v), 500)
  }

  return (
    <div style={{ padding:24 }}>
      <div style={{ display:'flex', alignItems:'center', gap:12, borderRadius:16, padding:'11px 16px', marginBottom:24, background:'#1a1a26', border:'1px solid rgba(255,255,255,.1)' }}>
        <span style={{ fontSize:18 }}>🔍</span>
        <input value={query} onChange={e => onChange(e.target.value)}
               placeholder="Search real songs and artists (Jamendo + iTunes)…"
               autoFocus
               style={{ flex:1, background:'transparent', border:'none', fontSize:14, color:'#f8f8ff', outline:'none', fontFamily:'inherit' }} />
        {query && <button onClick={() => { setQuery(''); setResults([]) }} style={{ background:'none', border:'none', cursor:'pointer', fontSize:18, color:'rgba(255,255,255,.4)' }}>✕</button>}
      </div>

      {!query ? (
        <>
          <div style={{ fontSize:15, fontWeight:700, marginBottom:14 }}>Browse by Emotion</div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12 }}>
            {ALL_EMOTIONS.map(em => {
              const cfg = EMOTION_CONFIG[em]
              return (
                <div key={em} onClick={async () => {
                       setEmotion(em)
                       const songs = await loadEmotion(em)
                       if (songs.length) { playSong(songs[0], songs, 0); toast(`${cfg.emoji} Loading ${cfg.label} music…`) }
                       else toast.error('No songs available right now — try again shortly')
                     }}
                     style={{ borderRadius:16, overflow:'hidden', cursor:'pointer', background:'#1a1a26', border:'1px solid rgba(255,255,255,.07)', transition:'all .25s' }}
                     onMouseEnter={e=>{ (e.currentTarget as HTMLElement).style.borderColor='#8b5cf6'; (e.currentTarget as HTMLElement).style.transform='translateY(-3px)' }}
                     onMouseLeave={e=>{ (e.currentTarget as HTMLElement).style.borderColor='rgba(255,255,255,.07)'; (e.currentTarget as HTMLElement).style.transform='' }}>
                  <div style={{ padding:'28px 16px', display:'flex', flexDirection:'column', alignItems:'center', gap:8, background:`linear-gradient(135deg,${cfg.color}40,${cfg.color}12)` }}>
                    <span style={{ fontSize:44 }}>{cfg.emoji}</span>
                    <div style={{ fontSize:15, fontWeight:700 }}>{cfg.label}</div>
                  </div>
                  <div style={{ padding:'10px 14px' }}>
                    <div style={{ fontSize:11, color:'rgba(255,255,255,.5)' }}>{cfg.description}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      ) : loading ? (
        <div style={{ textAlign:'center', padding:60, color:'rgba(255,255,255,.4)', fontSize:13 }}>
          <div style={{ width:24, height:24, border:'3px solid rgba(139,92,246,.25)', borderTopColor:'#8b5cf6', borderRadius:'50%', margin:'0 auto 12px', animation:'spin .7s linear infinite' }} />
          Searching real catalogs…
        </div>
      ) : error ? (
        <div style={{ textAlign:'center', padding:60, color:'#f87171', fontSize:13 }}>⚠ {error}</div>
      ) : results.length === 0 ? (
        <div style={{ textAlign:'center', padding:60, color:'rgba(255,255,255,.35)', fontSize:14 }}>No songs found for "{query}"</div>
      ) : (
        <>
          <div style={{ fontSize:13, color:'rgba(255,255,255,.5)', marginBottom:12 }}>
            {results.length} result{results.length !== 1 ? 's' : ''} via {source === 'jamendo' ? 'Jamendo' : 'iTunes'}
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:2 }}>
            {results.map(s => (
              <div key={s.id} onClick={() => { playSong(s, results, results.indexOf(s)); toast(`🎵 ${s.title}`) }}
                   style={{ display:'flex', alignItems:'center', gap:12, padding:'10px 12px', borderRadius:12, cursor:'pointer', transition:'background .15s' }}
                   onMouseEnter={e=>(e.currentTarget as HTMLElement).style.background='rgba(255,255,255,.04)'}
                   onMouseLeave={e=>(e.currentTarget as HTMLElement).style.background='transparent'}>
                <div style={{ width:44, height:44, borderRadius:10, flexShrink:0, background: s.coverUrl ? `url(${s.coverUrl}) center/cover` : 'linear-gradient(135deg,#8b5cf6,#3b82f6)' }} />
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:13, fontWeight:600, overflow:'hidden', whiteSpace:'nowrap', textOverflow:'ellipsis' }}>{s.title}</div>
                  <div style={{ fontSize:11, color:'rgba(255,255,255,.5)' }}>{s.artist}</div>
                </div>
                {s.isPreview && <span style={{ fontSize:10, color:'#fbbf24' }}>30s preview</span>}
              </div>
            ))}
          </div>
        </>
      )}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}
