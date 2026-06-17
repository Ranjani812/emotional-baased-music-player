import React, { useState, useRef, useEffect } from 'react'
import { useAppStore } from '@/store/useStore'
import { EMOTION_CONFIG } from '@/utils/musicData'
import { askAnthropicChat } from '@/utils/api'
import toast from 'react-hot-toast'

interface Msg { role: 'ai' | 'user'; text: string }

const QUICK = [
  { label:'🎓 Study music?',  prompt:'What music is good for studying and focus?' },
  { label:'😢 Feeling sad',   prompt:'I feel sad and need comfort. What should I listen to?' },
  { label:'💪 Workout songs', prompt:'Recommend high-energy workout songs please' },
  { label:'🧠 Music science', prompt:'Why does music affect our emotions scientifically?' },
  { label:'🌙 Can\'t sleep',  prompt:'What music helps with sleep and relaxation?' },
]

export default function AIChatPage() {
  const { currentEmotion } = useAppStore()
  const [msgs,    setMsgs]    = useState<Msg[]>([{
    role: 'ai',
    text: "Hey! 👋 I'm your AI Music Assistant powered by Claude. I can recommend music based on your detected emotion, explain how music affects mood, or help you discover new songs. What's on your mind?",
  }])
  const [input,   setInput]   = useState('')
  const [loading, setLoading] = useState(false)
  const endRef                = useRef<HTMLDivElement>(null)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior:'smooth' }) }, [msgs])

  const send = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim()
    if (!text || loading) return
    setInput('')
    setMsgs(m => [...m, { role:'user', text }])
    setLoading(true)
    try {
      const reply = await askAnthropicChat(text, currentEmotion)
      setMsgs(m => [...m, { role:'ai', text:reply }])
    } catch (err) {
      const cfg = EMOTION_CONFIG[currentEmotion]
      setMsgs(m => [...m, { role:'ai', text:`🎵 For your ${cfg?.label ?? currentEmotion} mood, try ${cfg?.description ?? 'some great music'}. Check the recommendations on the Home page!` }])
      toast.error('Claude API unavailable — using offline response')
    }
    setLoading(false)
  }

  return (
    <div style={{ padding:24, display:'flex', flexDirection:'column', height:'100%' }}>
      <h2 style={{ fontSize:20, fontWeight:900, marginBottom:6 }}>💬 AI Mood Assistant</h2>
      <p style={{ fontSize:13, color:'rgba(255,255,255,.5)', marginBottom:20 }}>
        Powered by Claude AI · Detected mood: {EMOTION_CONFIG[currentEmotion]?.emoji} {EMOTION_CONFIG[currentEmotion]?.label}
      </p>

      <div style={{ borderRadius:20, display:'flex', flexDirection:'column', overflow:'hidden', maxHeight:460, background:'#1a1a26', border:'1px solid rgba(255,255,255,.07)' }}>
        {/* Messages */}
        <div style={{ flex:1, overflowY:'auto', padding:16, display:'flex', flexDirection:'column', gap:12 }}>
          {msgs.map((m, i) => (
            <div key={i} style={{ display:'flex', gap:10, flexDirection: m.role==='user'?'row-reverse':'row', alignItems:'flex-start' }}>
              <div style={{ width:32, height:32, borderRadius:'50%', flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center', fontSize:14, background: m.role==='ai' ? 'linear-gradient(135deg,#8b5cf6,#3b82f6)' : 'rgba(255,255,255,.15)' }}>
                {m.role==='ai' ? '🤖' : '👤'}
              </div>
              <div style={{ maxWidth:'76%', padding:'10px 14px', borderRadius:16, fontSize:13, lineHeight:1.6,
                background: m.role==='ai' ? '#13131a' : 'linear-gradient(135deg,#8b5cf6,#3b82f6)',
                border: m.role==='ai' ? '1px solid rgba(255,255,255,.07)' : 'none',
              }}>
                {m.text}
              </div>
            </div>
          ))}
          {loading && (
            <div style={{ display:'flex', gap:10, alignItems:'flex-start' }}>
              <div style={{ width:32, height:32, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', background:'linear-gradient(135deg,#8b5cf6,#3b82f6)', fontSize:14 }}>🤖</div>
              <div style={{ padding:'12px 16px', borderRadius:16, background:'#13131a', border:'1px solid rgba(255,255,255,.07)', display:'flex', gap:5, alignItems:'center' }}>
                {[0,1,2].map(i => <div key={i} style={{ width:7, height:7, borderRadius:'50%', background:'#a78bfa', animation:`dotBounce .8s ${i*.15}s ease-in-out infinite` }} />)}
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input */}
        <div style={{ display:'flex', gap:8, padding:12, borderTop:'1px solid rgba(255,255,255,.07)' }}>
          <input value={input} onChange={e=>setInput(e.target.value)}
                 onKeyDown={e => e.key==='Enter' && !e.shiftKey && send()}
                 placeholder="Ask me about music for your mood…"
                 style={{ flex:1, padding:'9px 14px', borderRadius:10, background:'rgba(255,255,255,.06)', border:'1px solid rgba(255,255,255,.12)', color:'#f8f8ff', fontSize:13, fontFamily:'inherit', outline:'none' }} />
          <button onClick={() => send()} disabled={loading || !input.trim()}
                  style={{ width:38, height:38, borderRadius:10, border:'none', cursor: loading||!input.trim()?'not-allowed':'pointer', background:'linear-gradient(135deg,#8b5cf6,#3b82f6)', color:'#fff', fontSize:16, display:'flex', alignItems:'center', justifyContent:'center', opacity: loading||!input.trim()?.length?.valueOf()||!input.trim()?0.5:1 }}>
            ➤
          </button>
        </div>
      </div>

      {/* Quick prompts */}
      <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginTop:14 }}>
        {QUICK.map(q => (
          <button key={q.label} onClick={() => send(q.prompt)} disabled={loading}
                  style={{ padding:'8px 14px', borderRadius:12, fontSize:12, fontWeight:500, cursor:'pointer', transition:'all .2s', background:'rgba(255,255,255,.05)', border:'1px solid rgba(255,255,255,.1)', color:'rgba(255,255,255,.65)' }}>
            {q.label}
          </button>
        ))}
      </div>

      <style>{`@keyframes dotBounce{0%,80%,100%{transform:scale(1);opacity:.5}40%{transform:scale(1.4);opacity:1}}`}</style>
    </div>
  )
}
