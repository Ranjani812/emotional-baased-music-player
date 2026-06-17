/**
 * AIDetectionPage — Real face emotion detection via face-api.js.
 *
 * Uses TinyFaceDetector + FaceExpressionNet (real pretrained models loaded
 * from a CDN) running entirely in-browser via WebGL. On a confident emotion
 * change, it calls useMoodLibrary.loadEmotion() which makes a REAL network
 * request to our backend (/api/music/recommend), which in turn calls the
 * real Jamendo API (Creative Commons tracks) with an iTunes Search API
 * fallback. There is no hardcoded or simulated song list anywhere in this
 * file — if the network call fails, the UI shows a real error, not fake data.
 */
import React, { useRef, useState, useEffect, useCallback } from 'react'
import { useAppStore, usePlayerStore, useMoodLibrary, Emotion } from '@/store/useStore'
import { EMOTION_CONFIG } from '@/utils/musicData'
import toast from 'react-hot-toast'

const FACEAPI_TO_EMOTION: Record<string, Emotion> = {
  neutral:   'neutral',
  happy:     'happy',
  sad:       'sad',
  angry:     'angry',
  fearful:   'fearful',
  disgusted: 'disgusted',
  surprised: 'surprised',
}

const MODELS_CDN = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/model'
declare let faceapi: any

type DetectionState = {
  emotion:    Emotion
  confidence: number
  breakdown:  Record<string, number>
}

