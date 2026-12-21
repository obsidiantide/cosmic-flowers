/**
 * Placeholder mark: a flower-planet with an orbit ring.
 * Swap the <svg> for the shop's real logo file when it is available.
 */
export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="logo-mark">
      <defs>
        <linearGradient id="lm-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff7eb6" />
          <stop offset="1" stopColor="#7b5cff" />
        </linearGradient>
      </defs>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse key={a} cx="24" cy="15.5" rx="5.2" ry="8.5" fill="url(#lm-g)" opacity="0.92" transform={`rotate(${a} 24 24)`} />
      ))}
      <circle cx="24" cy="24" r="5.5" fill="#ffd36e" />
      <ellipse cx="24" cy="24" rx="22" ry="6.5" fill="none" stroke="currentColor" strokeWidth="2" transform="rotate(-22 24 24)" />
      <circle cx="44.2" cy="16" r="2.2" fill="currentColor" />
    </svg>
  )
}

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <span className="logo">
      <LogoMark />
      <span className="logo-text">
        <span className="logo-word">Cosmic</span>
        {!compact && <span className="logo-sub">flowers · Baku</span>}
      </span>
    </span>
  )
}
