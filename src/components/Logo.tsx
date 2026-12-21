/** Cosmic logo: royal-blue wax seal with a rose-planet line mark (redrawn from the @cosmic.baku avatar). */
const SEAL = 'M62.57 32.00 L63.33 33.23 L63.70 34.49 L63.65 35.75 L63.23 36.95 L62.54 38.07 L61.69 39.13 L60.80 40.12 L59.95 41.08 L59.17 42.02 L58.46 42.96 L57.79 43.89 L57.12 44.80 L56.42 45.67 L55.68 46.51 L54.94 47.33 L54.22 48.14 L53.57 49.01 L53.04 49.97 L52.61 51.05 L52.27 52.27 L51.96 53.59 L51.58 54.92 L51.05 56.17 L50.31 57.21 L49.34 57.95 L48.14 58.33 L46.77 58.37 L45.31 58.12 L43.86 57.72 L42.48 57.31 L41.24 57.04 L40.14 57.04 L39.15 57.36 L38.24 57.99 L37.35 58.87 L36.42 59.88 L35.42 60.89 L34.34 61.76 L33.20 62.42 L32.00 62.82 L30.78 62.97 L29.57 62.92 L28.36 62.73 L27.18 62.44 L26.02 62.07 L24.89 61.63 L23.80 61.09 L22.77 60.40 L21.84 59.55 L21.01 58.53 L20.30 57.38 L19.67 56.20 L19.08 55.08 L18.44 54.12 L17.69 53.42 L16.75 52.99 L15.58 52.83 L14.19 52.86 L12.63 52.95 L11.01 52.99 L9.46 52.84 L8.10 52.41 L7.03 51.68 L6.31 50.67 L5.92 49.42 L5.82 48.04 L5.89 46.62 L6.02 45.24 L6.09 43.94 L6.05 42.75 L5.85 41.65 L5.52 40.60 L5.11 39.58 L4.67 38.56 L4.28 37.51 L3.94 36.44 L3.67 35.35 L3.42 34.25 L3.16 33.13 L2.86 32.00 L2.50 30.84 L2.12 29.65 L1.79 28.42 L1.61 27.19 L1.68 25.97 L2.06 24.81 L2.79 23.76 L3.84 22.85 L5.10 22.08 L6.45 21.42 L7.73 20.81 L8.79 20.18 L9.55 19.43 L9.97 18.50 L10.08 17.35 L9.98 16.00 L9.81 14.51 L9.69 12.95 L9.75 11.43 L10.05 10.05 L10.63 8.88 L11.46 7.95 L12.49 7.25 L13.65 6.74 L14.86 6.35 L16.10 6.05 L17.32 5.78 L18.53 5.56 L19.73 5.39 L20.94 5.31 L22.16 5.33 L23.38 5.46 L24.57 5.66 L25.72 5.86 L26.82 5.96 L27.86 5.88 L28.87 5.55 L29.87 4.93 L30.90 4.09 L32.00 3.11 L33.17 2.14 L34.41 1.35 L35.68 0.88 L36.94 0.82 L38.12 1.21 L39.20 2.00 L40.16 3.08 L41.00 4.29 L41.78 5.48 L42.55 6.52 L43.37 7.33 L44.29 7.88 L45.32 8.21 L46.46 8.41 L47.66 8.56 L48.89 8.76 L50.08 9.07 L51.21 9.51 L52.26 10.09 L53.24 10.76 L54.17 11.51 L55.07 12.30 L55.94 13.12 L56.78 14.00 L57.52 14.95 L58.11 16.00 L58.48 17.17 L58.58 18.46 L58.42 19.82 L58.05 21.21 L57.56 22.57 L57.10 23.84 L56.81 25.00 L56.81 26.04 L57.19 26.99 L57.94 27.89 L59.01 28.80 L60.25 29.78 L61.49 30.84 Z'

export function RosePlanet({ stroke = '#fff', width = 2, fill = '#24169e' }: { stroke?: string; width?: number; fill?: string }) {
  return (
    <g fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
      <g transform="rotate(-18 32 33)">
        <ellipse cx="32" cy="33" rx="18.5" ry="5.2" />
      </g>
      <circle cx="32" cy="33" r="10.5" fill={fill} />
      {/* rose spiral */}
      <path d="M28.6 29.2c-.4-2.9 1.6-5.3 4.2-5.4 2.4-.1 4.2 1.6 4.2 3.7 0 1.8-1.4 3-3 3-1.4 0-2.4-.9-2.4-2.1 0-1 .8-1.7 1.6-1.7" />
      {/* meridian + parallel */}
      <path d="M31.4 30.6c-1.9 3.9-1.4 8.8.9 12.6" />
      <path d="M22.6 36.6c3.6 1.5 9.8 1.4 17.6-1.6" />
      <g transform="rotate(-18 32 33)">
        <path d="M13.5 33 A18.5 5.2 0 0 0 50.5 33" />
      </g>
    </g>
  )
}

export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="logo-mark">
      <defs>
        <radialGradient id="seal-g" cx="38%" cy="32%" r="75%">
          <stop offset="0" stopColor="#3a2bd0" />
          <stop offset="0.6" stopColor="#24169e" />
          <stop offset="1" stopColor="#170d6e" />
        </radialGradient>
      </defs>
      <path d={SEAL} fill="url(#seal-g)" />
      <circle cx="32" cy="32" r="22.5" fill="none" stroke="#fff" strokeOpacity="0.85" strokeWidth="1.3" />
      <path d="M17 18c3-3 7-5 11-5.6" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="1.6" strokeLinecap="round" />
      <RosePlanet width={1.9} />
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
