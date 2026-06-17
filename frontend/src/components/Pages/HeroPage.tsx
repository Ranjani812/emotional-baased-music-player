import React, { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'

const VIZ  = Array.from({ length: 36 }, (_, i) => ({ id:i, h: Math.random()*50+8, dur:(Math.random()*.8+.4).toFixed(2), delay:(Math.random()*.5).toFixed(2) }))
const PARTS = Array.from({ length: 20 }, (_, i) => ({ id:i, size:Math.random()*6+2, x:Math.random()*100, y:Math.random()*100, dur:(Math.random()*6+5).toFixed(1), delay:(Math.random()*4).toFixed(1), color:['#8b5cf6','#3b82f6','#06b6d4','#ec4899'][i%4] }))

export default function HeroPage() {
  const navigate = useNavigate()
  return (
    <div style={{ minHeight:'100vh', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', textAlign:'center', padding:'2rem', background:'#0a0a0f', position:'relative', overflow:'hidden' }}>

      {/* Background glow */}
      <div style={{ position:'absolute', inset:0, pointerEvents:'none',
        background:'radial-gradient(ellipse 80% 60% at 50% 40%,rgba(139,92,246,.1),transparent),radial-gradient(ellipse 60% 40% at 80% 80%,rgba(59,130,246,.07),transparent),radial-gradient(ellipse 60% 40% at 20% 80%,rgba(236,72,153,.06),transparent)' }} />

      {/* Particles */}
      {PARTS.map(p => (
        <div key={p.id} style={{ position:'absolute', width:p.size, height:p.size, left:`${p.x}%`, top:`${p.y}%`,
          borderRadius:'50%', background:p.color, opacity:0,
          animation:`heroParticle ${p.dur}s ${p.delay}s ease-in-out infinite` }} />
      ))}

      {/* Badge */}
      <div style={{ display:'inline-flex', alignItems:'center', gap:8, padding:'8px 20px', borderRadius:999, marginBottom:28, fontSize:13, fontWeight:500, color:'#a78bfa', background:'rgba(139,92,246,.1)', border:'1px solid rgba(139,92,246,.22)', animation:'fadeUp .5s ease both' }}>
        ✦ AI-Powered Emotional Music Experience
      </div>

      {/* Title */}
      <h1 style={{ fontSize:'clamp(2.4rem,6vw,4.8rem)', fontWeight:900, lineHeight:1.05, marginBottom:22, animation:'fadeUp .6s .1s ease both' }}>
        Music That Understands<br />
        <span style={{ background:'linear-gradient(135deg,#a78bfa,#06b6d4,#ec4899)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>Your Emotions</span>
      </h1>

      {/* Subtitle */}
      <p style={{ fontSize:'1.05rem', color:'rgba(255,255,255,.55)', maxWidth:540, lineHeight:1.75, marginBottom:36, animation:'fadeUp .7s .2s ease both' }}>
        EmotionTunes AI detects your mood through your webcam in real time and curates the perfect playlist — instantly, intelligently, and beautifully.
      </p>

      {/* CTAs */}
      <div style={{ display:'flex', gap:14, justifyContent:'center', flexWrap:'wrap', animation:'fadeUp .8s .3s ease both' }}>
        <button onClick={() => navigate('/app')}
                style={{ padding:'14px 32px', borderRadius:12, border:'none', cursor:'pointer', background:'linear-gradient(135deg,#8b5cf6,#3b82f6)', color:'#fff', fontWeight:600, fontSize:15, boxShadow:'0 0 28px rgba(139,92,246,.4)', transition:'transform .2s,box-shadow .2s' }}
                onMouseEnter={e=>{ (e.currentTarget as HTMLElement).style.transform='translateY(-2px)'; (e.currentTarget as HTMLElement).style.boxShadow='0 0 48px rgba(139,92,246,.6)' }}
                onMouseLeave={e=>{ (e.currentTarget as HTMLElement).style.transform=''; (e.currentTarget as HTMLElement).style.boxShadow='0 0 28px rgba(139,92,246,.4)' }}>
          🚀 Launch App
        </button>
        <button onClick={() => navigate('/login')}
                style={{ padding:'14px 32px', borderRadius:12, border:'1px solid rgba(255,255,255,.18)', background:'transparent', color:'#f8f8ff', fontWeight:500, fontSize:15, cursor:'pointer', transition:'background .2s' }}
                onMouseEnter={e=>(e.currentTarget as HTMLElement).style.background='rgba(255,255,255,.07)'}
                onMouseLeave={e=>(e.currentTarget as HTMLElement).style.background='transparent'}>
          🔐 Sign In
        </button>
      </div>

      {/* Visualizer */}
      <div style={{ display:'flex', alignItems:'flex-end', gap:3, height:60, marginTop:52, opacity:.6, animation:'fadeUp .9s .4s ease both' }}>
        {VIZ.map(b => (
          <div key={b.id} style={{ width:4, borderRadius:2, background:'linear-gradient(to top,#8b5cf6,#06b6d4)', animation:`vizBar ${b.dur}s ${b.delay}s ease-in-out infinite alternate` }} />
        ))}
      </div>

      {/* Stats */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:'2rem 3rem', marginTop:52, maxWidth:480, width:'100%', animation:'fadeUp 1s .5s ease both' }}>
        {[['8+','Emotions'],['AI','Detection'],['∞','Playlists'],['Live','Streaming']].map(([v,l]) => (
          <div key={l} style={{ textAlign:'center' }}>
            <div style={{ fontSize:'1.9rem', fontWeight:900, background:'linear-gradient(135deg,#a78bfa,#06b6d4)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>{v}</div>
            <div style={{ fontSize:12, color:'rgba(255,255,255,.45)', marginTop:4 }}>{l}</div>
          </div>
        ))}
      </div>

      <style>{`
        @keyframes heroParticle { 0%,100%{transform:translateY(0) scale(1);opacity:0} 20%{opacity:.6} 80%{opacity:.25} 50%{transform:translateY(-80px) scale(1.3)} }
        @keyframes fadeUp { from{opacity:0;transform:translateY(18px)} to{opacity:1;transform:translateY(0)} }
        @keyframes vizBar { from{height:7px} to{height:var(--h,40px)} }
      `}</style>
    </div>
  )
}
