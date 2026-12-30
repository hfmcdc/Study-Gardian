import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { createDetector, Kind } from './detect'
import { loadVision } from './vision'
import './style.css'

const SAY: Record<Kind, [string, string]> = {
  device: ['Let’s put the device away. You’ve got this.', 'Put the device away now.'],
  eyes: ['Feeling sleepy? Sit up and take a breath.', 'Open your eyes and get up for a moment.'],
  missing: ['Come back when you’re ready.', 'Return to your desk now.'],
  head: ['Let’s look back at your work.', 'Focus on your work now.'] }
type Session = { id: string; date: string; seconds: number; distracted: number; reminders: number }
const read = (): Session[] => { try { return JSON.parse(localStorage.getItem('sessions') || '[]') } catch { return [] } }
const clock = (s: number) => [s / 3600, (s / 60) % 60, s % 60].map(n => String(Math.floor(n)).padStart(2, '0')).join(':')

function App() {
  const video = useRef<HTMLVideoElement>(null)
  const live = useRef({ run: 0, stream: null as MediaStream | null, timer: 0, turn: 0.5, base: 0.5 })
  const stats = useRef({ seconds: 0, distracted: 0, reminders: 0 })
  const detector = useRef(createDetector())
  const [state, setState] = useState<'idle' | 'loading' | 'on' | 'paused' | 'done'>('idle')
  const [minutes, setMinutes] = useState(0) // 0 = stopwatch
  const [seconds, setSeconds] = useState(0)
  const [status, setStatus] = useState('Focused')
  const [error, setError] = useState('')
  const [history, setHistory] = useState(read)
  const [goal, setGoal] = useState(() => Number(localStorage.getItem('goal')) || 120)

  function release() {
    live.current.run++
    clearInterval(live.current.timer)
    live.current.stream?.getTracks().forEach(t => { t.onended = null; t.stop() })
    live.current.stream = null
    speechSynthesis.cancel()
    detector.current.reset()
  }
  useEffect(() => release, [])

  async function begin(limit: number) {
    release()
    const run = live.current.run
    setError(''); setState('loading')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true })
      if (run !== live.current.run) return stream.getTracks().forEach(t => t.stop())
      live.current.stream = stream
      stream.getVideoTracks()[0].onended = () => { release(); setState('paused'); setError('Camera disconnected. Reconnect it, then press Resume.') }
      video.current!.srcObject = stream
      await video.current!.play()
      const look = await loadVision()
      if (run !== live.current.run) return
      setState('on')
      let prev = Date.now()
      live.current.timer = window.setInterval(() => {
        const now = Date.now(), dt = (now - prev) / 1000; prev = now
        const s = stats.current
        s.seconds += dt
        const r = look(video.current!, live.current.base)
        live.current.turn = r.turn
        const { active, remind } = detector.current.step(r.flags, now)
        if (active) s.distracted += dt; else speechSynthesis.cancel()
        setStatus(active === 'device' ? 'Phone or device detected' : active ? 'Possible distraction' : 'Focused')
        if (remind) {
          s.reminders++
          speechSynthesis.cancel()
          const u = new SpeechSynthesisUtterance(SAY[remind.kind][remind.strict ? 1 : 0]); u.lang = 'en-US'
          speechSynthesis.speak(u)
        }
        setSeconds(s.seconds)
        if (limit && s.seconds >= limit) { release(); setState('done') }
      }, 400)
    } catch (e) {
      if (run !== live.current.run) return
      release(); setState(stats.current.seconds ? 'paused' : 'idle')
      setError(`Could not start the camera or detection (${(e as Error).message}). Check camera permission and your connection.`)
    }
  }
  function save(list: Session[]) { setHistory(list); localStorage.setItem('sessions', JSON.stringify(list)) }
  function stop() {
    release()
    const s = stats.current
    if (s.seconds >= 1) save([{ id: crypto.randomUUID(), date: new Date().toISOString(), ...s }, ...history])
    stats.current = { seconds: 0, distracted: 0, reminders: 0 }
    setSeconds(0); setState('idle'); setStatus('Focused')
  }
  const target = minutes * 60
  const today = history.filter(h => new Date(h.date).toDateString() === new Date().toDateString()).reduce((a, h) => a + h.seconds, 0)
  const focus = (h: Session) => Math.round(100 * (1 - h.distracted / h.seconds))

  return <main>
    <h1>Study Guardian</h1>
    <section className="room">
      <p className="time">{clock(target ? Math.max(0, Math.ceil(target - seconds)) : seconds)}</p>
      <p role="status">{state === 'on' ? `Camera active. ${status}` : state === 'loading' ? 'Starting camera…' : 'Camera off'}</p>
      <video ref={video} muted playsInline hidden={state !== 'on'} />
      {state === 'idle' && <label>Timer minutes (0 for stopwatch) <input type="number" min="0" value={minutes} onChange={e => setMinutes(Math.max(0, +e.target.value))} /></label>}
      <div>
        {state === 'idle' && <button onClick={() => begin(target)}>Start</button>}
        {state === 'on' && <><button onClick={() => { release(); setState('paused') }}>Take a break</button>
          <button onClick={() => { live.current.base = live.current.turn }}>Calibrate (look at screen)</button></>}
        {state === 'paused' && <button onClick={() => begin(target)}>Resume</button>}
        {state !== 'idle' && <button onClick={stop}>Stop and save</button>}
      </div>
      {state === 'done' && <div role="alertdialog"><p>Time’s up. What next?</p>
        <button onClick={() => { setMinutes(0); begin(0) }}>Keep studying</button>
        <button onClick={stop}>Finish</button></div>}
      {error && <p role="alert">{error}</p>}
    </section>
    <section>
      <h2>Today: {clock(today)}</h2>
      <label>Daily goal in minutes <input type="number" min="1" value={goal} onChange={e => { setGoal(+e.target.value); localStorage.setItem('goal', e.target.value) }} /></label>
      <progress value={today} max={goal * 60 || 1} />
      <h2>Sessions</h2>
      {history.length === 0 && <p>Press Start to record your first session.</p>}
      <ul>{history.map(h => <li key={h.id}>{new Date(h.date).toLocaleString()}: {clock(h.seconds)}, {focus(h)}% focus, {h.reminders} reminders</li>)}</ul>
      {history.length > 0 && <button onClick={() => confirm('Delete all history on this device?') && save([])}>Delete history</button>}
    </section>
  </main>
}
createRoot(document.getElementById('root')!).render(<App />)
