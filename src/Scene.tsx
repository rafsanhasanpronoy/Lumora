import { useEffect, useRef } from 'react'
import './night.css'

export const COLORS = ['#f29a3f', '#e27465', '#86bb9d', '#a294cf']
export const SHAPES = [
  { name: 'Classic', d: 'M50 6C80 6 92 24 90 48L76 112H24L10 48C8 24 20 6 50 6Z' },
  { name: 'Round', d: 'M50 10C82 10 96 34 94 62C92 88 80 104 70 112H30C20 104 8 88 6 62C4 34 18 10 50 10Z' },
  { name: 'Tall', d: 'M50 4C74 4 82 16 80 34L72 112H28L20 34C18 16 26 4 50 4Z' },
]
const rng = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
const radial = (x: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) => {
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, color); g.addColorStop(1, 'transparent')
  x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2)
}

const cache: HTMLCanvasElement[] = []
export function sprite(style: number) {
  if (cache[style]) return cache[style]
  const color = COLORS[style % 4], shape = Math.floor(style / 4), half = [26, 20, 22][shape]
  const out = canvas(480, 600), o = out.getContext('2d')!, body = canvas(300, 372), x = body.getContext('2d')!, r = rng(style + 3)
  const fill = (paint: string | CanvasGradient) => { x.fillStyle = paint; x.fillRect(0, 0, 100, 124) }
  const ramp = (x1: number, y1: number, stops: [number, string][]) => { const g = x.createLinearGradient(0, 0, x1, y1); stops.forEach(v => g.addColorStop(...v)); return g }
  x.scale(3, 3); x.save(); x.clip(new Path2D(SHAPES[shape].d))
  fill(color)
  fill(ramp(0, 112, [[0, '#1c0600cc'], [.45, '#3a100055'], [.75, '#ffb03c33'], [1, '#fff0b8ee']]))
  for (let n = 0; n < 40; n++) radial(x, r() * 100, r() * 112, 5 + r() * 16, n % 2 ? '#ffd58a1c' : '#4a14001f')
  fill(ramp(100, 0, [[0, '#260800d0'], [.2, '#26080045'], [.45, '#ffe6a014'], [.8, '#26080050'], [1, '#260800d8']]))
  for (let n = 0; n < 70; n++) {
    const a = r() * 100, b = r() * 105, dx = (r() - .5) * 9, len = 5 + r() * 22
    for (const [shift, ink] of [[0, '#3d0f0030'], [.6, '#fff2c426']] as const) {
      x.strokeStyle = ink; x.lineWidth = .25 + r() * .5; x.beginPath(); x.moveTo(a + shift, b); x.quadraticCurveTo(a + dx + shift, b + len / 2, a + shift + dx * .3, b + len); x.stroke()
    }
  }
  x.lineWidth = .4; x.strokeStyle = '#5c1d0066'
  for (const k of [-30, -10, 14, 32]) { x.beginPath(); x.moveTo(50 + k * .1, 5); x.bezierCurveTo(50 + k * 1.3, 24, 50 + k * 1.3, 70, 50 + k * half / 40, 112); x.stroke() }
  for (let n = 0; n < 2600; n++) { x.fillStyle = n % 2 ? '#ffffff14' : '#3c10001c'; x.fillRect(r() * 100, r() * 112, .35, .4 + r() * 1.6) }
  x.restore()
  x.save(); x.beginPath(); x.ellipse(50, 112, half, 5, 0, 0, 7); x.clip(); fill('#c8641c'); radial(x, 50, 110, half, '#fff6cc'); x.restore()
  x.strokeStyle = '#4a1c08'; x.lineWidth = 1.1; x.beginPath(); x.ellipse(50, 112, half, 5, 0, 0, 7); x.stroke()
  x.lineWidth = .45; x.beginPath(); x.moveTo(50 - half, 112); x.lineTo(50 + half, 112); x.moveTo(50, 107); x.lineTo(50, 117); x.stroke()
  x.fillStyle = '#6b4a2a'; x.fillRect(46.5, 110.5, 7, 3)
  radial(x, 50, 105, 17, '#ffd36acc')
  for (const [w, h, ink] of [[4.5, 17, '#ffb340'], [2.4, 10, '#fffbe6']] as const) {
    x.fillStyle = ink; x.beginPath(); x.moveTo(50, 111 - h); x.bezierCurveTo(50 + w, 111 - h * .45, 50 + w, 111, 50, 111); x.bezierCurveTo(50 - w, 111, 50 - w, 111 - h * .45, 50, 111 - h); x.fill()
  }
  radial(o, 240, 345, 240, color + '44'); radial(o, 240, 420, 130, '#ffc46b33'); o.drawImage(body, 90, 105)
  return (cache[style] = out)
}

