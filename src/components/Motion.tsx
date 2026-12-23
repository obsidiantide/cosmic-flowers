import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { reveal, useMarker } from '../anim'

/** A heading whose words rise one after another. */
export function Title({ text, className = 'h1' }: { text: string; className?: string }) {
  return (
    <h1 className={`${className} title`} ref={reveal} key={text}>
      {text.split(' ').map((w, i) => (
        <span className="word" key={i}>
          <span style={{ '--i': i } as React.CSSProperties}>{w}</span>{' '}
        </span>
      ))}
    </h1>
  )
}

/** A number that rolls up when it grows and down when it shrinks. */
export function Roll({ value, children }: { value: number; children?: ReactNode }) {
  const [was, setWas] = useState({ value, dir: 0 })
  if (was.value !== value) setWas({ value, dir: value > was.value ? 1 : -1 })
  return (
    <span className="roll">
      <span key={value} data-roll={was.dir || undefined} style={{ '--dir': was.dir } as React.CSSProperties}>
        {children ?? value}
      </span>
    </span>
  )
}

type Option = { id: string; label: string }

/** Options with one marker that slides to the chosen one. */
export function Choice({ options, value, onChange }: { options: Option[]; value: string; onChange: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null)
  useMarker(box, '.is-active', value)
  return (
    <div className="filter-list" ref={box}>
      <span className="marker" aria-hidden="true" />
      {options.map((o) => (
        <button key={o.id} className={value === o.id ? 'is-active' : ''} aria-pressed={value === o.id} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** A select whose list unfolds; works with the keyboard like a native one. */
export function Dropdown({ options, value, onChange, label, wide }: { options: Option[]; value: string; onChange: (id: string) => void; label: string; wide?: boolean }) {
  const [open, setOpen] = useState(false)
  const at = options.findIndex((o) => o.id === value)
  const [focus, setFocus] = useState(at)
  const box = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const id = useId()

  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])
  useEffect(() => {
    const ul = list.current, li = ul?.children[focus] as HTMLElement | undefined
    if (!open || !ul || !li) return
    if (li.offsetTop < ul.scrollTop) ul.scrollTop = li.offsetTop
    else if (li.offsetTop + li.offsetHeight > ul.scrollTop + ul.clientHeight) ul.scrollTop = li.offsetTop + li.offsetHeight - ul.clientHeight
  }, [open, focus])

  const show = () => {
    setFocus(at)
    setOpen(true)
  }
  const choose = (i: number) => {
    onChange(options[i].id)
    setOpen(false)
  }
  const onKeyDown = (e: React.KeyboardEvent) => {
    const go = { ArrowDown: Math.min(focus + 1, options.length - 1), ArrowUp: Math.max(focus - 1, 0), Home: 0, End: options.length - 1 }[e.key]
    if (go !== undefined) {
      e.preventDefault()
      if (open) setFocus(go)
      else show()
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (open) choose(focus)
      else show()
    } else if (e.key === 'Escape' || e.key === 'Tab') setOpen(false)
  }

  return (
    <div className={`dropdown ${open ? 'is-open' : ''} ${wide ? 'is-wide' : ''}`} ref={box}>
      <button
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        aria-activedescendant={open ? `${id}-${focus}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
      >
        <span className="dropdown-value" key={value}>
          {options[at]?.label}
        </span>
        <svg width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m1 1.5 5 5 5-5" />
        </svg>
      </button>
      <ul id={id} role="listbox" aria-label={label} ref={list} inert={!open} data-scrolls>
        {options.map((o, i) => (
          <li
            key={o.id}
            id={`${id}-${i}`}
            role="option"
            aria-selected={o.id === value}
            className={i === focus ? 'is-focus' : ''}
            style={{ '--i': i } as React.CSSProperties}
            onPointerMove={() => setFocus(i)}
            onClick={() => choose(i)}
          >
            {o.label}
          </li>
        ))}
      </ul>
    </div>
  )
}
