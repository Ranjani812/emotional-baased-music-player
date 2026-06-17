import React, { useEffect, useState } from 'react'
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom'
import { useAppStore, usePlayerStore } from '@/store/useStore'
import { EMOTION_CONFIG } from '@/utils/musicData'
import { Emotion } from '@/store/useStore'
import PlayerBar    from '@/components/Player/PlayerBar'
import HomePage     from '@/components/Pages/HomePage'
import AIDetectionPage from '@/components/Pages/AIDetectionPage'
import PlaylistsPage   from '@/components/Pages/PlaylistsPage'
import SearchPage      from '@/components/Pages/SearchPage'
import FavoritesPage   from '@/components/Pages/FavoritesPage'
import HistoryPage     from '@/components/Pages/HistoryPage'
import AnalyticsPage   from '@/components/Pages/AnalyticsPage'
import AIChatPage      from '@/components/Pages/AIChatPage'
import SettingsPage    from '@/components/Pages/SettingsPage'

const NAV_SECTIONS = [
  {
    label: 'Main',
    items: [
      { icon:'🏠', label:'Home',         path:'home'      },
      { icon:'🤖', label:'AI Detection', path:'ai'        },
      { icon:'🎵', label:'Playlists',    path:'playlists' },
      { icon:'🔍', label:'Search',       path:'search'    },
    ],
  },
  {
    label: 'Library',
    items: [
      { icon:'❤️', label:'Favorites',   path:'favorites' },
      { icon:'🕐', label:'History',      path:'history'   },
      { icon:'📊', label:'Analytics',    path:'analytics' },
    ],
  },
  {
    label: 'More',
    items: [
      { icon:'💬', label:'AI Assistant', path:'ai-chat'  },
      { icon:'⚙️', label:'Settings',    path:'settings' },
    ],
  },
]

const EMOTION_PILLS: Emotion[] = ['happy','sad','angry','calm','excited','romantic']