export function Fanush({ style, className = '' }: { style: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => { const x = ref.current!.getContext('2d')!; x.clearRect(0, 0, 320, 400); x.drawImage(sprite(style), 0, 0, 320, 400) }, [style])
  return <canvas ref={ref} width={320} height={400} className={'fanush ' + className} aria-hidden />
}

function backdrop(w: number, h: number, compact = false) {
  const c = canvas(w, h), x = c.getContext('2d')!, r = rng(42), u = Math.max(.55, Math.min(w / 1200, 1.6))
  const sky = x.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#030813'); sky.addColorStop(.38, '#091726'); sky.addColorStop(.7, '#142b3a'); sky.addColorStop(.88, '#243b43'); sky.addColorStop(1, '#07121c')
  x.fillStyle = sky; x.fillRect(0, 0, w, h)
  radial(x, w * .76, h * .23, Math.min(w, h) * .48, '#a9c5d018')
  radial(x, w * .76, h * .23, Math.min(w, h) * .2, '#d6d8d01a')
  for (let i = 0; i < (compact ? 150 : 430); i++) {
    const px = r() * w, py = r() * h * .66
    x.globalAlpha = .16 + r() * .58; x.fillStyle = r() > .88 ? '#f6d9b4' : '#dce8f2'
    const s = r() > .99 ? 1.8 : .35 + r() * .8; x.fillRect(px, py, s, s)
  }
  x.globalAlpha = 1
  const cloud = (cx: number, cy: number, rx: number, ry: number, opacity: number, warm = false) => {
    x.save(); x.globalAlpha = opacity; x.filter = `blur(${Math.max(7, 15 * u)}px)`
    const g = x.createLinearGradient(cx, cy - ry, cx, cy + ry)
    g.addColorStop(0, warm ? '#d4b18a00' : '#9db4c900')
    g.addColorStop(.35, warm ? '#bda88b35' : '#91aabe38')
    g.addColorStop(.72, warm ? '#7b716b2b' : '#425b7038')
    g.addColorStop(1, '#09152200')
    x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill(); x.restore()
  }
  const cloudRows = compact ? 5 : 9
  for (let row = 0; row < cloudRows; row++) {
    const y = h * (.25 + row * .065) + (r() - .5) * h * .045, count = compact ? 4 : 7
    for (let i = 0; i < count; i++) {
      const cx = (i / (count - 1)) * w + (r() - .5) * w * .12
      cloud(cx, y + (r() - .5) * h * .055, w * (.12 + r() * .13), h * (.025 + r() * .035), .18 + r() * .16, row > cloudRows - 3)
    }
  }
  cloud(w * .08, h * .72, w * .38, h * .075, .32)
  cloud(w * .92, h * .68, w * .4, h * .08, .3, true)
  cloud(w * .48, h * .82, w * .55, h * .065, .22)
  const horizon = h * .855
  const haze = x.createLinearGradient(0, horizon - h * .12, 0, horizon + h * .04)
  haze.addColorStop(0, '#9bb0ae00'); haze.addColorStop(.65, '#9bb0ae12'); haze.addColorStop(1, '#101e27aa')
  x.fillStyle = haze; x.fillRect(0, horizon - h * .12, w, h * .16)
  x.fillStyle = '#07121b'; x.beginPath(); x.moveTo(0, horizon)
  for (let px = 0; px <= w + 8; px += 8) {
    const ridge = horizon + Math.sin(px / (150 * u)) * 7 * u + Math.sin(px / (43 * u)) * 3 * u
    x.lineTo(px, ridge - (r() > .76 ? r() * 17 * u : 0))
  }
  x.lineTo(w, h); x.lineTo(0, h); x.closePath(); x.fill()
  for (let i = 0; i < (compact ? 12 : 28); i++) {
    const px = r() * w, py = horizon + 5 + r() * h * .045
    radial(x, px, py, 5 + r() * 8, r() > .5 ? '#e8b77a20' : '#a8c9d018')
    x.fillStyle = '#f1c98a55'; x.fillRect(px, py, 1, 1)
  }
  const ground = x.createLinearGradient(0, horizon, 0, h)
  ground.addColorStop(0, '#101f28'); ground.addColorStop(1, '#030911')
  x.fillStyle = ground; x.fillRect(0, horizon, w, h - horizon)
  return c
}
type SkyLantern = { id: string; style: number; seed: number; created_at: string }

