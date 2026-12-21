import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { collections, priceRanges } from '../data/products'
import { useT } from '../i18n'
import { useStore } from '../store'
import { ProductCard } from '../components/ProductCard'
import { Search } from '../components/Icons'

type Sort = 'popular' | 'low' | 'high' | 'newest'

export function Catalog({ readyOnly = false }: { readyOnly?: boolean }) {
  const { t, lang } = useT()
  const products = useStore((s) => s.products)
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<Sort>('popular')
  const coll = params.get('collection') ?? 'all'
  const price = params.get('price') ?? 'any'

  const setParam = (k: string, v: string, empty: string) => {
    const next = new URLSearchParams(params)
    if (v === empty) next.delete(k)
    else next.set(k, v)
    setParams(next, { replace: true })
  }

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const range = priceRanges.find((r) => r.id === price)
    const out = products.filter((p) => {
      if (readyOnly && !p.ready) return false
      if (coll !== 'all' && p.collection !== coll) return false
      if (range && (p.price < range.min || p.price > range.max)) return false
      if (needle) {
        const hay = [p.name.az, p.name.ru, p.name.en, p.composition[lang]].join(' ').toLowerCase()
        if (!hay.includes(needle)) return false
      }
      return true
    })
    const by: Record<Sort, (a: (typeof out)[0], b: (typeof out)[0]) => number> = {
      popular: (a, b) => b.popularity - a.popularity,
      low: (a, b) => a.price - b.price,
      high: (a, b) => b.price - a.price,
      newest: (a, b) => b.createdAt - a.createdAt,
    }
    return out.sort(by[sort])
  }, [products, q, coll, price, sort, lang, readyOnly])

  const priceLabel = (id: string) => {
    const r = priceRanges.find((x) => x.id === id)!
    if (r.min === 0) return `< ${r.max + 1} ₼`
    if (r.max === Infinity) return `${r.min - 1}+ ₼`
    return `${r.min}–${r.max} ₼`
  }

  return (
    <section className="section page-top">
      <div className="container">
        <p className="kicker">{readyOnly ? t.bouquets.kicker : t.catalog.kicker}</p>
        <h1 className="h1">{readyOnly ? t.bouquets.title : t.catalog.title}</h1>
        {readyOnly && <p className="lead narrow">{t.bouquets.text}</p>}

        <div className="catalog-layout">
          <aside className="filters">
            <label className="search">
              <Search width={18} height={18} />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.catalog.search} />
            </label>
            <div className="filter-group">
              <p className="filter-title">{t.catalog.collection}</p>
              <div className="filter-list">
                <button className={coll === 'all' ? 'is-active' : ''} onClick={() => setParam('collection', 'all', 'all')}>
                  {t.catalog.all}
                </button>
                {collections.map((c) => (
                  <button
                    key={c.id}
                    className={coll === c.id ? 'is-active' : ''}
                    onClick={() => setParam('collection', c.id, 'all')}
                  >
                    {c.name[lang]}
                  </button>
                ))}
              </div>
            </div>
            <div className="filter-group">
              <p className="filter-title">{t.catalog.price}</p>
              <div className="filter-list">
                <button className={price === 'any' ? 'is-active' : ''} onClick={() => setParam('price', 'any', 'any')}>
                  {t.catalog.anyPrice}
                </button>
                {priceRanges.map((r) => (
                  <button key={r.id} className={price === r.id ? 'is-active' : ''} onClick={() => setParam('price', r.id, 'any')}>
                    {priceLabel(r.id)}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          <div>
            <div className="catalog-top">
              <span className="muted">
                {list.length} {t.catalog.found}
              </span>
              <label className="select">
                <span className="sr-only">{t.catalog.sort}</span>
                <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                  <option value="popular">{t.catalog.popular}</option>
                  <option value="newest">{t.catalog.newest}</option>
                  <option value="low">{t.catalog.low}</option>
                  <option value="high">{t.catalog.high}</option>
                </select>
              </label>
            </div>
            {list.length ? (
              <div className="grid-products grid-3">
                {list.map((p) => (
                  <ProductCard key={p.id} p={p} />
                ))}
              </div>
            ) : (
              <div className="empty">
                <h3>{t.catalog.empty}</h3>
                <p>{t.catalog.tryAgain}</p>
                <button
                  className="btn btn-ghost"
                  onClick={() => {
                    setQ('')
                    setParams(new URLSearchParams(), { replace: true })
                  }}
                >
                  {t.catalog.reset}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
