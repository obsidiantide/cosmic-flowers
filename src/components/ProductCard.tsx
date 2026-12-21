import { Link } from 'react-router-dom'
import type { Product } from '../data/products'
import { useT } from '../i18n'
import { fmt, useStore } from '../store'
import { Bag, Heart } from './Icons'
import { ProductImage } from './ProductImage'
import { toast } from './Toast'

export function ProductCard({ p }: { p: Product }) {
  const { t, lang } = useT()
  const fav = useStore((s) => s.favorites.includes(p.id))
  const toggleFavorite = useStore((s) => s.toggleFavorite)
  const addToCart = useStore((s) => s.addToCart)

  return (
    <article className="card">
      <Link to={`/product/${p.id}`} className="card-media">
        <ProductImage p={p} />
        <div className="card-badges">
          {p.badge && <span className={`chip chip-${p.badge}`}>{t.badge[p.badge]}</span>}
          {p.ready && <span className="chip chip-ready">{t.badge.ready}</span>}
        </div>
      </Link>
      <button
        className={`fav-btn ${fav ? 'is-on' : ''}`}
        onClick={() => toggleFavorite(p.id)}
        aria-label={fav ? t.product.unfav : t.product.fav}
        aria-pressed={fav}
      >
        <Heart filled={fav} />
      </button>
      <div className="card-body">
        <Link to={`/product/${p.id}`} className="card-title">
          {p.name[lang]}
        </Link>
        <p className="card-comp">{p.composition[lang]}</p>
        <div className="card-foot">
          <span className="price">
            {fmt(p.price)}
            {p.oldPrice && <s>{fmt(p.oldPrice)}</s>}
          </span>
          <button
            className="add-btn"
            onClick={() => {
              addToCart(p.id)
              toast(t.product.added)
            }}
            aria-label={t.product.add}
            title={t.product.add}
          >
            <Bag width={18} height={18} />
          </button>
        </div>
      </div>
    </article>
  )
}
