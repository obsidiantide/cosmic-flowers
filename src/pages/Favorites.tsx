import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { reveal, useRearrange } from '../anim'
import { Title } from '../components/Motion'
import { useT } from '../i18n'
import { useStore } from '../store'
import { ProductCard } from '../components/ProductCard'

export function Favorites() {
  const { t } = useT()
  const favorites = useStore((s) => s.favorites)
  const products = useStore((s) => s.products)
  const list = products.filter((p) => favorites.includes(p.id))
  const grid = useRef<HTMLDivElement>(null)
  useRearrange(grid, list.map((p) => p.id).join())

  return (
    <section className="section page-top">
      <div className="container">
        <Title text={t.favorites.title} />
        <div className="grid-products" ref={grid}>
          {list.map((p) => (
            <ProductCard key={p.id} p={p} />
          ))}
        </div>
        {!list.length && (
          <div className="empty" ref={reveal}>
            <h3>{t.favorites.empty}</h3>
            <p>{t.favorites.emptyText}</p>
            <Link to="/catalog" viewTransition className="btn btn-primary">
              {t.nav.catalog}
            </Link>
          </div>
        )}
      </div>
    </section>
  )
}
