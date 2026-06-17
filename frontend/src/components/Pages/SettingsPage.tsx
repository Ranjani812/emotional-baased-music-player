import React, { useState } from 'react'

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div onClick={() => onChange(!on)}
         style={{ width:44, height:24, borderRadius:12, background: on ? '#8b5cf6' : 'rgba(255,255,255,.15)', position:'relative', cursor:'pointer', transition:'background .2s', flexShrink:0 }}>
      <div style={{ position:'absolute', top:3, left: on ? 23 : 3, width:18, height:18, borderRadius:'50%', background:'#fff', transition:'left .2s' }} />
    </div>
  )
}

function Row({ label, desc, children }: { label: string; desc?: string; children: React.ReactNode }) {
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'12px 0', borderBottom:'1px solid rgba(255,255,255,.05)' }}>
      <div>
        <div style={{ fontSize:14, fontWeight:500 }}>{label}</div>
        {desc && <div style={{ fontSize:12, color:'rgba(255,255,255,.4)', marginTop:3 }}>{desc}</div>}
      </div>
      {children}
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ borderRadius:16, padding:20, marginBottom:14, background:'#1a1a26', border:'1px solid rgba(255,255,255,.07)' }}>
      <div style={{ fontSize:13, fontWeight:700, marginBottom:12, color:'#a78bfa' }}>{title}</div>
      {children}
    </div>
  )
}

const sel = (opts: string[], def: string) => {
  const [v, setV] = useState(def)
  return (
    <select value={v} onChange={e => setV(e.target.value)}
            style={{ padding:'6px 12px', borderRadius:8, background:'#13131a', border:'1px solid rgba(255,255,255,.15)', color:'#f8f8ff', fontSize:13, cursor:'pointer' }}>
      {opts.map(o => <option key={o}>{o}</option>)}
    </select>
  )
}

export default function SettingsPage() {
  const [autoDetect,   setAutoDetect]   = useState(true)
  const [autoPlay,     setAutoPlay]     = useState(true)
  const [crossfade,    setCrossfade]    = useState(false)
  const [normalize,    setNormalize]    = useState(true)
  const [saveHistory,  setSaveHistory]  = useState(true)
  const [analytics,    setAnalytics]    = useState(true)
  const [shareActivity,setShareActivity]= useState(false)
  const [gapless,      setGapless]      = useState(true)

  return (
    <div style={{ padding:24 }}>
      <h2 style={{ fontSize:20, fontWeight:900, marginBottom:20 }}>⚙️ Settings</h2>

      <Section title="🤖 AI & Detection">
        <Row label="Auto-detect emotion" desc="Scan face every ~10 seconds when camera is active">
          <Toggle on={autoDetect} onChange={setAutoDetect} />
        </Row>
        <Row label="Auto-play on detection" desc="Start playing matching music when emotion is detected">
          <Toggle on={autoPlay} onChange={setAutoPlay} />
        </Row>
        <Row label="Confidence threshold" desc="Minimum confidence required to change active mood">
          <select style={{ padding:'6px 12px', borderRadius:8, background:'#13131a', border:'1px solid rgba(255,255,255,.15)', color:'#f8f8ff', fontSize:13, cursor:'pointer' }}>
            <option>50%</option><option>60%</option><option selected>70%</option><option>80%</option><option>90%</option>
          </select>
        </Row>
        <Row label="Detection cooldown" desc="Minimum gap between auto-play triggers">
          <select style={{ padding:'6px 12px', borderRadius:8, background:'#13131a', border:'1px solid rgba(255,255,255,.15)', color:'#f8f8ff', fontSize:13, cursor:'pointer' }}>
            <option>5s</option><option selected>8s</option><option>15s</option><option>30s</option>
          </select>
        </Row>
      </Section>

      <Section title="🎵 Playback">
        <Row label="Audio quality">
          <select style={{ padding:'6px 12px', borderRadius:8, background:'#13131a', border:'1px solid rgba(255,255,255,.15)', color:'#f8f8ff', fontSize:13, cursor:'pointer' }}>
            <option>Normal</option><option selected>High</option><option>Very High</option>
          </select>
        </Row>
        <Row label="Crossfade between songs" desc="Smoothly blend one song into the next">
          <Toggle on={crossfade} onChange={setCrossfade} />
        </Row>
        <Row label="Normalize volume" desc="Keep all songs at consistent loudness">
          <Toggle on={normalize} onChange={setNormalize} />
        </Row>
        <Row label="Gapless playback">
          <Toggle on={gapless} onChange={setGapless} />
        </Row>
      </Section>

      <Section title="🔒 Privacy">
        <Row label="Save emotion history" desc="Store detected emotions for analytics">
          <Toggle on={saveHistory} onChange={setSaveHistory} />
        </Row>
        <Row label="Mood analytics" desc="Show weekly mood distribution charts">
          <Toggle on={analytics} onChange={setAnalytics} />
        </Row>
        <Row label="Share listening activity">
          <Toggle on={shareActivity} onChange={setShareActivity} />
        </Row>
      </Section>

      <Section title="🎨 Appearance">
        <Row label="Theme">
          <select style={{ padding:'6px 12px', borderRadius:8, background:'#13131a', border:'1px solid rgba(255,255,255,.15)', color:'#f8f8ff', fontSize:13, cursor:'pointer' }}>
            <option selected>Dark (JARVIS)</option><option>Midnight</option><option>Neon Purple</option>
          </select>
        </Row>
        <Row label="Accent color">
          <div style={{ display:'flex', gap:8 }}>
            {['#8b5cf6','#3b82f6','#06b6d4','#ec4899','#22c55e','#f97316'].map(c => (
              <div key={c} onClick={() => {}}
                   style={{ width:24, height:24, borderRadius:'50%', background:c, cursor:'pointer', transition:'transform .15s' }}
                   onMouseEnter={e=>(e.currentTarget as HTMLElement).style.transform='scale(1.25)'}
                   onMouseLeave={e=>(e.currentTarget as HTMLElement).style.transform=''} />
            ))}
          </div>
        </Row>
      </Section>
    </div>
  )
}