export default function AppLayout() {
  const navigate  = useNavigate()
  const location  = useLocation()
  const { user, currentEmotion, setEmotion } = useAppStore()
  const { currentSong } = usePlayerStore()
  const [greeting, setGreeting] = useState('Good Evening')

  useEffect(() => {
    const h = new Date().getHours()
    setGreeting(h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening')
  }, [])

  const activePath = location.pathname.replace('/app/', '').replace('/app', '') || 'home'

  const goTo = (path: string) => navigate(`/app/${path}`)

  return (
    <div style={{ display:'flex', height:'100vh', overflow:'hidden', background:'#0a0a0f' }}>

      {/* ── Sidebar ─────────────────────────────────────────────────── */}
      <nav style={{ width:240, background:'#13131a', borderRight:'1px solid rgba(255,255,255,.07)', display:'flex', flexDirection:'column', flexShrink:0, overflowY:'auto' }}>

        {/* Logo */}
        <div style={{ display:'flex', alignItems:'center', gap:10, padding:'20px 22px 18px', fontWeight:700, fontSize:15, color:'#a78bfa' }}>
          <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
            <circle cx="13" cy="13" r="12" fill="url(#lg)"/>
            <path d="M8 13a5 5 0 1010 0 5 5 0 00-10 0zm5-2a2 2 0 110 4 2 2 0 010-4z" fill="white"/>
            <defs>
              <linearGradient id="lg" x1="0" y1="0" x2="26" y2="26">
                <stop stopColor="#8b5cf6"/><stop offset="1" stopColor="#3b82f6"/>
              </linearGradient>
            </defs>
          </svg>
          EmotionTunes
        </div>

        {/* Nav sections */}
        <div style={{ flex:1, padding:'0 10px' }}>
          {NAV_SECTIONS.map(section => (
            <div key={section.label}>
              <div style={{ fontSize:10, fontWeight:700, textTransform:'uppercase', letterSpacing:'.1em', color:'rgba(255,255,255,.22)', padding:'14px 12px 6px' }}>
                {section.label}
              </div>
              {section.items.map(item => {
                const active = activePath === item.path
                return (
                  <button key={item.path} onClick={() => goTo(item.path)}
                          style={{ width:'100%', display:'flex', alignItems:'center', gap:12, padding:'10px 12px', borderRadius:12, fontSize:13, fontWeight:500, border:'none', cursor:'pointer', textAlign:'left', transition:'all .15s', position:'relative',
                            background: active ? 'rgba(139,92,246,.14)' : 'transparent',
                            color:      active ? '#a78bfa' : 'rgba(255,255,255,.5)',
                          }}>
                    {active && (
                      <div style={{ position:'absolute', left:0, top:'50%', transform:'translateY(-50%)', width:3, height:'60%', background:'#8b5cf6', borderRadius:'0 2px 2px 0' }} />
                    )}
                    <span style={{ fontSize:17 }}>{item.icon}</span>
                    {item.label}
                  </button>
                )
              })}
            </div>
          ))}
        </div>

        {/* User pill */}
        <div style={{ padding:14, borderTop:'1px solid rgba(255,255,255,.07)', marginTop:'auto' }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <div style={{ width:36, height:36, borderRadius:'50%', background:'linear-gradient(135deg,#8b5cf6,#3b82f6)', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:14, flexShrink:0 }}>
              {(user?.displayName ?? 'G')[0].toUpperCase()}
            </div>
            <div>
              <div style={{ fontSize:13, fontWeight:600 }}>{user?.displayName ?? 'Guest'}</div>
              <div style={{ fontSize:11, color:'#a78bfa' }}>✦ {user?.plan ?? 'Free'} Member</div>
            </div>
          </div>
        </div>
      </nav>

      {/* ── Right side ──────────────────────────────────────────────── */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden' }}>

        {/* Top bar */}
        <header style={{ background:'#13131a', borderBottom:'1px solid rgba(255,255,255,.07)', padding:'10px 24px', display:'flex', alignItems:'center', justifyContent:'space-between', gap:16, flexShrink:0 }}>
          <div>
            <div style={{ fontSize:15, fontWeight:600 }}>{greeting}, {(user?.displayName ?? 'there').split(' ')[0]} 👋</div>
            <div style={{ fontSize:11, color:'rgba(255,255,255,.4)', marginTop:2 }}>How are you feeling today?</div>
          </div>
          <div style={{ display:'flex', gap:6, flexWrap:'wrap', justifyContent:'flex-end' }}>
            {EMOTION_PILLS.map(em => {
              const cfg    = EMOTION_CONFIG[em]
              const active = currentEmotion === em
              return (
                <button key={em} onClick={() => setEmotion(em)}
                        style={{ padding:'6px 14px', borderRadius:999, fontSize:12, fontWeight:600, border:`1.5px solid ${active ? cfg.color : 'transparent'}`, cursor:'pointer', transition:'all .2s',
                          background: active ? `${cfg.color}22` : `${cfg.color}0e`,
                          color:      cfg.color,
                          boxShadow:  active ? `0 0 12px ${cfg.color}40` : 'none',
                        }}>
                  {cfg.emoji} {cfg.label}
                </button>
              )
            })}
          </div>
        </header>

        {/* Page content */}
        <main style={{ flex:1, overflowY:'auto' }}>
          <Routes>
            <Route index                 element={<HomePage />} />
            <Route path="home"           element={<HomePage />} />
            <Route path="ai"             element={<AIDetectionPage />} />
            <Route path="playlists"      element={<PlaylistsPage />} />
            <Route path="search"         element={<SearchPage />} />
            <Route path="favorites"      element={<FavoritesPage />} />
            <Route path="history"        element={<HistoryPage />} />
            <Route path="analytics"      element={<AnalyticsPage />} />
            <Route path="ai-chat"        element={<AIChatPage />} />
            <Route path="settings"       element={<SettingsPage />} />
          </Routes>
        </main>

        {/* Player bar — only shown when a song is loaded */}
        {currentSong && <PlayerBar />}
      </div>
    </div>
  )
}