function Night({ lanterns, className = '' }: { lanterns: SkyLantern[]; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null), list = useRef(lanterns)
  list.current = lanterns
  useEffect(() => {
    const c = ref.current!
    const x = c.getContext('2d', { alpha: false, desynchronized: true })
    if (!x) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const compact = matchMedia('(max-width: 700px)')
    let bg: HTMLCanvasElement
    let frame = 0
    let width = 0, height = 0, dpr = 1
    let running = false
    let lastPaint = 0
    const stars = Array.from({ length: 54 }, (_, i) => {
      const r = rng(8000 + i * 31)
      return { x: r(), y: r() * .76, radius: .35 + r() * 1.05, phase: r() * Math.PI * 2, speed: .25 + r() * .55 }
    })

    const size = () => {
      width = window.innerWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, compact.matches ? 1.1 : 1.5)
      c.width = Math.round(width * dpr)
      c.height = Math.round(height * dpr)
      c.style.width = width + 'px'
      c.style.height = height + 'px'
      x.setTransform(dpr, 0, 0, dpr, 0, 0)
      bg = backdrop(width, height, compact.matches)
    }

    const draw = (ms: number) => {
      const t = reduced.matches ? 0 : ms / 1000
      x.drawImage(bg, 0, 0, width, height)

      // Slow, low-contrast haze and tiny star variations give the sky a living atmosphere.
      if (!reduced.matches) {
        x.save()
        x.globalCompositeOperation = 'screen'
        x.globalAlpha = .24
        radial(x, width * (.28 + Math.sin(t * .035) * .035), height * .47, width * .34, '#7899b00c')
        radial(x, width * (.76 + Math.cos(t * .027) * .025), height * .58, width * .27, '#d6a87509')
        x.restore()
        x.save()
        stars.forEach(star => {
          const shimmer = .28 + (Math.sin(t * star.speed + star.phase) + 1) * .24
          x.globalAlpha = shimmer
          x.fillStyle = '#dce8f2'
          x.beginPath()
          x.arc(star.x * width, star.y * height, star.radius, 0, Math.PI * 2)
          x.fill()
        })
        x.restore()
      }

      // Draw distant lanterns first; nearer ones overlap them naturally.
      const current = list.current.slice(0, compact.matches ? 18 : 60).map(lantern => {
        const seed = Number.isFinite(lantern.seed) ? lantern.seed : 1
        const r = rng(Math.abs(seed % 2147483646) + 1)
        const depth = .12 + r() * .88
        const created = Date.parse(lantern.created_at)
        const speed = 3.2 + depth * 3.8 + r() * 1.2
        const travel = height * (.82 + depth * .42) + 100
        return { style: lantern.style, seed: lantern.seed, created, depth, x: r(), size: r(), phase: r() * Math.PI * 2, sway: .25 + r() * .5, turn: .012 + r() * .025, speed, travel }
      }).sort((a, b) => a.depth - b.depth)

      current.forEach((p) => {
        const style = p.style
        const depth = p.depth
        const perspective = .34 + depth * 1.08
        const scale = Math.min(1, width / 900 + .35)
        const s = (27 + p.size * 34) * perspective * scale
        const horizon = height * (.78 + depth * .04)
        const elapsed = Number.isFinite(p.created) ? Math.max(0, (Date.now() - p.created) / 1000) : 0
        const progress = (elapsed * p.speed) % p.travel
        const y = horizon + s * .35 - progress
        const wind = Math.sin(t * .19 + p.phase * .3) * (8 + depth * 13)
        const px = p.x * width + wind + Math.sin(t * p.sway + p.phase) * (5 + depth * 14)
        const rotation = Math.sin(t * .43 + p.phase) * p.turn + Math.sin(t * .13 + p.phase) * .018
        const far = depth < .28
        const alpha = far ? .42 + depth * .9 : .78 + depth * .22

        x.save()
        x.globalAlpha = alpha
        x.filter = far ? 'blur(.65px)' : 'none'
        x.translate(px, y + s * .6)
        x.rotate(rotation)
        x.globalCompositeOperation = 'lighter'
        radial(x, 0, s * .25, s * (.24 + depth * .12), depth > .68 ? '#ffb34a25' : '#ffbd6b18')
        x.globalCompositeOperation = 'source-over'
        x.drawImage(sprite(style), -s / 2, -s * .6, s, s * 1.25)
        x.globalCompositeOperation = 'lighter'
        radial(x, 0, s * .43, s * .075, '#ffd58a30')
        x.restore()

        // Faint, softened reflections only appear beneath the closest lanterns.
        const waterline = height * .84
        if (depth > .62 && y + s * .8 > waterline && y < height) {
          x.save()
          x.globalAlpha = .045 + depth * .035
          x.filter = 'blur(2px)'
          x.translate(px, waterline + Math.max(0, y + s * .8 - waterline) * .12)
          x.scale(1, -.24)
          x.drawImage(sprite(style), -s * .34, -s * .55, s * .68, s * .8)
          x.restore()
        }
      })
      x.filter = 'none'
      x.globalCompositeOperation = 'source-over'
      x.globalAlpha = 1
    }
    const tick = (ms: number) => {
      if (!running || document.hidden) return
      draw(ms)
      if (!reduced.matches) frame = requestAnimationFrame(tick)
    }
    const start = () => {
      if (running) return
      running = true
      draw(0)
      if (!reduced.matches && !document.hidden) frame = requestAnimationFrame(tick)
    }
    const stop = () => { running = false; cancelAnimationFrame(frame) }
    const refresh = () => {
      stop()
      size()
      start()
    }
    const visibility = () => {
      if (document.hidden) stop()
      else start()
    }
    size()
    start()
    window.addEventListener('resize', refresh, { passive: true })
    document.addEventListener('visibilitychange', visibility)
    reduced.addEventListener?.('change', refresh)
    compact.addEventListener?.('change', refresh)
    return () => {
      stop()
      window.removeEventListener('resize', refresh)
      document.removeEventListener('visibilitychange', visibility)
      reduced.removeEventListener?.('change', refresh)
      compact.removeEventListener?.('change', refresh)
    }
  }, [])
  return <canvas ref={ref} className={`night ${className}`} aria-hidden />
}

