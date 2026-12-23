import { useRef, useState } from 'react'
import { Link, useViewTransitionState } from 'react-router-dom'
import { flyToCart, reveal } from '../anim'
import type { Product } from '../data/products'
import { useT } from '../i18n'
import { fmt, useStore } from '../store'
import { Bag, Check, Heart } from './Icons'
import { ProductImage } from './ProductImage'
import { toast } from './Toast'

export function ProductCard({ p }: { p: Product }) {
  const { t, lang } = useT()
  const fav = useStore((s) => s.favorites.includes(p.id))
  const toggleFavorite = useStore((s) => s.toggleFavorite)
  const addToCart = useStore((s) => s.addToCart)

  const to = `/product/${p.id}`
  const media = useRef<HTMLAnchorElement>(null)
  const opening = useViewTransitionState(to) // the picture grows into the product page and shrinks back
  const [added, setAdded] = useState(0)

  return (
    <article className="card" ref={reveal} data-tilt>
      <Link to={to} viewTransition className="card-media" ref={media} style={opening ? { viewTransitionName: `media-${p.id}` } : undefined}>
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
        <Link to={to} viewTransition className="card-title">
          {p.name[lang]}
        </Link>
        <p className="card-comp">{p.composition[lang]}</p>
        <div className="card-foot">
          <span className="price">
            {fmt(p.price)}
            {p.oldPrice && <s>{fmt(p.oldPrice)}</s>}
          </span>
          <button
            className={`add-btn ${added ? 'is-done' : ''}`}
            onClick={() => {
              addToCart(p.id)
              flyToCart(media.current)
              setAdded((n) => n + 1)
              toast(t.product.added)
            }}
            aria-label={t.product.add}
            title={t.product.add}
          >
            <span className="add-icons" key={added} onAnimationEnd={(e) => e.target === e.currentTarget && setAdded(0)}>
              <Bag width={18} height={18} />
              <Check width={18} height={18} />
            </span>
          </button>
        </div>
      </div>
    </article>
  )
}
