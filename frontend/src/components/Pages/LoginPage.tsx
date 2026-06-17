import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '@/store/useStore'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const navigate = useNavigate()
  const { setUser } = useAppStore()
  const [mode,  setMode]  = useState<'login'|'register'>('login')
  const [form,  setForm]  = useState({ username:'', email:'', password:'', displayName:'' })
  const [busy,  setBusy]  = useState(false)
  const [error, setError] = useState<string|null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!form.username.trim() || !form.password.trim()) { setError('Please fill in all required fields'); return }
    if (mode === 'register' && !form.email.trim()) { setError('Email is required'); return }
    if (form.password.length < 6) { setError('Password must be at least 6 characters'); return }
    setBusy(true)

    try {
      // Try real backend first
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register'
      const body = mode === 'login'
        ? { username: form.username, password: form.password }
        : { username: form.username, email: form.email, password: form.password, displayName: form.displayName || form.username }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type':'application/json' },
        body: JSON.stringify(body),
      })

      if (res.ok) {
        const data = await res.json()
        localStorage.setItem('access_token',  data.accessToken)
        localStorage.setItem('refresh_token', data.refreshToken)
        setUser({ username: data.username, displayName: data.displayName, plan: data.plan })
        toast.success(`Welcome${mode==='register'?' aboard':' back'}, ${data.displayName}! 🎵`)
        navigate('/app')
        return
      }
      // Backend returned error
      const err = await res.json().catch(() => ({}))
      throw new Error(err.message || `Server error ${res.status}`)
    } catch (err: any) {
      // Backend unavailable → guest mode
      if (err.message?.includes('fetch') || err.message?.includes('Failed')) {
        setUser({ username: form.username, displayName: form.displayName || form.username, plan: 'FREE' })
        toast('Running in offline mode — backend not connected', { icon:'ℹ️' })
        navigate('/app')
      } else {
        setError(err.message)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', padding:16, background:'#0a0a0f' }}>
      <div style={{ width:'100%', maxWidth:380 }}>
        <div style={{ textAlign:'center', marginBottom:28 }}>
          <div style={{ fontSize:48, marginBottom:10 }}>🎵</div>
          <h1 style={{ fontSize:24, fontWeight:900, marginBottom:6 }}>EmotionTunes AI</h1>
          <p style={{ fontSize:13, color:'rgba(255,255,255,.5)' }}>Music that understands your emotions</p>
        </div>

        <div style={{ borderRadius:20, padding:24, background:'#1a1a26', border:'1px solid rgba(255,255,255,.07)' }}>
          {/* Tab switcher */}
          <div style={{ display:'flex', gap:4, padding:4, borderRadius:14, background:'rgba(255,255,255,.06)', marginBottom:22 }}>
            {(['login','register'] as const).map(m => (
              <button key={m} onClick={() => { setMode(m); setError(null) }}
                      style={{ flex:1, padding:'8px 0', borderRadius:10, fontSize:13, fontWeight:600, border:'none', cursor:'pointer', transition:'all .2s', textTransform:'capitalize',
                        background: mode===m ? '#8b5cf6' : 'transparent',
                        color:      mode===m ? '#fff'    : 'rgba(255,255,255,.5)' }}>
                {m}
              </button>
            ))}
          </div>

          <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:12 }}>
            <input required value={form.username} onChange={e => setForm({...form, username:e.target.value})}
                   placeholder="Username"
                   style={{ width:'100%', padding:'12px 14px', borderRadius:10, background:'rgba(255,255,255,.06)', border:'1px solid rgba(255,255,255,.12)', color:'#f8f8ff', fontSize:13, fontFamily:'inherit', outline:'none', boxSizing:'border-box' }} />

            {mode === 'register' && (
              <>
                <input required value={form.email} onChange={e => setForm({...form, email:e.target.value})}
                       placeholder="Email address" type="email"
                       style={{ width:'100%', padding:'12px 14px', borderRadius:10, background:'rgba(255,255,255,.06)', border:'1px solid rgba(255,255,255,.12)', color:'#f8f8ff', fontSize:13, fontFamily:'inherit', outline:'none', boxSizing:'border-box' }} />
                <input value={form.displayName} onChange={e => setForm({...form, displayName:e.target.value})}
                       placeholder="Display name (optional)"
                       style={{ width:'100%', padding:'12px 14px', borderRadius:10, background:'rgba(255,255,255,.06)', border:'1px solid rgba(255,255,255,.12)', color:'#f8f8ff', fontSize:13, fontFamily:'inherit', outline:'none', boxSizing:'border-box' }} />
              </>
            )}

            <input required value={form.password} onChange={e => setForm({...form, password:e.target.value})}
                   placeholder="Password" type="password"
                   style={{ width:'100%', padding:'12px 14px', borderRadius:10, background:'rgba(255,255,255,.06)', border:'1px solid rgba(255,255,255,.12)', color:'#f8f8ff', fontSize:13, fontFamily:'inherit', outline:'none', boxSizing:'border-box' }} />

            {error && (
              <div style={{ padding:'10px 14px', borderRadius:10, background:'rgba(248,113,113,.1)', border:'1px solid rgba(248,113,113,.3)', fontSize:12, color:'#f87171' }}>
                {error}
              </div>
            )}

            <button type="submit" disabled={busy}
                    style={{ padding:'13px 0', borderRadius:12, border:'none', cursor: busy?'not-allowed':'pointer', background:'linear-gradient(135deg,#8b5cf6,#3b82f6)', color:'#fff', fontWeight:700, fontSize:14, marginTop:4, opacity: busy ? 0.7 : 1 }}>
              {busy ? '…' : mode === 'login' ? '🚀 Sign In' : '✨ Create Account'}
            </button>
          </form>

          <div style={{ margin:'16px 0', display:'flex', alignItems:'center', gap:10 }}>
            <div style={{ flex:1, height:1, background:'rgba(255,255,255,.08)' }} />
            <span style={{ fontSize:12, color:'rgba(255,255,255,.35)' }}>or</span>
            <div style={{ flex:1, height:1, background:'rgba(255,255,255,.08)' }} />
          </div>

          <button onClick={() => { setUser({ username:'guest', displayName:'Guest', plan:'FREE' }); navigate('/app') }}
                  style={{ width:'100%', padding:'12px 0', borderRadius:12, border:'1px solid rgba(255,255,255,.15)', background:'transparent', color:'rgba(255,255,255,.65)', fontSize:13, fontWeight:500, cursor:'pointer', transition:'background .2s' }}
                  onMouseEnter={e=>(e.currentTarget as HTMLElement).style.background='rgba(255,255,255,.06)'}
                  onMouseLeave={e=>(e.currentTarget as HTMLElement).style.background='transparent'}>
            Continue as Guest
          </button>
        </div>
      </div>
    </div>
  )
}
