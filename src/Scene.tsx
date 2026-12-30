import { useEffect, useRef, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Stars } from '@react-three/drei'
import * as THREE from 'three'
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

function backdrop(w: number, h: number) {
  const c = canvas(w, h), x = c.getContext('2d')!, r = rng(42), u = Math.max(.55, Math.min(w / 1200, 1.6))
  const sky = x.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#040b18'); sky.addColorStop(.6, '#0b2539'); sky.addColorStop(.85, '#17333b')
  x.fillStyle = sky; x.fillRect(0, 0, w, h)
  const way = (t: number, spread: number) => [w * (.4 + t * .22) + (r() - .5) * spread, h * t * .85 + (r() - .5) * spread] as const
  for (let i = 0; i < 260; i++) { const [a, b] = way(r(), 130 * u); radial(x, a, b, (15 + r() * 55) * u, ['#7f9fb814', '#c9ad9212', '#4a6f9516'][i % 3]) }
  for (let i = 0; i < 90; i++) { const [a, b] = way(r(), 60 * u); radial(x, a, b, (6 + r() * 24) * u, '#06101c55') }
  for (let i = 0; i < 2600; i++) {
    const [a, b] = i < 1400 ? way(r(), 260 * u * r()) : [r() * w, r() * h * .85]
    x.globalAlpha = .2 + r() * .7; x.fillStyle = r() > .85 ? '#ffe3c2' : '#e8f0ff'
    const s = r() > .985 ? 2.2 : .4 + r(); x.fillRect(a, b, s, s)
  }
  x.globalAlpha = 1
  const shore = h * .84
  const layers = [['#122c3a', .74, 26, 170], ['#0b1e29', .785, 18, 110], ['#050f16', .825, 8, 60]] as const
  layers.forEach(([color, base, amp, wave], n) => {
    const y = (px: number) => h * base + Math.sin(px / wave + n * 2) * amp + Math.sin(px / (wave * .37) + n) * amp * .35
    x.fillStyle = color; x.beginPath(); x.moveTo(0, shore); for (let px = 0; px <= w + 6; px += 6) x.lineTo(px, y(px)); x.lineTo(w, shore); x.fill()
    if (n === 2) for (let px = 0; px < w; px += 4 + r() * 7) {
      const tall = (5 + r() * 18) * u
      x.beginPath(); x.moveTo(px - tall * .18, y(px) + 2); x.lineTo(px, y(px) - tall); x.lineTo(px + tall * .18, y(px) + 2); x.fill()
    }
    radial(x, w * (.25 + n * .25), h * base + 20, w * .3, '#6f93a314')
  })
  const water = x.createLinearGradient(0, shore, 0, h); water.addColorStop(0, '#102a38'); water.addColorStop(1, '#030a12')
  x.fillStyle = water; x.fillRect(0, shore, w, h - shore)
  for (let n = 0; n < 160; n++) { x.fillStyle = r() > .9 ? '#ffd9a022' : '#a8c4d418'; x.fillRect(r() * w, shore + r() * (h - shore), 8 + r() * 50, 1) }
  return c
}

