import { useEffect, useState } from 'react'

let push: (msg: string) => void = () => {}

export function toast(msg: string) {
  push(msg)
}

export function Toast() {
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => {
    let timer: number | undefined
    push = (m) => {
      setMsg(m)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setMsg(null), 2400)
    }
    return () => window.clearTimeout(timer)
  }, [])
  return (
    <div className={`toast ${msg ? 'is-visible' : ''}`} role="status" aria-live="polite">
      ✦ {msg}
    </div>
  )
}
