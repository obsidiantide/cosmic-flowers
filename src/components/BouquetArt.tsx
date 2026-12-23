import { memo } from 'react'

/**
 * Procedural bouquet illustration used until real product photos are added.
 * The same id + palette always produces the same picture.
 */

function rng(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

function shade(hex: string, amt: number) {
  const n = parseInt(hex.replace('#', ''), 16)
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt * 255)))
  const r = c((n >> 16) & 255)
  const g = c((n >> 8) & 255)
  const b = c(n & 255)
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`
}

type Head = { x: number; y: number; r: number; color: string; kind: 'rose' | 'peony' | 'daisy' | 'tulip'; rot: number }

function Rose({ x, y, r, color, rot }: Head) {
  const dark = shade(color, -0.18)
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <circle r={r} fill={color} />
      <path
        d={`M${-r * 0.75} ${r * 0.1} Q 0 ${r * 1.05} ${r * 0.75} ${r * 0.1}`}
        fill="none"
        stroke={dark}
        strokeWidth={r * 0.09}
        strokeLinecap="round"
      />
      <path
        d={`M${-r * 0.55} ${-r * 0.2} Q ${-r * 0.1} ${r * 0.55} ${r * 0.5} ${-r * 0.05}`}
        fill="none"
        stroke={dark}
        strokeWidth={r * 0.08}
        strokeLinecap="round"
      />
      <path
        d={`M${-r * 0.28} ${-r * 0.32} Q ${r * 0.05} ${r * 0.18} ${r * 0.3} ${-r * 0.3}`}
        fill="none"
        stroke={dark}
        strokeWidth={r * 0.07}
        strokeLinecap="round"
      />
      <circle r={r * 0.14} cy={-r * 0.12} fill={dark} />
    </g>
  )
}

function Peony({ x, y, r, color, rot }: Head) {
  const light = shade(color, 0.12)
  const dark = shade(color, -0.12)
  const petals = Array.from({ length: 9 }, (_, i) => (i / 9) * Math.PI * 2)
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      {petals.map((a, i) => (
        <circle key={i} cx={Math.cos(a) * r * 0.55} cy={Math.sin(a) * r * 0.55} r={r * 0.5} fill={i % 2 ? color : dark} />
      ))}
      <circle r={r * 0.62} fill={light} />
      {petals.slice(0, 5).map((a, i) => (
        <circle key={i} cx={Math.cos(a + 0.4) * r * 0.25} cy={Math.sin(a + 0.4) * r * 0.25} r={r * 0.26} fill={color} />
      ))}
      <circle r={r * 0.16} fill={dark} />
    </g>
  )
}

function Daisy({ x, y, r, color, rot }: Head) {
  const petals = Array.from({ length: 12 }, (_, i) => (i / 12) * 360)
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      {petals.map((a) => (
        <ellipse key={a} rx={r * 0.22} ry={r * 0.55} cy={-r * 0.5} fill={color} transform={`rotate(${a})`} />
      ))}
      <circle r={r * 0.36} fill="#ffcf3f" />
      <circle r={r * 0.36} fill="none" stroke="#e59a12" strokeWidth={r * 0.08} strokeDasharray="2 3" />
    </g>
  )
}

function Tulip({ x, y, r, color, rot }: Head) {
  const dark = shade(color, -0.15)
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d={`M${-r * 0.8} ${-r * 0.3} Q ${-r * 0.9} ${r * 0.9} 0 ${r} Q ${r * 0.9} ${r * 0.9} ${r * 0.8} ${-r * 0.3} L ${r * 0.4} ${-r * 0.05} L 0 ${-r * 0.75} L ${-r * 0.4} ${-r * 0.05} Z`} fill={color} />
      <path d={`M 0 ${-r * 0.75} Q ${-r * 0.2} ${r * 0.3} 0 ${r}`} fill="none" stroke={dark} strokeWidth={r * 0.08} />
    </g>
  )
}

const renderers = { rose: Rose, peony: Peony, daisy: Daisy, tulip: Tulip }

type Props = { id: string; palette: string[]; kind?: 'bouquet' | 'box'; className?: string }

function BouquetArtInner({ id, palette, kind = 'bouquet', className }: Props) {
  const r = rng(id)
  const colors = palette.length ? palette : ['#8f6bff']
  const pick = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)]
  const kinds: Head['kind'][] = id.includes('tulip')
    ? ['tulip']
    : id.includes('chrysanthemum') || id === 'birthday-comet' || id === 'supernova' || id === 'leo'
      ? ['daisy', 'daisy', 'rose']
      : ['rose', 'rose', 'peony']
  const isBox = kind === 'box'

  const heads: Head[] = []
  const cx = 200
  const cy = isBox ? 230 : 205
  const spread = isBox ? 105 : 115
  const count = isBox ? 14 : 11
  let tries = 0
  while (heads.length < count && tries < 600) {
    tries++
    const a = r() * Math.PI * 2
    const d = Math.sqrt(r()) * spread
    const x = cx + Math.cos(a) * d
    const y = cy + Math.sin(a) * d * (isBox ? 0.42 : 0.8)
    const rad = 26 + r() * 16
    if (heads.some((h) => Math.hypot(h.x - x, h.y - y) < (h.r + rad) * 0.78)) continue
    heads.push({ x, y, r: rad, color: pick(colors), kind: pick(kinds), rot: r() * 360 })
  }
  heads.sort((a, b) => a.y - b.y)

  const leaves = Array.from({ length: 9 }, () => {
    const a = Math.PI + r() * Math.PI
    return {
      x: cx + Math.cos(a) * (spread + 10),
      y: cy + Math.sin(a) * (spread * 0.7) + 20,
      rot: (a * 180) / Math.PI + 90,
      s: 0.8 + r() * 0.5,
    }
  })
  const fillers = Array.from({ length: 26 }, () => {
    const a = r() * Math.PI * 2
    const d = spread * (0.6 + r() * 0.5)
    return { x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d * (isBox ? 0.45 : 0.8), r: 2.5 + r() * 3 }
  })
  const stars = Array.from({ length: 22 }, () => ({ x: r() * 400, y: r() * 500, r: 0.6 + r() * 1.6, o: 0.3 + r() * 0.6 }))
  const paper = pick(['#f3e6d4', '#e8defa', '#1f1838', '#f6d9e6', '#dfeaf5'])
  const paperDark = shade(paper, -0.1)
  const ribbon = shade(colors[0], -0.1)
  const glow = colors[1] ?? colors[0]
  const gid = `g-${id}`
  const phase = { '--at': `${(-9 * (0.05 + r() * 0.4)).toFixed(2)}s` } as React.CSSProperties

  return (
    <svg viewBox="0 0 400 500" className={className} role="img" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id={`${gid}-bg`} cx="50%" cy="42%" r="70%">
          <stop offset="0%" stopColor={glow} stopOpacity="0.55" />
          <stop offset="60%" stopColor={glow} stopOpacity="0.12" />
          <stop offset="100%" stopColor={glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="500" fill={`url(#${gid}-bg)`} />
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="currentColor" opacity={s.o * 0.6} />
      ))}
      <g transform="translate(200 220) rotate(-14)">
        <ellipse rx="185" ry="48" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.5" />
        {/* two sine movements a quarter apart make an orbit */}
        <g className="moon-x" style={phase}>
          <circle className="moon-y" style={phase} r="9" fill={colors[0]} opacity="0.85" />
        </g>
      </g>
      <g className="sway">

      {isBox ? (
        <g>
          <path d="M 80 235 L 80 430 Q 200 480 320 430 L 320 235 Z" fill={paper} />
          <path d="M 80 235 L 80 430 Q 200 480 320 430 L 320 235" fill="none" stroke={paperDark} strokeWidth="3" />
          <rect x="80" y="380" width="240" height="14" fill={ribbon} opacity="0.9" />
          <ellipse cx="200" cy="235" rx="120" ry="40" fill={paperDark} />
        </g>
      ) : (
        <g>
          {leaves.map((l, i) => (
            <ellipse key={i} cx={l.x} cy={l.y} rx={14 * l.s} ry={40 * l.s} fill={i % 2 ? '#5f9a6e' : '#7fb88a'} transform={`rotate(${l.rot} ${l.x} ${l.y})`} />
          ))}
          <path d="M 70 250 L 200 470 L 330 250 Q 200 300 70 250 Z" fill={paper} />
          <path d="M 70 250 L 140 420 L 200 470 Z" fill={paperDark} opacity="0.6" />
        </g>
      )}

      {fillers.map((f, i) => (
        <circle key={i} cx={f.x} cy={f.y} r={f.r} fill="#ffffff" opacity="0.9" />
      ))}
      {heads.map((h, i) => {
        const C = renderers[h.kind]
        return <C key={i} {...h} />
      })}

      {!isBox && (
        <g>
          <path d="M 200 270 L 175 330 L 225 330 Z" fill={paper} />
          <path d="M 190 318 q -40 -22 -48 6 q 12 22 48 -2 Z" fill={ribbon} />
          <path d="M 210 318 q 40 -22 48 6 q -12 22 -48 -2 Z" fill={ribbon} />
          <path d="M 196 322 l -16 46 l 10 -4 l 8 8 Z M 204 322 l 16 46 l -10 -4 l -8 8 Z" fill={ribbon} />
          <circle cx="200" cy="320" r="9" fill={shade(ribbon, -0.08)} />
        </g>
      )}
      </g>
    </svg>
  )
}

export const BouquetArt = memo(BouquetArtInner)
