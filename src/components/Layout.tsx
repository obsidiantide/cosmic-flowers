import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import { reveal, useMarker } from '../anim'
import { getMotion, isCalm, setMotion } from '../motion'
import { useT } from '../i18n'
import { useStore } from '../store'
import { Logo } from './Logo'
import { Bag, Heart, Insta, Moon, Sun, Whatsapp } from './Icons'
import { Roll } from './Motion'
import { Toast } from './Toast'

export function Layout() {
  const { t, lang } = useT()
  const theme = useStore((s) => s.theme)
  const toggleTheme = useStore((s) => s.toggleTheme)
  const cartCount = useStore((s) => s.cart.reduce((n, l) => n + l.qty, 0))
  const favCount = useStore((s) => s.favorites.length)
  const settings = useStore((s) => s.settings)
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [motion, setMotionState] = useState(getMotion)
  const { pathname } = useLocation()
  const nav = useRef<HTMLElement>(null)
  useMarker(nav, 'a.active', pathname)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  useEffect(() => {
    setOpen(false)
  }, [pathname])
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 10)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  /** The new theme opens as a circle from the button. */
  const switchTheme = (e: React.MouseEvent) => {
    if (!document.startViewTransition || isCalm()) return toggleTheme()
    const root = document.documentElement, r = e.currentTarget.getBoundingClientRect()
    const x = r.left + r.width / 2, y = r.top + r.height / 2
    root.dataset.change = 'theme'
    const change = document.startViewTransition(() => {
      flushSync(toggleTheme)
      root.dataset.theme = useStore.getState().theme
    })
    change.ready
      .then(() =>
        root.animate(
          { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px at ${x}px ${y}px)`] },
          { duration: 700, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' },
        ),
      )
      .catch(() => {}) // the tab was hidden; the theme has changed anyway
    change.finished.finally(() => delete root.dataset.change)
  }
  const switchMotion = () => {
    const next = motion === 'calm' ? 'full' : 'calm'
    setMotion(next)
    setMotionState(next)
  }

  const links = [
    { to: '/catalog', label: t.nav.catalog },
    { to: '/bouquets', label: t.nav.bouquets },
    { to: '/about', label: t.nav.about },
    { to: '/contact', label: t.nav.contact },
  ]

  return (
    <>
      <div className="topbar">
        <div className="container topbar-inner">
          <span>{t.topbar.delivery}</span>
          <a href={`tel:${settings.phone.replace(/\s/g, '')}`}>
            {t.topbar.order}: {settings.phone}
          </a>
        </div>
      </div>
      <header className={`header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="container header-inner">
          <a href="/" aria-label="Cosmic" className="header-logo">
            <Logo />
          </a>
          <nav className={`nav ${open ? 'is-open' : ''}`} ref={nav} id="nav">
            <a href="/">{t.nav.home}</a>
            <span className="nav-dot" aria-hidden="true" />
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} viewTransition>
                {l.label}
              </NavLink>
            ))}
            <div className="nav-mobile-extra">
              <a href={`https://instagram.com/${settings.instagram}`} target="_blank" rel="noreferrer">
                <Insta /> @{settings.instagram}
              </a>
            </div>
          </nav>
          <div className="header-actions">
            <button className="icon-btn" onClick={switchTheme} aria-label={t.nav.theme} title={t.nav.theme}>
              <span className="swap" key={theme}>
                {theme === 'dark' ? <Sun /> : <Moon />}
              </span>
            </button>
            <Link to="/favorites" viewTransition className="icon-btn" aria-label={t.nav.favorites}>
              <Heart />
              {favCount > 0 && (
                <span className="badge-count">
                  <Roll value={favCount} />
                </span>
              )}
            </Link>
            <Link to="/cart" viewTransition data-bag className="icon-btn" aria-label={t.nav.cart}>
              <Bag />
              {cartCount > 0 && (
                <span className="badge-count">
                  <Roll value={cartCount} />
                </span>
              )}
            </Link>
            <button className={`icon-btn burger ${open ? 'is-open' : ''}`} onClick={() => setOpen((o) => !o)} aria-label={t.nav.menu} aria-expanded={open} aria-controls="nav">
              <i />
              <i />
            </button>
          </div>
        </div>
      </header>

      <div className={`scrim ${open ? 'is-open' : ''}`} onClick={() => setOpen(false)} />

      <main>
        <Outlet />
      </main>

      <footer className="footer">
        <div className="container footer-grid">
          <div ref={reveal}>
            <Logo />
            <p className="footer-tag">{t.footer.tagline}</p>
            <div className="footer-social">
              <a href={`https://instagram.com/${settings.instagram}`} target="_blank" rel="noreferrer" aria-label="Instagram">
                <Insta />
              </a>
              <a href={`https://wa.me/${settings.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" aria-label="WhatsApp">
                <Whatsapp />
              </a>
            </div>
          </div>
          <div ref={reveal}>
            <h4>{t.footer.explore}</h4>
            <Link to="/catalog" viewTransition className="draw">{t.nav.catalog}</Link>
            <Link to="/bouquets" viewTransition className="draw">{t.nav.bouquets}</Link>
            <Link to="/favorites" viewTransition className="draw">{t.nav.favorites}</Link>
          </div>
          <div ref={reveal}>
            <h4>{t.footer.us}</h4>
            <Link to="/about" viewTransition className="draw">{t.nav.about}</Link>
            <Link to="/contact" viewTransition className="draw">{t.nav.contact}</Link>
          </div>
          <div ref={reveal}>
            <h4>{t.footer.contact}</h4>
            <a className="draw" href={`tel:${settings.phone.replace(/\s/g, '')}`}>{settings.phone}</a>
            {settings.email && <a className="draw" href={`mailto:${settings.email}`}>{settings.email}</a>}
            <a href={`https://instagram.com/${settings.instagram}`} target="_blank" rel="noreferrer">
              @{settings.instagram}
            </a>
            <span>{settings.address}</span>
          </div>
        </div>
        <div className="container footer-bottom">
          <span>
            © {new Date().getFullYear()} Cosmic. {t.footer.rights}
          </span>
          <span>{t.footer.motto}</span>
          <button className="motion-switch" role="switch" aria-checked={motion === 'full'} onClick={switchMotion}>
            {t.footer.motion}
            <i />
          </button>
        </div>
      </footer>
      <Toast />
      <ScrollRestoration />
    </>
  )
}
