import React, { useEffect, useState } from 'react'
import { EMOTION_CONFIG } from '@/utils/musicData'
import { fetchEmotionAnalytics, fetchEmotionHistory } from '@/utils/musicApi'

const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']

interface Analytics {
  totalDetections: number
  last7Days: number
  topEmotion: string | null
  distribution: Record<string, number>
  dayBuckets: number[]
}

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null)
  const [recentDetections, setRecentDetections] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const token = localStorage.getItem('access_token')

  useEffect(() => {
    if (!token) { setLoading(false); return }
    Promise.all([fetchEmotionAnalytics(), fetchEmotionHistory(6)]).then(([a, h]) => {
      setAnalytics(a)
      setRecentDetections(h)
      setLoading(false)
    })
  }, [])

  if (!token) {
    return (
      <div style={{ padding:24 }}>
        <h2 style={{ fontSize:20, fontWeight:900, marginBottom:6 }}>📊 Mood Analytics</h2>
        <div style={{ textAlign:'center', padding:80, color:'rgba(255,255,255,.4)', fontSize:13 }}>
          Sign in to see your real mood analytics, computed from your actual detection history.
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div style={{ padding:24, textAlign:'center' }}>
        <div style={{ width:24, height:24, border:'3px solid rgba(139,92,246,.25)', borderTopColor:'#8b5cf6', borderRadius:'50%', margin:'60px auto', animation:'spin .7s linear infinite' }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    )
  }

  const a = analytics
  const distEntries = a ? Object.entries(a.distribution).sort(([,x],[,y]) => y - x) : []
  const maxDist = Math.max(1, ...distEntries.map(([,v]) => v))
  const maxDay  = Math.max(1, ...(a?.dayBuckets ?? [1]))

  return (
    <div style={{ padding:24 }}>
      <h2 style={{ fontSize:20, fontWeight:900, marginBottom:6 }}>📊 Mood Analytics</h2>
      <p style={{ fontSize:13, color:'rgba(255,255,255,.5)', marginBottom:20 }}>Computed live from your real emotion detection history</p>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:24 }}>
        {[
          [a?.topEmotion ? EMOTION_CONFIG[a.topEmotion]?.emoji : '—', 'Top Mood (7 days)'],
          [String(a?.last7Days ?? 0), 'Detections (7 days)'],
          [String(a?.totalDetections ?? 0), 'Total Detections'],
          [String(distEntries.length), 'Distinct Moods'],
        ].map(([v,l]) => (
          <div key={l as string} style={{ borderRadius:16, padding:16, background:'#1a1a26', border:'1px solid rgba(255,255,255,.07)' }}>
            <div style={{ fontSize:26, fontWeight:900, background:'linear-gradient(135deg,#a78bfa,#06b6d4)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>{v}</div>
            <div style={{ fontSize:11, color:'rgba(255,255,255,.45)', marginTop:4 }}>{l}</div>
          </div>
        ))}
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20, marginBottom:20 }}>
        <div style={{ borderRadius:16, padding:20, background:'#1a1a26', border:'1px solid rgba(255,255,255,.07)' }}>
          <div style={{ fontSize:13, fontWeight:600, marginBottom:16, color:'rgba(255,255,255,.55)' }}>Real Mood Distribution (last 7 days)</div>
          {distEntries.length === 0 ? (
            <div style={{ fontSize:12, color:'rgba(255,255,255,.3)', textAlign:'center', padding:24 }}>No detections yet this week. Use AI Detection to start tracking.</div>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
              {distEntries.map(([em, count]) => {
                const cfg = EMOTION_CONFIG[em]
                return (
                  <div key={em} style={{ display:'flex', alignItems:'center', gap:10 }}>
                    <div style={{ fontSize:12, width:80, color:'rgba(255,255,255,.5)', flexShrink:0 }}>{cfg?.emoji} {cfg?.label ?? em}</div>
                    <div style={{ flex:1, height:7, borderRadius:4, background:'rgba(255,255,255,.07)' }}>
                      <div style={{ height:'100%', borderRadius:4, background:cfg?.color ?? '#8b5cf6', width:`${(count/maxDist)*100}%`, transition:'width 1s ease' }} />
                    </div>
                    <div style={{ fontSize:12, width:24, textAlign:'right', color:'rgba(255,255,255,.4)', flexShrink:0 }}>{count}</div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div style={{ borderRadius:16, padding:20, background:'#1a1a26', border:'1px solid rgba(255,255,255,.07)' }}>
          <div style={{ fontSize:13, fontWeight:600, marginBottom:16, color:'rgba(255,255,255,.55)' }}>Recent Detection Sessions</div>
          {recentDetections.length === 0 ? (
            <div style={{ fontSize:12, color:'rgba(255,255,255,.3)', textAlign:'center', padding:24 }}>Nothing detected yet.</div>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
              {recentDetections.map((h, i) => {
                const cfg = EMOTION_CONFIG[h.emotion]
                return (
                  <div key={i} style={{ display:'flex', alignItems:'center', gap:10, padding:'8px 10px', borderRadius:10, background:'rgba(255,255,255,.04)' }}>
                    <span style={{ fontSize:22, flexShrink:0 }}>{cfg?.emoji ?? '🎭'}</span>
                    <div style={{ flex:1 }}>
                      <div style={{ fontSize:13, fontWeight:600 }}>{cfg?.label ?? h.emotion}</div>
                      <div style={{ fontSize:11, color:'rgba(255,255,255,.4)' }}>{new Date(h.detectedAt).toLocaleString()}</div>
                    </div>
                    <div style={{ fontSize:13, fontWeight:600, color:'#a78bfa' }}>{Math.round(h.confidence)}%</div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <div style={{ borderRadius:16, padding:20, background:'#1a1a26', border:'1px solid rgba(255,255,255,.07)' }}>
        <div style={{ fontSize:13, fontWeight:600, marginBottom:20, color:'rgba(255,255,255,.55)' }}>Detections by Day of Week (real, last 7 days)</div>
        <div style={{ display:'flex', alignItems:'flex-end', justifyContent:'space-between', gap:8, height:100 }}>
          {(a?.dayBuckets ?? [0,0,0,0,0,0,0]).map((v, i) => (
            <div key={i} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:6, height:'100%', justifyContent:'flex-end' }}>
              <div style={{ width:'100%', borderRadius:'4px 4px 0 0', background: v > 0 ? 'linear-gradient(to top,rgba(139,92,246,.5),#8b5cf6)' : 'rgba(255,255,255,.06)', height: v > 0 ? `${(v/maxDay)*80}px` : 4, transition:'height .7s ease' }} />
              <div style={{ fontSize:11, color:'rgba(255,255,255,.4)' }}>{DAYS[i]}</div>
            </div>
          ))}
        </div>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}
