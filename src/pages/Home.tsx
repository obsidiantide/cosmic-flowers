import { Link } from 'react-router-dom'
import { collections } from '../data/products'
import { useT } from '../i18n'
import { useStore } from '../store'
import { Arrow, CollectionIcon, Hand, Sparkle, Truck, Whatsapp } from '../components/Icons'
import { ProductCard } from '../components/ProductCard'
import { BouquetArt } from '../components/BouquetArt'

export function Home() {
  const { t, lang } = useT()
  const products = useStore((s) => s.products)
  const settings = useStore((s) => s.settings)
  const featured = [...products].sort((a, b) => b.popularity - a.popularity).slice(0, 4)
  const counts = (id: string) => products.filter((p) => p.collection === id).length

  return (
    <>
      <section className="hero">
        <div className="hero-sky" aria-hidden="true" />
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="kicker">{t.hero.kicker}</p>
            <h1 className="display">
              {t.hero.title1}
              <br />
              <em className="grad-text">{t.hero.title2}</em>
            </h1>
            <p className="lead">{t.hero.text}</p>
            <div className="hero-actions">
              <Link to="/catalog" className="btn btn-primary">
                {t.hero.catalog} <Arrow width={18} height={18} />
              </Link>
              <Link to="/bouquets" className="btn btn-ghost">
                {t.hero.ready}
              </Link>
            </div>
            <dl className="hero-stats">
              <div>
                <dt>600+</dt>
                <dd>{t.hero.stat1}</dd>
              </div>
              <div>
                <dt>2 h</dt>
                <dd>{t.hero.stat2}</dd>
              </div>
              <div>
                <dt>7 d</dt>
                <dd>{t.hero.stat3}</dd>
              </div>
            </dl>
          </div>
          <div className="hero-visual" aria-hidden="true">
            <div className="orbit orbit-1" />
            <div className="orbit orbit-2" />
            <div className="planet planet-a" />
            <div className="planet planet-b" />
            <div className="hero-art">
              <BouquetArt id="andromeda" palette={['#3a2bd0', '#ff9ccf', '#c9c3ff', '#24169e']} />
            </div>
            <div className="hero-float">
              <span className="dot" /> {t.hero.note}
            </div>
          </div>
        </div>
      </section>

      <section className="section section-tint">
        <div className="container">
          <p className="kicker">{t.collections.kicker}</p>
          <h2 className="h2">{t.collections.title}</h2>
          <div className="coll-grid">
            {collections.map((c) => (
              <Link key={c.id} to={`/catalog?collection=${c.id}`} className="coll-card" style={{ ['--tone' as string]: c.tone }}>
                <span className="coll-icon">
                  <CollectionIcon name={c.icon} />
                </span>
                <span className="coll-name">{c.name[lang]}</span>
                <span className="coll-count">
                  {counts(c.id)} {t.collections.count}
                </span>
                <Arrow className="coll-arrow" width={18} height={18} />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="kicker">{t.featured.kicker}</p>
              <h2 className="h2">{t.featured.title}</h2>
            </div>
            <Link to="/catalog" className="link-arrow">
              {t.featured.all} <Arrow width={16} height={16} />
            </Link>
          </div>
          <div className="grid-products">
            {featured.map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        </div>
      </section>

      <section className="section perks">
        <div className="container perks-grid">
          <div className="perk">
            <span className="perk-icon">
              <Sparkle />
            </span>
            <h3>{t.perks.freshTitle}</h3>
            <p>{t.perks.freshText}</p>
          </div>
          <div className="perk">
            <span className="perk-icon">
              <Truck />
            </span>
            <h3>{t.perks.fastTitle}</h3>
            <p>{t.perks.fastText}</p>
          </div>
          <div className="perk">
            <span className="perk-icon">
              <Hand />
            </span>
            <h3>{t.perks.handTitle}</h3>
            <p>{t.perks.handText}</p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta">
            <div className="cta-stars" aria-hidden="true" />
            <div>
              <h2 className="h2">{t.cta.title}</h2>
              <p>{t.cta.text}</p>
            </div>
            <a
              className="btn btn-light"
              href={`https://wa.me/${settings.whatsapp.replace(/\D/g, '')}`}
              target="_blank"
              rel="noreferrer"
            >
              <Whatsapp width={18} height={18} /> {t.cta.button}
            </a>
          </div>
        </div>
      </section>
    </>
  )
}
