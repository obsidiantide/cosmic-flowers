import { useState } from 'react'
import { collections, type Product } from '../data/products'
import { useT } from '../i18n'
import { fmt, uid, useStore, type Settings } from '../store'
import { ProductImage } from '../components/ProductImage'
import { toast } from '../components/Toast'

// Client-side gate only. For a real shop, move products/orders to a backend
// (e.g. Supabase) and protect writes there.
const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD ?? 'cosmic-admin'

type Tab = 'products' | 'orders' | 'messages' | 'settings'

const blank = (): Product => ({
  id: '',
  name: { az: '', ru: '', en: '' },
  desc: { az: '', ru: '', en: '' },
  composition: { az: '', ru: '', en: '' },
  price: 150,
  collection: 'galaxy',
  palette: ['#8f6bff', '#ff9ccf', '#c9b5ff'],
  size: '40 × 30 cm',
  popularity: 50,
  createdAt: Date.now(),
})

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || uid()

export function Admin() {
  const { t } = useT()
  const [authed, setAuthed] = useState(() => sessionStorage.getItem('cosmic-admin') === '1')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState(false)
  const [tab, setTab] = useState<Tab>('products')

  if (!authed)
    return (
      <section className="section page-top">
        <div className="container">
          <form
            className="panel admin-login"
            onSubmit={(e) => {
              e.preventDefault()
              if (pw === ADMIN_PASSWORD) {
                sessionStorage.setItem('cosmic-admin', '1')
                setAuthed(true)
              } else setErr(true)
            }}
          >
            <h1 className="h2">{t.admin.title}</h1>
            <label>
              {t.admin.password}
              <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
            </label>
            {err && <p className="form-error">{t.admin.wrong}</p>}
            <button className="btn btn-primary full">{t.admin.login}</button>
          </form>
        </div>
      </section>
    )

  return (
    <section className="section page-top">
      <div className="container">
        <div className="admin-header">
          <div>
            <h1 className="h1">{t.admin.title}</h1>
            <p className="muted small">{t.admin.note}</p>
          </div>
          <button
            className="btn btn-ghost"
            onClick={() => {
              sessionStorage.removeItem('cosmic-admin')
              setAuthed(false)
            }}
          >
            {t.admin.logout}
          </button>
        </div>
        <div className="admin-tabs" role="tablist">
          {(['products', 'orders', 'messages', 'settings'] as Tab[]).map((k) => (
            <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'is-active' : ''} onClick={() => setTab(k)}>
              {t.admin[k]}
            </button>
          ))}
        </div>
        {tab === 'products' && <ProductsTab />}
        {tab === 'orders' && <OrdersTab />}
        {tab === 'messages' && <MessagesTab />}
        {tab === 'settings' && <SettingsTab />}
      </div>
    </section>
  )
}

