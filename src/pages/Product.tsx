import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { collections } from '../data/products'
import { useT } from '../i18n'
import { fmt, useStore, waLink } from '../store'
import { Back, Bag, Heart, Truck, Whatsapp } from '../components/Icons'
import { ProductCard } from '../components/ProductCard'
import { ProductImage } from '../components/ProductImage'
import { toast } from '../components/Toast'
import { NotFound } from './NotFound'

export function ProductPage() {
  const { id } = useParams()
  const { t, lang } = useT()
  const products = useStore((s) => s.products)
  const settings = useStore((s) => s.settings)
  const fav = useStore((s) => (id ? s.favorites.includes(id) : false))
  const toggleFavorite = useStore((s) => s.toggleFavorite)
  const addToCart = useStore((s) => s.addToCart)
  const [qty, setQty] = useState(1)

  const p = products.find((x) => x.id === id)
  if (!p) return <NotFound />
  const coll = collections.find((c) => c.id === p.collection)
  const similar = products.filter((x) => x.collection === p.collection && x.id !== p.id).slice(0, 4)
  const more = similar.length < 4 ? products.filter((x) => x.id !== p.id && !similar.includes(x)).slice(0, 4 - similar.length) : []

  const waText = `Salam! ${p.name[lang]} × ${qty} — ${fmt(p.price * qty)}\n${location.href}`

  return (
    <section className="section page-top">
      <div className="container">
        <Link to="/catalog" className="link-back">
          <Back width={18} height={18} /> {t.product.back}
        </Link>
        <div className="product">
          <div className="product-media">
            <ProductImage p={p} />
            <div className="card-badges">
              {p.badge && <span className={`chip chip-${p.badge}`}>{t.badge[p.badge]}</span>}
              {p.ready && <span className="chip chip-ready">{t.badge.ready}</span>}
            </div>
          </div>
          <div className="product-info">
            {coll && (
              <Link to={`/catalog?collection=${coll.id}`} className="kicker">
                {coll.name[lang]}
              </Link>
            )}
            <h1 className="h1">{p.name[lang]}</h1>
            <p className="product-price">
              {fmt(p.price)}
              {p.oldPrice && <s>{fmt(p.oldPrice)}</s>}
            </p>
            <p className="lead">{p.desc[lang]}</p>

            <dl className="specs">
              <div>
                <dt>{t.product.composition}</dt>
                <dd>{p.composition[lang]}</dd>
              </div>
              <div>
                <dt>{t.product.size}</dt>
                <dd>{p.size}</dd>
              </div>
              <div>
                <dt>
                  <Truck width={16} height={16} /> {t.product.delivery}
                </dt>
                <dd>{t.product.deliveryText}</dd>
              </div>
            </dl>

            <div className="buy-row">
              <div className="qty">
                <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="−">
                  −
                </button>
                <span>{qty}</span>
                <button onClick={() => setQty((q) => q + 1)} aria-label="+">
                  +
                </button>
              </div>
              <button
                className="btn btn-primary grow"
                onClick={() => {
                  addToCart(p.id, qty)
                  toast(t.product.added)
                }}
              >
                <Bag width={18} height={18} /> {t.product.add}
              </button>
              <button
                className={`icon-btn big ${fav ? 'is-on' : ''}`}
                onClick={() => toggleFavorite(p.id)}
                aria-label={fav ? t.product.unfav : t.product.fav}
                aria-pressed={fav}
              >
                <Heart filled={fav} />
              </button>
            </div>
            <a className="btn btn-wa" href={waLink(settings.whatsapp, waText)} target="_blank" rel="noreferrer">
              <Whatsapp width={18} height={18} /> {t.product.whatsapp}
            </a>
          </div>
        </div>

        <h2 className="h2 similar-title">{t.product.similar}</h2>
        <div className="grid-products">
          {[...similar, ...more].map((x) => (
            <ProductCard key={x.id} p={x} />
          ))}
        </div>
      </div>
    </section>
  )
}
