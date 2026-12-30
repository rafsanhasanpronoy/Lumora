import { useEffect, useRef, useState } from 'react'
import { sprite } from './Scene'
import './extras.css'

export type T = (en: string, bn: string) => string
// add ?test to the address to try midnight 10 seconds after loading
export const MIDNIGHT = location.search.includes('test') ? Date.now() + 10000 : new Date(2027, 0, 1).getTime()

let ctx: AudioContext | null = null, out: GainNode
function noise(seconds: number) {
  const b = ctx!.createBuffer(1, ctx!.sampleRate * seconds, ctx!.sampleRate), d = b.getChannelData(0)
  let last = 0
  for (let i = 0; i < d.length; i++) d[i] = last = (last + .02 * (Math.random() * 2 - 1)) / 1.02
  const s = ctx!.createBufferSource(); s.buffer = b; return s
}
export function setSound(on: boolean) {
  if (!ctx) {
    if (!on) return
    ctx = new AudioContext(); out = ctx.createGain(); out.connect(ctx.destination)
    const wind = noise(8), f = ctx.createBiquadFilter()
    wind.loop = true; f.frequency.value = 500; wind.connect(f).connect(out); wind.start()
  }
  ctx.resume(); out.gain.value = on ? .6 : 0
}
export function crackle() {
  if (!ctx) return
  for (let i = 0; i < 40; i++) {
    const s = noise(.05), g = ctx.createGain(), at = ctx.currentTime + Math.random() * 3
    g.gain.setValueAtTime(2 + Math.random() * 4, at); g.gain.exponentialRampToValueAtTime(.01, at + .04)
    s.connect(g).connect(out); s.start(at)
  }
}

export function Celebration() {
  const ref = useRef<HTMLCanvasElement>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const wait = MIDNIGHT - Date.now()
    if (wait < 0) return
    const a = setTimeout(() => setOn(true), wait), b = setTimeout(() => setOn(false), wait + 30000)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [])
  useEffect(() => {
    if (!on || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const c = ref.current!, x = c.getContext('2d')!, w = (c.width = innerWidth), h = (c.height = innerHeight)
    let sparks: { x: number; y: number; dx: number; dy: number; life: number; color: string }[] = [], frame = 0, n = 0
    const start = performance.now()
    const draw = (ms: number) => {
      x.clearRect(0, 0, w, h)
      if (n++ % 28 === 0) {
        const cx = w * (.1 + Math.random() * .8), cy = h * (.1 + Math.random() * .4), color = `hsl(${Math.random() * 360} 95% 68%)`
        for (let i = 0; i < 80; i++) { const a = Math.random() * 6.3, v = 1 + Math.random() * 4; sparks.push({ x: cx, y: cy, dx: Math.cos(a) * v, dy: Math.sin(a) * v, life: 1, color }) }
      }
      for (let i = 0; i < 40; i++) {
        const s = 40 + (i * 37) % 90
        x.drawImage(sprite((i * 5) % 12), ((i * .618) % 1) * w - s / 2, h + (i % 8) * 60 - ((ms - start) / 1000) * (30 + s * .6), s, s * 1.25)
      }
      sparks = sparks.filter(p => (p.life -= .012) > 0)
      for (const p of sparks) {
        p.x += p.dx; p.y += p.dy; p.dy += .035; p.dx *= .98
        x.globalAlpha = p.life; x.fillStyle = p.color; x.fillRect(p.x, p.y, 3, 3)
      }
      x.globalAlpha = 1
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [on])
  return on ? <canvas ref={ref} className="party" aria-hidden /> : null
}

export function saveCard(style: number, t: T) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350
  const x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, 0, 1350)
  g.addColorStop(0, '#040b18'); g.addColorStop(1, '#17333b'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350)
  x.fillStyle = '#e8f0ff'
  for (let i = 0; i < 260; i++) x.fillRect((i * 397) % 1080, (i * 631) % 1300, 1 + (i % 3), 1 + (i % 3))
  x.drawImage(sprite(style), 140, 80, 800, 1000)
  x.textAlign = 'center'; x.font = '600 56px "Hind Siliguri", Manrope, sans-serif'
  x.fillText(t('I released a wish for 2027', '২০২৭-এর জন্য আমি একটি ইচ্ছে উড়িয়েছি'), 540, 1150, 1000)
  x.fillStyle = '#ffd28a'; x.font = '36px Manrope, sans-serif'; x.fillText(`LUMORA  |  ${location.host}`, 540, 1240)
  const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = 'lumora-fanush.png'; a.click()
}

export function useHold(done: () => void) {
  const [heat, setHeat] = useState(0)
  const timer = useRef(0), from = useRef(0)
  const stop = () => { clearInterval(timer.current); from.current = 0; setHeat(0) }
  const start = () => {
    if (from.current) return
    from.current = Date.now()
    timer.current = window.setInterval(() => setHeat(Math.min(1, (Date.now() - from.current) / 1500)), 40)
  }
  const end = () => { const full = from.current && Date.now() - from.current >= 1500; stop(); if (full) done() }
  useEffect(() => stop, [])
  const key = (e: { key: string }) => e.key === ' ' || e.key === 'Enter'
  return { heat, events: {
    onPointerDown: (e: React.PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); start() }, onPointerUp: end, onPointerCancel: stop,
    onKeyDown: (e: React.KeyboardEvent) => { if (key(e)) { e.preventDefault(); start() } },
    onKeyUp: (e: React.KeyboardEvent) => { if (key(e)) end() },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  } }
}