function ProductsTab() {
  const { t, lang } = useT()
  const products = useStore((s) => s.products)
  const upsert = useStore((s) => s.upsertProduct)
  const del = useStore((s) => s.deleteProduct)
  const reset = useStore((s) => s.resetProducts)
  const [edit, setEdit] = useState<Product | null>(null)

  if (edit)
    return (
      <ProductForm
        initial={edit}
        onCancel={() => setEdit(null)}
        onSave={(p) => {
          upsert(p)
          setEdit(null)
          toast(t.admin.saved)
        }}
      />
    )

  return (
    <div>
      <div className="admin-actions">
        <button className="btn btn-primary" onClick={() => setEdit(blank())}>
          + {t.admin.add}
        </button>
        <button
          className="btn btn-ghost"
          onClick={() => {
            if (confirm(t.admin.reset + '?')) reset()
          }}
        >
          {t.admin.reset}
        </button>
      </div>
      <div className="admin-list">
        {products.map((p) => (
          <div className="admin-product" key={p.id}>
            <div className="admin-thumb">
              <ProductImage p={p} />
            </div>
            <div className="grow">
              <strong>{p.name[lang]}</strong>
              <div className="muted small">
                {collections.find((c) => c.id === p.collection)?.name[lang]} · {fmt(p.price)}
                {p.ready ? ` · ${t.badge.ready}` : ''}
              </div>
            </div>
            <button className="btn btn-ghost sm" onClick={() => setEdit(p)}>
              {t.admin.edit}
            </button>
            <button
              className="btn btn-danger sm"
              onClick={() => {
                if (confirm(t.admin.confirmDelete)) del(p.id)
              }}
            >
              {t.admin.delete}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

function ProductForm({ initial, onSave, onCancel }: { initial: Product; onSave: (p: Product) => void; onCancel: () => void }) {
  const { t, lang } = useT()
  const [p, setP] = useState<Product>(initial)
  const setL = (field: 'name' | 'desc' | 'composition', l: 'az' | 'ru' | 'en') => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setP({ ...p, [field]: { ...p[field], [l]: e.target.value } })

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    const img = new Image()
    const reader = new FileReader()
    reader.onload = () => {
      img.onload = () => {
        // downscale so the photo fits in localStorage
        const max = 900
        const k = Math.min(1, max / Math.max(img.width, img.height))
        const c = document.createElement('canvas')
        c.width = Math.round(img.width * k)
        c.height = Math.round(img.height * k)
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
        setP((prev) => ({ ...prev, image: c.toDataURL('image/jpeg', 0.82) }))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(f)
  }

  return (
    <form
      className="panel admin-form"
      onSubmit={(e) => {
        e.preventDefault()
        const id = p.id || slug(p.name.en || p.name.az || p.name.ru)
        onSave({ ...p, id, name: { az: p.name.az || p.name.ru, ru: p.name.ru || p.name.az, en: p.name.en || p.name.az } })
      }}
    >
      <div className="admin-two">
        <div className="admin-fields">
          <div className="row3">
            <label>
              {t.admin.nameAz}
              <input required value={p.name.az} onChange={setL('name', 'az')} />
            </label>
            <label>
              {t.admin.nameRu}
              <input value={p.name.ru} onChange={setL('name', 'ru')} />
            </label>
            <label>
              {t.admin.nameEn}
              <input value={p.name.en} onChange={setL('name', 'en')} />
            </label>
          </div>
          <div className="row3">
            <label>
              {t.admin.descAz}
              <textarea rows={3} value={p.desc.az} onChange={setL('desc', 'az')} />
            </label>
            <label>
              {t.admin.descRu}
              <textarea rows={3} value={p.desc.ru} onChange={setL('desc', 'ru')} />
            </label>
            <label>
              {t.admin.descEn}
              <textarea rows={3} value={p.desc.en} onChange={setL('desc', 'en')} />
            </label>
          </div>
          <div className="row3">
            <label>
              {t.product.composition} (AZ)
              <input value={p.composition.az} onChange={setL('composition', 'az')} />
            </label>
            <label>
              {t.product.composition} (RU)
              <input value={p.composition.ru} onChange={setL('composition', 'ru')} />
            </label>
            <label>
              {t.product.composition} (EN)
              <input value={p.composition.en} onChange={setL('composition', 'en')} />
            </label>
          </div>
          <div className="row3">
            <label>
              {t.admin.price}
              <input type="number" min={0} required value={p.price} onChange={(e) => setP({ ...p, price: Number(e.target.value) })} />
            </label>
            <label>
              {t.admin.oldPrice}
              <input
                type="number"
                min={0}
                value={p.oldPrice ?? ''}
                onChange={(e) => setP({ ...p, oldPrice: e.target.value ? Number(e.target.value) : undefined })}
              />
            </label>
            <label>
              {t.product.size}
              <input value={p.size} onChange={(e) => setP({ ...p, size: e.target.value })} />
            </label>
          </div>
          <div className="row3">
            <label>
              {t.admin.collection}
              <select value={p.collection} onChange={(e) => setP({ ...p, collection: e.target.value })}>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name[lang]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t.admin.badge}
              <select value={p.badge ?? ''} onChange={(e) => setP({ ...p, badge: (e.target.value || undefined) as Product['badge'] })}>
                <option value="">{t.admin.none}</option>
                <option value="new">{t.badge.new}</option>
                <option value="hit">{t.badge.hit}</option>
              </select>
            </label>
            <label className="check">
              <input type="checkbox" checked={!!p.ready} onChange={(e) => setP({ ...p, ready: e.target.checked })} />
              {t.admin.ready}
            </label>
          </div>
          <label>
            {t.admin.image}
            <div className="row-file">
              <input
                placeholder="https://..."
                value={p.image?.startsWith('data:') ? '' : (p.image ?? '')}
                onChange={(e) => setP({ ...p, image: e.target.value || undefined })}
              />
              <input type="file" accept="image/*" onChange={onFile} />
            </div>
          </label>
          <div>
            <span className="label">{t.admin.palette}</span>
            <div className="palette-row">
              {p.palette.map((c, i) => (
                <input
                  key={i}
                  type="color"
                  value={c}
                  onChange={(e) => setP({ ...p, palette: p.palette.map((x, j) => (j === i ? e.target.value : x)) })}
                />
              ))}
              {p.palette.length < 5 && (
                <button type="button" className="btn btn-ghost sm" onClick={() => setP({ ...p, palette: [...p.palette, '#ffffff'] })}>
                  +
                </button>
              )}
              {p.palette.length > 1 && (
                <button type="button" className="btn btn-ghost sm" onClick={() => setP({ ...p, palette: p.palette.slice(0, -1) })}>
                  −
                </button>
              )}
            </div>
          </div>
        </div>
        <div className="admin-preview">
          <ProductImage p={{ ...p, id: p.id || 'preview' }} />
          {p.image && (
            <button type="button" className="btn btn-ghost sm" onClick={() => setP({ ...p, image: undefined })}>
              {t.admin.delete}
            </button>
          )}
        </div>
      </div>
      <div className="admin-actions">
        <button className="btn btn-primary" type="submit">
          {t.admin.save}
        </button>
        <button className="btn btn-ghost" type="button" onClick={onCancel}>
          {t.admin.cancel}
        </button>
      </div>
    </form>
  )
}

function OrdersTab() {
  const { t } = useT()
  const orders = useStore((s) => s.orders)
  const del = useStore((s) => s.deleteOrder)
  if (!orders.length) return <p className="empty">{t.admin.empty}</p>
  return (
    <div className="admin-list">
      {orders.map((o) => (
        <div className="panel order-card" key={o.id}>
          <div className="order-head">
            <strong>
              {o.name} · {o.phone}
            </strong>
            <span className="muted small">{new Date(o.createdAt).toLocaleString()}</span>
          </div>
          <ul>
            {o.lines.map((l) => (
              <li key={l.id}>
                {l.name} × {l.qty} — {fmt(l.price * l.qty)}
              </li>
            ))}
          </ul>
          <p className="small">
            {o.address} · {o.date} {o.time} · {o.payment === 'cash' ? t.cart.cash : t.cart.card}
            {o.recipient && ` · ${o.recipient}`}
          </p>
          {o.note && <p className="small muted">“{o.note}”</p>}
          <div className="order-head">
            <strong>{fmt(o.total)}</strong>
            <button className="btn btn-danger sm" onClick={() => del(o.id)}>
              {t.admin.delete}
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

function MessagesTab() {
  const { t } = useT()
  const messages = useStore((s) => s.messages)
  const del = useStore((s) => s.deleteMessage)
  if (!messages.length) return <p className="empty">{t.admin.empty}</p>
  return (
    <div className="admin-list">
      {messages.map((m) => (
        <div className="panel order-card" key={m.id}>
          <div className="order-head">
            <strong>
              {m.name} {m.phone && `· ${m.phone}`}
            </strong>
            <span className="muted small">{new Date(m.createdAt).toLocaleString()}</span>
          </div>
          <p>{m.message}</p>
          <div className="order-head">
            <span />
            <button className="btn btn-danger sm" onClick={() => del(m.id)}>
              {t.admin.delete}
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

function SettingsTab() {
  const { t } = useT()
  const settings = useStore((s) => s.settings)
  const save = useStore((s) => s.saveSettings)
  const [s, setS] = useState<Settings>(settings)
  const field = (k: keyof Settings, label: string, type = 'text') => (
    <label>
      {label}
      <input
        type={type}
        value={s[k]}
        onChange={(e) => setS({ ...s, [k]: type === 'number' ? Number(e.target.value) : e.target.value })}
      />
    </label>
  )
  return (
    <form
      className="panel admin-form"
      onSubmit={(e) => {
        e.preventDefault()
        save(s)
        toast(t.admin.saved)
      }}
    >
      <div className="row2">
        {field('phone', t.contact.phoneLabel)}
        {field('whatsapp', 'WhatsApp')}
      </div>
      <div className="row2">
        {field('instagram', 'Instagram')}
        {field('email', 'Email')}
      </div>
      {field('address', t.contact.address)}
      <div className="row2">
        {field('deliveryFee', `${t.cart.delivery}, ₼`, 'number')}
        {field('freeDeliveryFrom', `${t.cart.freeFrom}, ₼`, 'number')}
      </div>
      <div className="admin-actions">
        <button className="btn btn-primary">{t.admin.save}</button>
      </div>
    </form>
  )
}