export default function AIDetectionPage() {
  const { setEmotion, addEmotionHistory } = useAppStore()
  const { playSong }                       = usePlayerStore()
  const { loadEmotion, songsByEmotion, loadingEmotion, errorByEmotion } = useMoodLibrary()

  const videoRef       = useRef<HTMLVideoElement>(null)
  const canvasRef       = useRef<HTMLCanvasElement>(null)
  const streamRef       = useRef<MediaStream | null>(null)
  const rafRef          = useRef<number>(0)
  const lastEmotionRef  = useRef<Emotion | null>(null)
  const lastActRef      = useRef<number>(0)

  const [modelsReady,   setModelsReady]   = useState(false)
  const [loadingModels, setLoadingModels] = useState(false)
  const [modelError,    setModelError]    = useState<string | null>(null)
  const [camActive,     setCamActive]     = useState(false)
  const [faceVisible,   setFaceVisible]   = useState(false)
  const [detection,     setDetection]     = useState<DetectionState | null>(null)

  // ── Load face-api.js + models once ───────────────────────────────────────
  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoadingModels(true)
      try {
        if (typeof faceapi === 'undefined') {
          await new Promise<void>((resolve, reject) => {
            const s   = document.createElement('script')
            s.src     = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/dist/face-api.js'
            s.async   = true
            s.onload  = () => resolve()
            s.onerror = () => reject(new Error('Failed to load face-api.js from CDN'))
            document.head.appendChild(s)
          })
        }
        for (let i = 0; i < 30 && typeof faceapi === 'undefined'; i++) {
          await new Promise(r => setTimeout(r, 200))
        }
        if (typeof faceapi === 'undefined') throw new Error('faceapi global not found after load')

        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODELS_CDN),
          faceapi.nets.faceExpressionNet.loadFromUri(MODELS_CDN),
        ])

        if (!cancelled) { setModelsReady(true); toast('✅ Face AI models ready') }
      } catch (err: any) {
        if (!cancelled) setModelError(err.message || 'Model load failed')
      } finally {
        if (!cancelled) setLoadingModels(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  useEffect(() => () => {
    cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach(t => t.stop())
  }, [])

  const startCamera = async () => {
    if (!modelsReady) { toast.error('AI models still loading…'); return }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play() }
      setCamActive(true)
      toast('📷 Camera on — look at the camera!')
      runLoop()
    } catch {
      toast.error('Camera permission denied. Please allow camera access.')
    }
  }

  const stopCamera = () => {
    cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    setCamActive(false)
    setFaceVisible(false)
    setDetection(null)
    lastEmotionRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
  }

  const runLoop = useCallback(() => {
    let lastDetectTime = 0
    const DETECT_INTERVAL_MS = 700

    const tick = async (now: number) => {
      rafRef.current = requestAnimationFrame(tick)
      const video = videoRef.current
      const canvas = canvasRef.current
      if (!video || !canvas || video.readyState < 2) return
      if (now - lastDetectTime < DETECT_INTERVAL_MS) return
      lastDetectTime = now

      try {
        const result = await faceapi
          .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.45 }))
          .withFaceExpressions()

        const ctx = canvas.getContext('2d')
        if (!ctx) return
        const { width, height } = video.getBoundingClientRect()
        canvas.width = width; canvas.height = height
        ctx.clearRect(0, 0, width, height)

        if (!result) { setFaceVisible(false); return }
        setFaceVisible(true)

        const dims   = faceapi.matchDimensions(canvas, { width, height })
        const scaled = faceapi.resizeResults(result, dims)
        const { box } = scaled.detection

        ctx.shadowColor = '#8b5cf6'; ctx.shadowBlur = 18
        ctx.strokeStyle = '#a78bfa'; ctx.lineWidth = 2
        ctx.strokeRect(box.x, box.y, box.width, box.height)
        ctx.shadowBlur = 0

        const c = 16
        ctx.strokeStyle = '#06b6d4'; ctx.lineWidth = 3
        const corners = [
          [box.x, box.y, c, 0, 0, c],
          [box.x + box.width, box.y, -c, 0, 0, c],
          [box.x, box.y + box.height, c, 0, 0, -c],
          [box.x + box.width, box.y + box.height, -c, 0, 0, -c],
        ]
        corners.forEach(([x, y, dx, , , dy]) => {
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y); ctx.stroke()
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + dy); ctx.stroke()
        })

        const expressions: Record<string, number> = result.expressions
        const ranked = Object.entries(expressions).sort(([, a], [, b]) => b - a)
        const [topLabel, topScore] = ranked[0]
        const emotion: Emotion = FACEAPI_TO_EMOTION[topLabel] ?? 'neutral'
        const confidence = Math.round(topScore * 100)

        const breakdown: Record<string, number> = {}
        ranked.forEach(([label, score]) => {
          const mapped = FACEAPI_TO_EMOTION[label]
          if (mapped) breakdown[mapped] = Math.round((score as number) * 100)
        })

        const cfg = EMOTION_CONFIG[emotion]
        ctx.fillStyle = 'rgba(26,26,38,.85)'
        ctx.fillRect(box.x, box.y - 30, box.width, 28)
        ctx.fillStyle = '#f8f8ff'
        ctx.font = 'bold 13px Inter,sans-serif'
        ctx.fillText(`${cfg?.emoji ?? ''} ${cfg?.label ?? emotion}  ${confidence}%`, box.x + 8, box.y - 11)

        setDetection({ emotion, confidence, breakdown })

        const isNewEmotion    = emotion !== lastEmotionRef.current
        const isConfident     = confidence >= 60
        const cooldownPassed  = now - lastActRef.current > 8000

        if (isNewEmotion && isConfident && cooldownPassed) {
          lastEmotionRef.current = emotion
          lastActRef.current     = now

          setEmotion(emotion)
          addEmotionHistory({ emotion, confidence, breakdown, timestamp: new Date().toISOString() })

          // Real network call — fetches actual songs from Jamendo/iTunes via our backend.
          const songs = await loadEmotion(emotion)
          if (songs.length) {
            playSong(songs[0], songs, 0, emotion)
            toast(`${cfg?.emoji} ${cfg?.label} detected — playing ${songs[0].title}`)
          } else {
            toast.error(`${cfg?.emoji} ${cfg?.label} detected, but no songs available right now`)
          }
        }
      } catch {
        // Transient detection errors are expected (e.g. face moved out of frame mid-inference)
      }
    }

    rafRef.current = requestAnimationFrame(tick)
  }, [setEmotion, addEmotionHistory, playSong, loadEmotion])

  const cfg = detection ? EMOTION_CONFIG[detection.emotion] : null
  const detectedSongs = detection ? (songsByEmotion[detection.emotion] ?? []) : []
  const songsLoading  = detection ? loadingEmotion === detection.emotion : false
  const songsError    = detection ? errorByEmotion[detection.emotion] : undefined

  return (
    <div style={{ padding:24 }}>
      <h2 style={{ fontSize:20, fontWeight:900, marginBottom:6 }}>🤖 Real-Time Face Emotion Detection</h2>
      <p style={{ fontSize:13, color:'rgba(255,255,255,.5)', marginBottom:20 }}>
        Powered by <strong style={{ color:'#a78bfa' }}>face-api.js</strong> — TinyFaceDetector + FaceExpressionNet.
        Detected mood fetches <strong style={{ color:'#a78bfa' }}>real songs</strong> from Jamendo/iTunes. No data leaves your device except the mood label itself.
      </p>

      {loadingModels && (
        <div style={{ marginBottom:14, padding:'10px 14px', borderRadius:12, background:'rgba(139,92,246,.1)', border:'1px solid rgba(139,92,246,.3)', display:'flex', alignItems:'center', gap:10 }}>
          <div className="spin-sm" />
          <span style={{ fontSize:13, color:'#a78bfa' }}>Loading AI models (~6 MB, one-time)…</span>
        </div>
      )}
      {modelError && (
        <div style={{ marginBottom:14, padding:'10px 14px', borderRadius:12, background:'rgba(248,113,113,.08)', border:'1px solid rgba(248,113,113,.3)', fontSize:13, color:'#f87171' }}>
          ⚠ {modelError}. Use the emotion buttons in the top bar to set your mood manually.
        </div>
      )}
      {modelsReady && !camActive && (
        <div style={{ marginBottom:14, padding:'10px 14px', borderRadius:12, background:'rgba(134,239,172,.07)', border:'1px solid rgba(134,239,172,.25)', fontSize:13, color:'#86efac' }}>
          ✅ AI models loaded — click <strong>Start Camera</strong> to begin real-time detection.
        </div>
      )}

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20, marginBottom:24 }}>
        <div>
          <div style={{ position:'relative', borderRadius:20, overflow:'hidden', background:'#1a1a26', border:'1px solid rgba(255,255,255,.07)', aspectRatio:'4/3' }}>
            <video ref={videoRef} autoPlay muted playsInline
                   style={{ width:'100%', height:'100%', objectFit:'cover', display: camActive ? 'block' : 'none' }} />
            <canvas ref={canvasRef}
                    style={{ position:'absolute', inset:0, width:'100%', height:'100%', pointerEvents:'none', display: camActive ? 'block' : 'none' }} />
            {!camActive && (
              <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:14, color:'rgba(255,255,255,.35)' }}>
                <span style={{ fontSize:56 }}>📷</span>
                <p style={{ fontSize:13, textAlign:'center', lineHeight:1.6 }}>
                  {loadingModels ? 'Loading face detection AI…'
                    : modelsReady ? 'Click Start Camera below'
                    : modelError  ? 'AI unavailable — use top-bar emotion buttons'
                    : '…'}
                </p>
              </div>
            )}
            {camActive && (
              <div style={{ position:'absolute', top:12, right:12, display:'flex', alignItems:'center', gap:6, padding:'5px 12px', borderRadius:999,
                background: faceVisible ? 'rgba(134,239,172,.15)' : 'rgba(255,255,255,.08)',
                border: `1px solid ${faceVisible ? 'rgba(134,239,172,.4)' : 'rgba(255,255,255,.15)'}` }}>
                <div style={{ width:7, height:7, borderRadius:'50%', background: faceVisible ? '#86efac' : '#64748b', animation: faceVisible ? 'pulse 1.2s ease infinite' : 'none' }} />
                <span style={{ fontSize:11, fontWeight:600, color: faceVisible ? '#86efac' : '#64748b' }}>{faceVisible ? 'Face detected' : 'No face'}</span>
              </div>
            )}
          </div>

          <div style={{ display:'flex', gap:10, marginTop:12 }}>
            <button onClick={startCamera} disabled={camActive || loadingModels}
                    style={{ flex:1, padding:'11px 0', borderRadius:12, border:'none', cursor: camActive||loadingModels?'not-allowed':'pointer',
                      background: camActive||loadingModels ? 'rgba(255,255,255,.08)' : 'linear-gradient(135deg,#8b5cf6,#3b82f6)', color:'#fff', fontWeight:600, fontSize:13 }}>
              {loadingModels ? '⏳ Loading AI…' : '📷 Start Camera'}
            </button>
            <button onClick={stopCamera} disabled={!camActive}
                    style={{ padding:'11px 18px', borderRadius:12, border:'1px solid rgba(255,255,255,.2)', background:'transparent', color:'#f8f8ff', fontSize:13, fontWeight:500,
                      cursor: camActive ? 'pointer' : 'not-allowed', opacity: camActive ? 1 : 0.4 }}>
              ⏹ Stop
            </button>
          </div>

          <div style={{ marginTop:12, padding:'10px 14px', borderRadius:12, fontSize:12, background:'rgba(139,92,246,.07)', border:'1px solid rgba(139,92,246,.18)', color:'rgba(255,255,255,.55)' }}>
            🔒 <strong style={{ color:'#f8f8ff' }}>Privacy.</strong> Video frames never leave your browser. Only the detected emotion label is sent to fetch matching songs.
          </div>
        </div>

        <div style={{ borderRadius:20, padding:20, background:'#1a1a26', border:'1px solid rgba(255,255,255,.07)', display:'flex', flexDirection:'column', gap:16 }}>
          <div style={{ textAlign:'center', padding:'16px 0' }}>
            <span style={{ fontSize:72, display:'block', animation: cfg ? 'emotePulse 2s ease infinite' : 'none' }}>{cfg?.emoji ?? '🎭'}</span>
            <div style={{ fontSize:26, fontWeight:900, marginTop:10, background:`linear-gradient(135deg,${cfg?.color ?? '#a78bfa'},#06b6d4)`, WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>
              {detection ? cfg?.label : 'Awaiting Detection'}
            </div>
            <div style={{ fontSize:12, marginTop:6, color:'rgba(255,255,255,.4)' }}>
              {detection ? `${detection.confidence}% confidence` : camActive ? 'Scanning for face…' : 'Start camera to detect'}
            </div>
            {detection && (
              <div style={{ marginTop:8, height:5, borderRadius:3, background:'rgba(255,255,255,.1)' }}>
                <div style={{ height:'100%', borderRadius:3, transition:'width .6s ease', width:`${detection.confidence}%`, background:`linear-gradient(90deg,#8b5cf6,${cfg?.color})` }} />
              </div>
            )}
          </div>

          {detection && Object.keys(detection.breakdown).length > 0 && (
            <div>
              <div style={{ fontSize:13, fontWeight:600, marginBottom:10 }}>Emotion Breakdown</div>
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                {Object.entries(detection.breakdown).sort(([,a],[,b]) => b-a).map(([em, val]) => {
                  const ecfg = EMOTION_CONFIG[em]
                  if (!ecfg) return null
                  return (
                    <div key={em}>
                      <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, marginBottom:4, color:'rgba(255,255,255,.55)' }}>
                        <span>{ecfg.emoji} {ecfg.label}</span><span style={{ fontWeight:600 }}>{val}%</span>
                      </div>
                      <div style={{ height:6, borderRadius:3, background:'rgba(255,255,255,.07)' }}>
                        <div style={{ height:'100%', borderRadius:3, transition:'width .7s ease', width:`${val}%`, background:`linear-gradient(90deg,#8b5cf6,${ecfg.color})` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {detection && songsLoading && (
            <div style={{ padding:'10px 14px', borderRadius:12, fontSize:13, background:'rgba(139,92,246,.08)', color:'#a78bfa', display:'flex', alignItems:'center', gap:8 }}>
              <div className="spin-sm" /> Fetching real {cfg?.label.toLowerCase()} songs…
            </div>
          )}
          {detection && songsError && (
            <div style={{ padding:'10px 14px', borderRadius:12, fontSize:13, background:'rgba(248,113,113,.08)', color:'#f87171' }}>
              ⚠ {songsError}
            </div>
          )}
          {detection && !songsLoading && !songsError && detectedSongs.length > 0 && (
            <div style={{ padding:'10px 14px', borderRadius:12, fontSize:13, background:'rgba(255,255,255,.04)', color:'rgba(255,255,255,.65)' }}>
              🎵 {cfg?.description} — {detectedSongs.length} real tracks loaded and playing!
            </div>
          )}

          {!detection && camActive && (
            <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:12, color:'rgba(255,255,255,.3)' }}>
              <div className="spin-sm" />
              <p style={{ fontSize:13, textAlign:'center' }}>Detection running…<br />Please look at the camera</p>
            </div>
          )}
        </div>
      </div>

      {detection && !songsLoading && !songsError && detectedSongs.length > 0 && (
        <>
          <div style={{ fontSize:15, fontWeight:700, marginBottom:12 }}>{cfg?.emoji} Real Songs Queued for Your {cfg?.label} Mood</div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12 }}>
            {detectedSongs.map((s, i) => (
              <div key={s.id} onClick={() => { playSong(s, detectedSongs, i, detection.emotion); toast(`🎵 ${s.title}`) }}
                   style={{ borderRadius:16, overflow:'hidden', cursor:'pointer', background:'#1a1a26', border:'1px solid rgba(255,255,255,.07)', transition:'all .25s' }}
                   onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor='#8b5cf6'; (e.currentTarget as HTMLElement).style.transform='translateY(-3px)' }}
                   onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor='rgba(255,255,255,.07)'; (e.currentTarget as HTMLElement).style.transform='' }}>
                <div style={{ aspectRatio:'1', display:'flex', alignItems:'center', justifyContent:'center', background: s.coverUrl ? `url(${s.coverUrl}) center/cover` : `linear-gradient(135deg,#8b5cf6,#3b82f6)` }}>
                  {!s.coverUrl && <span style={{ fontSize:32, color:'#fff' }}>🎵</span>}
                </div>
                <div style={{ padding:'10px 12px' }}>
                  <div style={{ fontSize:13, fontWeight:600, overflow:'hidden', whiteSpace:'nowrap', textOverflow:'ellipsis' }}>{s.title}</div>
                  <div style={{ fontSize:11, color:'rgba(255,255,255,.5)', marginTop:2 }}>{s.artist}</div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <style>{`
        @keyframes emotePulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.1)} }
        @keyframes pulse      { 0%,100%{opacity:1} 50%{opacity:.35} }
        @keyframes spinK      { to{transform:rotate(360deg)} }
        .spin-sm { width:22px; height:22px; border-radius:50%; border:3px solid rgba(139,92,246,.25); border-top-color:#8b5cf6; animation: spinK .75s linear infinite; }
      `}</style>
    </div>
  )
}