// left hand in profile: two far fingers, then forearm, palm, index finger and thumb
const FAR = ['M56 74C58 56 61 43 67 33C71 27 78 30 75 37C70 47 69 59 70 72Z', 'M60 72C64 55 70 41 78 30C83 25 89 29 85 35C78 45 75 56 74 70Z']
const HAND = 'M-4 152C10 132 24 112 40 98C48 90 52 80 58 68C64 54 73 41 84 32C90 28 96 32 92 38C85 47 80 56 77 66C77 70 78 73 80 74C85 68 89 61 96 58C102 57 104 63 100 67C94 75 90 87 80 99C70 108 60 120 54 152Z'

function Hand() {
  return <g className="left">
    {FAR.map((d, i) => <path key={d} d={d} fill="url(#skin)" opacity={.6 + i * .15} />)}
    <path d={HAND} fill="url(#skin)" stroke="url(#rim)" strokeWidth=".9" />
    <path d="M77 66C74 76 68 84 60 90M80 74C76 80 74 84 70 88" fill="none" stroke="#1a0a06" strokeWidth=".8" opacity=".6" />
  </g>
}

export function Release({ style }: { style: number }) {
  return <div className="release" aria-hidden>
    <Night lanterns={[]} className="release-night" />
    <Fanush style={style} className="flying" />
    <svg viewBox="0 0 240 150" className="hands">
      <defs>
        <radialGradient id="skin" gradientUnits="userSpaceOnUse" cx="112" cy="30" r="125"><stop stopColor="#d98a55" /><stop offset=".35" stopColor="#7a3f27" /><stop offset=".75" stopColor="#2b140d" /><stop offset="1" stopColor="#120806" /></radialGradient>
        <radialGradient id="rim" gradientUnits="userSpaceOnUse" cx="115" cy="30" r="90"><stop stopColor="#ffd9a0" /><stop offset="1" stopColor="#ffb060" stopOpacity="0" /></radialGradient>
      </defs>
      <Hand />
      <g transform="translate(240 0) scale(-1 1)"><Hand /></g>
    </svg>
  </div>
}

export default function Sky({ lanterns }: { lanterns: SkyLantern[] }) {
  return <div className="sky"><Night lanterns={lanterns.slice(0, 60)} /></div>
}