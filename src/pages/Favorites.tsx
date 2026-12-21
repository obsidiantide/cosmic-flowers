import { Link } from 'react-router-dom'
import { useT } from '../i18n'
import { useStore } from '../store'
import { ProductCard } from '../components/ProductCard'

export function Favorites() {
  const { t } = useT()
  const favorites = useStore((s) => s.favorites)
  const products = useStore((s) => s.products)
  const list = products.filter((p) => favorites.includes(p.id))

  return (
    <section className="section page-top">
      <div className="container">
        <h1 className="h1">{t.favorites.title}</h1>
        {list.length ? (
          <div className="grid-products">
            {list.map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        ) : (
          <div className="empty">
            <h3>{t.favorites.empty}</h3>
            <p>{t.favorites.emptyText}</p>
            <Link to="/catalog" className="btn btn-primary">
              {t.nav.catalog}
            </Link>
          </div>
        )}
      </div>
    </section>
  )
}
