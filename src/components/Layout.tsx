import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { LANGS, useT } from '../i18n'
import { useStore } from '../store'
import { Logo } from './Logo'
import { Bag, Close, Heart, Insta, Menu, Moon, Sun, Whatsapp } from './Icons'
import { Toast } from './Toast'

export function Layout() {
  const { t, lang } = useT()
  const theme = useStore((s) => s.theme)
  const toggleTheme = useStore((s) => s.toggleTheme)
  const setLang = useStore((s) => s.setLang)
  const cartCount = useStore((s) => s.cart.reduce((n, l) => n + l.qty, 0))
  const favCount = useStore((s) => s.favorites.length)
  const settings = useStore((s) => s.settings)
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  useEffect(() => {
    setOpen(false)
    window.scrollTo(0, 0)
  }, [pathname])
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 10)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  const links = [
    { to: '/', label: t.nav.home, end: true },
    { to: '/catalog', label: t.nav.catalog },
    { to: '/bouquets', label: t.nav.bouquets },
    { to: '/about', label: t.nav.about },
    { to: '/contact', label: t.nav.contact },
  ]

  return (
    <>
      <div className="topbar">
        <div className="container topbar-inner">
          <span>✦ {t.topbar.delivery}</span>
          <a href={`tel:${settings.phone.replace(/\s/g, '')}`}>
            {t.topbar.order}: {settings.phone}
          </a>
        </div>
      </div>
      <header className={`header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="container header-inner">
          <Link to="/" aria-label="Cosmic" className="header-logo">
            <Logo />
          </Link>
          <nav className={`nav ${open ? 'is-open' : ''}`}>
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end}>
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
            <button className="icon-btn" onClick={toggleTheme} aria-label={t.nav.theme} title={t.nav.theme}>
              {theme === 'dark' ? <Sun /> : <Moon />}
            </button>
            <div className="lang-switch" role="group" aria-label="Language">
              {LANGS.map((l) => (
                <button key={l} className={l === lang ? 'is-active' : ''} onClick={() => setLang(l)}>
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
            <Link to="/favorites" className="icon-btn" aria-label={t.nav.favorites}>
              <Heart />
              {favCount > 0 && <span className="badge-count">{favCount}</span>}
            </Link>
            <Link to="/cart" className="icon-btn" aria-label={t.nav.cart}>
              <Bag />
              {cartCount > 0 && <span className="badge-count">{cartCount}</span>}
            </Link>
            <button className="icon-btn burger" onClick={() => setOpen((o) => !o)} aria-label={t.nav.menu}>
              {open ? <Close /> : <Menu />}
            </button>
          </div>
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="footer">
        <div className="container footer-grid">
          <div>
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
          <div>
            <h4>{t.footer.explore}</h4>
            <Link to="/catalog">{t.nav.catalog}</Link>
            <Link to="/bouquets">{t.nav.bouquets}</Link>
            <Link to="/favorites">{t.nav.favorites}</Link>
          </div>
          <div>
            <h4>{t.footer.us}</h4>
            <Link to="/about">{t.nav.about}</Link>
            <Link to="/contact">{t.nav.contact}</Link>
          </div>
          <div>
            <h4>{t.footer.contact}</h4>
            <a href={`tel:${settings.phone.replace(/\s/g, '')}`}>{settings.phone}</a>
            {settings.email && <a href={`mailto:${settings.email}`}>{settings.email}</a>}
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
        </div>
      </footer>
      <Toast />
    </>
  )
}
