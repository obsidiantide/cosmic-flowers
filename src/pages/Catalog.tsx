import { useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { collections, priceRanges } from '../data/products'
import { useT } from '../i18n'
import { useStore } from '../store'
import { ProductCard } from '../components/ProductCard'
import { Search } from '../components/Icons'
import { Choice, Dropdown, Roll, Title } from '../components/Motion'
import { reveal, useRearrange } from '../anim'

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
    setParams(next, { replace: true, preventScrollReset: true })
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

  const grid = useRef<HTMLDivElement>(null)
  useRearrange(grid, list.map((p) => p.id).join())

  const priceLabel = (id: string) => {
    const r = priceRanges.find((x) => x.id === id)!
    if (r.min === 0) return `< ${r.max + 1} ₼`
    if (r.max === Infinity) return `${r.min - 1}+ ₼`
    return `${r.min}–${r.max} ₼`
  }

  return (
    <section className="section page-top">
      <div className="container">
        <p className="kicker" ref={reveal}>{readyOnly ? t.bouquets.kicker : t.catalog.kicker}</p>
        <Title text={readyOnly ? t.bouquets.title : t.catalog.title} />
        {readyOnly && <p className="lead narrow" ref={reveal}>{t.bouquets.text}</p>}

        <div className="catalog-layout">
          <aside className="filters" ref={reveal}>
            <label className="search">
              <Search width={18} height={18} />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.catalog.search} />
            </label>
            <div className="filter-group">
              <p className="filter-title">{t.catalog.collection}</p>
              <Choice
                value={coll}
                onChange={(id) => setParam('collection', id, 'all')}
                options={[{ id: 'all', label: t.catalog.all }, ...collections.map((c) => ({ id: c.id, label: c.name[lang] }))]}
              />
            </div>
            <div className="filter-group">
              <p className="filter-title">{t.catalog.price}</p>
              <Choice
                value={price}
                onChange={(id) => setParam('price', id, 'any')}
                options={[{ id: 'any', label: t.catalog.anyPrice }, ...priceRanges.map((r) => ({ id: r.id, label: priceLabel(r.id) }))]}
              />
            </div>
          </aside>

          <div>
            <div className="catalog-top" ref={reveal}>
              <span className="muted">
                <Roll value={list.length} /> {t.catalog.found}
              </span>
              <Dropdown
                label={t.catalog.sort}
                value={sort}
                onChange={(id) => setSort(id as Sort)}
                options={(['popular', 'newest', 'low', 'high'] as const).map((id) => ({ id, label: t.catalog[id] }))}
              />
            </div>
            <div className="grid-products grid-3" ref={grid}>
              {list.map((p) => (
                <ProductCard key={p.id} p={p} />
              ))}
            </div>
            {!list.length && (
              <div className="empty" ref={reveal}>
                <h3>{t.catalog.empty}</h3>
                <p>{t.catalog.tryAgain}</p>
                <button
                  className="btn btn-ghost"
                  onClick={() => {
                    setQ('')
                    setParams(new URLSearchParams(), { replace: true, preventScrollReset: true })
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
