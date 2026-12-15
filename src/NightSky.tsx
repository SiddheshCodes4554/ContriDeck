import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'

// Coordinates are in the landscape's native pixel grid. The sky, lake and
// fireflies have separate rhythms and stay aligned at every crop.
const stars = [
  [428, 39],
  [624, 139],
  [897, 48],
  [931, 264],
  [972, 190],
  [1100, 128],
  [1125, 25],
  [1167, 77],
  [1184, 121],
  [1255, 76],
  [1276, 170],
  [1444, 30],
  [1604, 54],
  [1687, 38],
  [1824, 73],
  [113, 164],
  [316, 64],
  [564, 254],
  [840, 168],
  [1064, 39],
]
const random = (i: number) => Math.abs(Math.sin(i * 74.117 + 4.32) * 12822.118) % 1
const media = () => matchMedia('(prefers-reduced-motion: reduce)')
export default function NightSky() {
  const layer = useRef<HTMLCanvasElement>(null)
  const [paused, setPaused] = useState(() => media().matches)
  const [heart, love] = useState(0)
  const time = useRef(0)
  useEffect(() => {
    const query = media()
    const sync = () => setPaused(query.matches)
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])
  useEffect(() => {
    if (!heart) return
    const t = setTimeout(() => love(0), 1400)
    return () => clearTimeout(t)
  }, [heart])
  useEffect(() => {
    const canvas = layer.current!,
      ctx = canvas.getContext('2d')
    if (!ctx || paused) return
    const target = { x: -1, y: -1 }
    const sparks: { x: number; y: number; start: number }[] = []
    const track = (e: PointerEvent) => {
      if (!visible || e.pointerType !== 'mouse') return
      const r = canvas.getBoundingClientRect(),
        x = ((e.clientX - r.left) * 1942) / r.width,
        y = ((e.clientY - r.top) * 809) / r.height
      if (x < 850 || x > 1942 || y < 0 || y > 809 || Math.hypot(x - target.x, y - target.y) < 20) return
      target.x = x
      target.y = y
      sparks.push({ x, y, start: time.current })
      if (sparks.length > 14) sparks.shift()
    }
    let frame = 0,
      last = 0,
      visible = false
    const spark = (x: number, y: number, s: number, alpha: number, color = '#fff6f4') => {
      x = Math.round(x)
      y = Math.round(y)
      s = Math.round(s)
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha))
      ctx.fillStyle = color
      ctx.fillRect(x - s, y - 1, 2 * s + 1, 3)
      ctx.fillRect(x - 1, y - s, 3, 2 * s + 1)
      if (s > 4) ctx.fillRect(x - 2, y - 2, 5, 5)
    }
    const render = (now: number) => {
      frame = requestAnimationFrame(render)
      if (last && now - last < 32) return
      time.current += last ? Math.min(0.08, (now - last) / 1000) : 0
      last = now
      const t = time.current
      ctx.clearRect(0, 0, 1942, 809)
      stars.forEach(([x, y], i) => {
        const p = (0.5 + 0.5 * Math.sin(t * (1.2 + random(i) * 1.5) + i * 9)) ** 4
        spark(x, y, 2 + p * 6, p * 0.78, '#fff')
      })
      for (let i = 0; i < 88; i++) {
        const p = random(i + 49),
          x = 35 + random(i) * 1860,
          y = random(i + 317) * 480
        spark(x, y, p > 0.86 ? 2 : 1, (0.24 + 0.21 * Math.sin(t * 2 + i)) * (x < 800 ? 0.5 : 1), '#dfd5ff')
      }
      // Each meteor has a short stepped tail, tapering to a single pixel.
      for (let i = 0; i < 3; i++) {
        const phase = (t + (0.55 + i * 3.6)) % 11.2
        if (phase > 1.55) continue
        const x = [1350, 1930, 1190][i] - phase * 345,
          y = [16, 29, 62][i] + phase * 135
        const p = Math.sin((phase / 1.55) * Math.PI)
        for (let j = 0; j < 86; j++) {
          ctx.fillStyle = j < 14 ? '#fffbff' : '#c6afff'
          ctx.globalAlpha = p * (1 - j / 86) ** 2
          ctx.fillRect(Math.floor(x + j * 2.6), Math.floor(y - j), 4, j < 21 ? 3 : 2)
        }
        spark(x, y, 6, p)
      }
      for (let i = 0; i < 49; i++) {
        const d = random(i + 44),
          w = 6 + random(i) * 38
        ctx.globalAlpha = 0.65 * (0.5 + 0.5 * Math.sin(t * 2.7 + i * 17)) ** 3
        ctx.fillStyle = i % 2 ? '#fff6c6' : '#ffc6f8'
        ctx.fillRect(
          1265 + (random(i + 93) - 0.5) * 205 + Math.sin(t + i) * 9,
          Math.round(636 + d * 145),
          w,
          2,
        )
      }
      for (let i = 0; i < 40; i++) {
        const a = t * (0.36 + random(i) * 0.58) + i * 61,
          x = 1380 + random(i + 6) * 575 + Math.cos(a) * 30,
          y = 451 + random(i + 95) * 260 + Math.sin(a * 1.6) * 34
        const intensity = (0.5 + 0.5 * Math.sin(a * 2)) ** 2
        ctx.shadowColor = '#ff93ea'
        ctx.shadowBlur = 10
        spark(x, y, i % 4 === 0 ? 4 : 1, intensity, i % 3 ? '#ffeab2' : '#efafff')
        ctx.shadowBlur = 0
      }
      for (const [i, s] of sparks.entries()) {
        const f = (t - s.start) / 0.8
        if (f < 1) spark(s.x + Math.sin(i * 19) * f * 20, s.y - f * 43, 6 * (1 - f), 1 - f)
      }
      ctx.globalAlpha = 1
    }
    const schedule = () => {
      cancelAnimationFrame(frame)
      last = 0
      if (visible && !document.hidden) frame = requestAnimationFrame(render)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      schedule()
    })
    observer.observe(canvas)
    window.addEventListener('pointermove', track, { passive: true })
    document.addEventListener('visibilitychange', schedule)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', track)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [paused])
  return (
    <>
      <div className="horizon">
        <div className="night-art">
          <img src="/night.webp" fetchPriority="high" alt="" width="1942" height="809" />
          <canvas width="1942" height="809" ref={layer} aria-hidden />
          <button
            type="button"
            className="moon-cat"
            aria-label="Pet the cat"
            title="Pet the cat"
            onClick={() => love(Date.now())}
          >
            {heart > 0 && (
              <svg key={heart} aria-hidden className="cat-love" viewBox="0 0 13 11">
                <path
                  fill="#ed579c"
                  stroke="#63244e"
                  strokeWidth=".6"
                  d="M1 1h4v1h1v1h1V2h1V1h4v1h1v4h-1v1h-1v1H9v1H8v1H7v1H6v-1H5V9H4V8H2V7H1V6H0V2h1Z"
                />
                <path fill="white" d="M2 2h2v1H3v1H2Z" />
              </svg>
            )}
          </button>
        </div>
      </div>
      <button
        className="scene-control"
        aria-label={paused ? 'Play landscape animation' : 'Pause landscape animation'}
        title={paused ? 'Play animation' : 'Pause animation'}
        onClick={() => setPaused(!paused)}
      >
        {paused ? <Play /> : <Pause />}
      </button>
    </>
  )
}