function Night({ styles }: { styles: number[] }) {
  const ref = useRef<HTMLCanvasElement>(null), list = useRef(styles)
  list.current = styles
  useEffect(() => {
    const c = ref.current!, x = c.getContext('2d')!, still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let bg: HTMLCanvasElement, frame = 0
    const size = () => { c.width = innerWidth; c.height = innerHeight; bg = backdrop(innerWidth, innerHeight) }
    const draw = (ms: number) => {
      const t = still ? 0 : ms / 1000, w = c.width, h = c.height
      x.drawImage(bg, 0, 0)
      list.current.forEach((style, i) => {
        const r = rng(i * 977 + 11); r(); r()
        const near = i % 9 === 0, s = (near ? 130 + r() * 90 : 34 + r() * 60) * Math.min(1, w / 900 + .35)
        const span = h * .8 + s, y = span - ((r() * span + t * (5 + s * .08)) % span) - s
        const px = ((i * .618 + .07) % 1) * w + Math.sin(t * .3 + i) * 14
        x.globalAlpha = near ? 1 : .88 + .12 * Math.sin(t * 3 + i)
        x.save(); x.translate(px, y + s * .6); x.rotate(Math.sin(t * .5 + i) * .05)
        x.drawImage(sprite(style), -s / 2, -s * .6, s, s * 1.25)
        x.globalCompositeOperation = 'lighter'
        radial(x, 0, s * .28, s * (.2 + .025 * Math.sin(t * 11 + i) + .015 * Math.sin(t * 23 + i * 3)), '#ffb45055')
        x.restore()
        const mirror = h * .84 + (h * .84 - y - s * .9) * .2
        if (mirror < h) { x.globalAlpha = .14; x.drawImage(sprite(style), px - s / 2, mirror, s, s * .6) }
      })
      x.globalAlpha = 1
      if (!still) frame = requestAnimationFrame(draw)
    }
    const resize = () => { size(); if (still) draw(0) }
    size(); frame = requestAnimationFrame(draw); addEventListener('resize', resize)
    return () => { cancelAnimationFrame(frame); removeEventListener('resize', resize) }
  }, [])
  return <canvas ref={ref} className="night" aria-hidden />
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
    <Night styles={[]} />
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


function Lantern3D({ index, style, count }: { index: number; style: number; count: number }) {
  const group = useRef<THREE.Group>(null)
  const materialColor = COLORS[style % COLORS.length]
  const profile = useMemo(() => [
    new THREE.Vector2(0, -1.12), new THREE.Vector2(.43, -1.08),
    new THREE.Vector2(.62, -.65), new THREE.Vector2(.72, -.05),
    new THREE.Vector2(.66, .55), new THREE.Vector2(.48, .94),
    new THREE.Vector2(0, 1.02),
  ], [])
  const geometry = useMemo(() => new THREE.LatheGeometry(profile, 32), [profile])
  useFrame(({ clock }) => {
    if (!group.current) return
    const t = clock.elapsedTime
    const phase = index * 1.731
    const spread = count > 1 ? index / (count - 1) : .5
    group.current.position.x = (spread - .5) * 13 + Math.sin(t * .22 + phase) * (.45 + (index % 3) * .15)
    group.current.position.y = -2.4 + ((t * (.22 + (index % 4) * .035) + index * 1.31) % 8.2)
    group.current.position.z = -1.5 - (index % 7) * 1.12
    group.current.rotation.z = Math.sin(t * .48 + phase) * .11
    group.current.rotation.x = Math.cos(t * .3 + phase) * .045
  })
  const scale = .35 + (index % 4) * .11
  return <group ref={group} scale={scale}>
    <mesh geometry={geometry}>
      <meshPhysicalMaterial color={materialColor} emissive={materialColor} emissiveIntensity={.34} roughness={.72} metalness={.04} side={THREE.DoubleSide} transparent opacity={.9} />
    </mesh>
    <mesh position={[0, -1.02, 0]}>
      <cylinderGeometry args={[.48, .48, .055, 32]} />
      <meshStandardMaterial color="#8a4a20" emissive="#ff9c38" emissiveIntensity={1.4} />
    </mesh>
    <mesh position={[0, -.63, 0]}>
      <coneGeometry args={[.13, .43, 12]} />
      <meshBasicMaterial color="#fff0b4" />
    </mesh>
    <pointLight position={[0, -.55, 0]} color="#ffad50" intensity={2.2} distance={5} decay={2} />
  </group>
}

function Landscape() {
  const terrain = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(90, 28, 140, 42)
    const pos = geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getY(i)
      const ridge = Math.sin(x * .105) * .65 + Math.sin(x * .29 + 1.4) * .24
      const depth = Math.max(0, (z + 14) / 28)
      pos.setZ(i, ridge * depth + Math.sin(x * .055 + z * .12) * .13)
    }
    geometry.computeVertexNormals()
    return geometry
  }, [])
  return <>
    <mesh geometry={terrain} position={[0, -2.45, -13]} rotation={[-Math.PI / 2, 0, 0]}>
      <meshStandardMaterial color="#102b37" roughness={1} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.72, -1]}>
      <planeGeometry args={[100, 100]} />
      <meshPhysicalMaterial color="#071a29" roughness={.24} metalness={.42} />
    </mesh>
    <pointLight position={[4, 1, -5]} color="#d79b62" intensity={12} distance={24} />
  </>
}

function CameraDrift() {
  useFrame(({ camera, clock }) => {
    const t = clock.elapsedTime
    camera.position.x = Math.sin(t * .11) * .28
    camera.position.y = 2.1 + Math.sin(t * .17) * .12
    camera.lookAt(0, 1.1, -5)
  })
  return null
}

export function SkyScene({ styles = [], home = false }: { styles?: number[]; home?: boolean }) {
  const count = home ? 13 : Math.max(18, Math.min(styles.length, 70))
  const lanternStyles = home ? Array.from({ length: count }, (_, i) => [0, 5, 2, 8][i % 4]) : (styles.length ? styles : Array.from({ length: count }, (_, i) => [0, 5, 2, 8][i % 4]))
  return <div className={home ? 'scene3d scene3d-home' : 'scene3d'} aria-hidden="true">
    <Canvas camera={{ position: [0, 2.1, 10], fov: 48 }} dpr={[1, 1.6]} gl={{ antialias: true, alpha: true }} onCreated={({ gl }) => gl.setClearColor('#071426', 1)}>
      <color attach="background" args={['#071426']} />
      <fog attach="fog" args={['#091a2b', 13, 34]} />
      <ambientLight intensity={.72} />
      <directionalLight position={[-5, 8, 4]} intensity={1.25} color="#9eb9d2" />
      <pointLight position={[0, 5, -8]} intensity={18} color="#d59c69" distance={30} />
      <Stars radius={75} depth={48} count={1800} factor={3} saturation={.15} fade speed={.22} />
      <Landscape />
      <CameraDrift />
      {lanternStyles.map((style, index) => <Lantern3D key={index} index={index} style={style} count={lanternStyles.length} />)}
    </Canvas>
  </div>
}

export default function Sky({ styles }: { styles: number[] }) {
  return <SkyScene styles={styles} />
}
