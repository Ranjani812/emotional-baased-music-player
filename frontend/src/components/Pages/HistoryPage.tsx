import React, { useEffect, useState } from 'react'
import { fetchHistory } from '@/utils/musicApi'

interface HistoryEntry {
  songId: string
  title: string
  artist: string
  emotion: string
  playedAt: string
}

function relativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins} min ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs} hr${hrs > 1 ? 's' : ''} ago`
  const days = Math.floor(hrs / 24)
  return `${days} day${days > 1 ? 's' : ''} ago`
}

export default function HistoryPage() {
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [loading, setLoading] = useState(true)
  const token = localStorage.getItem('access_token')

  useEffect(() => {
    if (!token) { setLoading(false); return }
    fetchHistory(50).then(h => { setHistory(h); setLoading(false) })
  }, [])

  if (!token) {
    return (
      <div style={{ padding:24 }}>
        <h2 style={{ fontSize:20, fontWeight:900, marginBottom:6 }}>🕐 Listening History</h2>
        <div style={{ textAlign:'center', padding:80, color:'rgba(255,255,255,.4)', fontSize:13 }}>
          Sign in to track your real listening history.
        </div>
      </div>
    )
  }

  return (
    <div style={{ padding:24 }}>
      <h2 style={{ fontSize:20, fontWeight:900, marginBottom:6 }}>🕐 Listening History</h2>
      <p style={{ fontSize:13, color:'rgba(255,255,255,.5)', marginBottom:20 }}>Real plays recorded from this account</p>

      {loading ? (
        <div style={{ textAlign:'center', padding:60 }}>
          <div style={{ width:24, height:24, border:'3px solid rgba(139,92,246,.25)', borderTopColor:'#8b5cf6', borderRadius:'50%', margin:'0 auto', animation:'spin .7s linear infinite' }} />
        </div>
      ) : history.length === 0 ? (
        <div style={{ textAlign:'center', padding:80, color:'rgba(255,255,255,.35)', fontSize:14 }}>
          No listening history yet. Play a song to get started!
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:2 }}>
          {history.map((h, i) => (
            <div key={`${h.songId}-${i}`} style={{ display:'flex', alignItems:'center', gap:12, padding:'10px 12px', borderRadius:12 }}>
              <div style={{ width:44, height:44, borderRadius:10, flexShrink:0, background:'linear-gradient(135deg,#8b5cf6,#3b82f6)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18 }}>🎵</div>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontSize:13, fontWeight:600, overflow:'hidden', whiteSpace:'nowrap', textOverflow:'ellipsis' }}>{h.title}</div>
                <div style={{ fontSize:11, color:'rgba(255,255,255,.5)' }}>{h.artist}{h.emotion ? ` · while feeling ${h.emotion}` : ''}</div>
              </div>
              <span style={{ fontSize:11, color:'rgba(255,255,255,.35)', flexShrink:0 }}>{relativeTime(h.playedAt)}</span>
            </div>
          ))}
        </div>
      )}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}
