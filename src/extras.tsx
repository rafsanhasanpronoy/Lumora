import { useEffect, useRef, useState } from 'react'
import { sprite } from './Scene'
import './extras.css'

export type T = (en: string, bn: string) => string
// add ?test to the address to try midnight 10 seconds after loading
export const MIDNIGHT = location.search.includes('test') ? Date.now() + 10000 : new Date(2027, 0, 1).getTime()

let ctx: AudioContext | null = null
let out: GainNode | null = null
let chimeTimer: number | undefined

function noise(seconds: number) {
  const buffer = ctx!.createBuffer(1, Math.floor(ctx!.sampleRate * seconds), ctx!.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < data.length; i++) data[i] = last = (last + .018 * (Math.random() * 2 - 1)) / 1.018
  const source = ctx!.createBufferSource()
  source.buffer = buffer
  return source
}

function playDistantChime() {
  if (!ctx || !out || ctx.state !== 'running') return
  const now = ctx.currentTime
  const notes = [523.25, 659.25, 783.99, 587.33, 698.46]
  const frequency = notes[Math.floor(Math.random() * notes.length)]
  const oscillator = ctx.createOscillator()
  const envelope = ctx.createGain()
  const tone = ctx.createBiquadFilter()
  oscillator.type = 'sine'
  oscillator.frequency.setValueAtTime(frequency, now)
  tone.type = 'lowpass'
  tone.frequency.value = 1500
  envelope.gain.setValueAtTime(.0001, now)
  envelope.gain.exponentialRampToValueAtTime(.12, now + .12)
  envelope.gain.exponentialRampToValueAtTime(.0001, now + 3.2)
  oscillator.connect(tone).connect(envelope).connect(out)
  oscillator.start(now)
  oscillator.stop(now + 3.3)
}

function createAmbience() {
  if (!ctx || !out) return
  // Low, filtered wind with enough level to remain audible on phone speakers.
  const lowWind = noise(10)
  const lowFilter = ctx.createBiquadFilter()
  const lowGain = ctx.createGain()
  lowWind.loop = true
  lowFilter.type = 'lowpass'
  lowFilter.frequency.value = 390
  lowFilter.Q.value = .45
  lowGain.gain.value = 1.1
  lowWind.connect(lowFilter).connect(lowGain).connect(out)
  lowWind.start()

  // A soft airy layer adds width to the wind.
  const highWind = noise(9)
  const highFilter = ctx.createBiquadFilter()
  const highGain = ctx.createGain()
  highWind.loop = true
  highFilter.type = 'bandpass'
  highFilter.frequency.value = 1050
  highFilter.Q.value = .35
  highGain.gain.value = .12
  highWind.connect(highFilter).connect(highGain).connect(out)
  highWind.start()

  // Slow modulation keeps the wind from feeling like a static recording.
  const movement = ctx.createOscillator()
  const movementGain = ctx.createGain()
  movement.type = 'sine'
  movement.frequency.value = .075
  movementGain.gain.value = .12
  movement.connect(movementGain).connect(lowGain.gain)
  movement.start()
}

export async function setSound(on: boolean): Promise<boolean> {
  if (on) {
    try {
      if (!ctx) {
        const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!AudioContextClass) return false
        ctx = new AudioContextClass()
        out = ctx.createGain()
        out.gain.value = 0
        out.connect(ctx.destination)
        createAmbience()
      }
      if (!out) return false
      // Call resume directly from the tap, then wait for iOS Chrome to actually start it.
      await ctx.resume()
      if (ctx.state !== 'running') return false
      out.gain.cancelScheduledValues(ctx.currentTime)
      out.gain.setTargetAtTime(.68, ctx.currentTime, .25)
      // Give immediate audible feedback instead of waiting several seconds for the first chime.
      playDistantChime()
      if (chimeTimer === undefined) chimeTimer = window.setInterval(playDistantChime, 16000)
      return true
    } catch (error) {
      console.warn('LUMORA audio could not start:', error)
      return false
    }
  }
  if (ctx && out) {
    out.gain.cancelScheduledValues(ctx.currentTime)
    out.gain.setTargetAtTime(0, ctx.currentTime, .2)
  }
  if (chimeTimer !== undefined) window.clearInterval(chimeTimer)
  chimeTimer = undefined
  return true
}

export function crackle() {
  if (!ctx) return
  for (let i = 0; i < 40; i++) {
    const s = noise(.05), g = ctx.createGain(), at = ctx.currentTime + Math.random() * 3
    g.gain.setValueAtTime(.16 + Math.random() * .12, at); g.gain.exponentialRampToValueAtTime(.001, at + .06)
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

export async function saveCard(style: number, t: T) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350
  const x = c.getContext('2d')
  if (!x) throw new Error('Could not create the keepsake image.')
  const g = x.createLinearGradient(0, 0, 0, 1350)
  g.addColorStop(0, '#040b18'); g.addColorStop(1, '#17333b'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350)
  x.fillStyle = '#e8f0ff'
  for (let i = 0; i < 260; i++) x.fillRect((i * 397) % 1080, (i * 631) % 1300, 1 + (i % 3), 1 + (i % 3))
  x.drawImage(sprite(style), 140, 80, 800, 1000)
  x.textAlign = 'center'; x.font = '600 56px "Hind Siliguri", Manrope, sans-serif'
  x.fillText(t('I released a wish for 2027', '২০২৭-এর জন্য আমি একটি ইচ্ছে উড়িয়েছি'), 540, 1150, 1000)
  x.fillStyle = '#ffd28a'; x.font = '36px Manrope, sans-serif'; x.fillText(`LUMORA  |  ${location.host}`, 540, 1240)

  const blob = await new Promise<Blob>((resolve, reject) => {
    c.toBlob(file => file ? resolve(file) : reject(new Error('Could not export the keepsake image.')), 'image/png')
  })
  const file = new File([blob], 'lumora-fanush.png', { type: 'image/png' })

  // Mobile browsers (including iPhone Chrome) should use the native share sheet
  // so the user can save the PNG to Photos or Files without navigating to a data URL.
  if (typeof navigator.share === 'function' && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'My LUMORA keepsake' })
      return
    } catch (error) {
      // Closing the share sheet is a user choice, not a failed download.
      if (error instanceof DOMException && error.name === 'AbortError') return
    }
  }

  // Standard downloadable blob for desktop browsers and browsers without file sharing.
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'lumora-fanush.png'
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 60000)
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