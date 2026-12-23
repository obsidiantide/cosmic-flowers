import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { reveal, useRearrange } from '../anim'
import { useT } from '../i18n'
import { fmt, uid, useStore, waLink } from '../store'
import { Trash, Whatsapp } from '../components/Icons'
import { LogoMark } from '../components/Logo'
import { Dropdown, Roll, Title } from '../components/Motion'
import { ProductImage } from '../components/ProductImage'

const today = () => new Date().toISOString().slice(0, 10)
const slots = ['10:00–12:00', '12:00–14:00', '14:00–16:00', '16:00–18:00', '18:00–20:00', '20:00–22:00', '22:00–00:00']

export function Cart() {
  const { t, lang } = useT()
  const cart = useStore((s) => s.cart)
  const products = useStore((s) => s.products)
  const settings = useStore((s) => s.settings)
  const setQty = useStore((s) => s.setQty)
  const removeFromCart = useStore((s) => s.removeFromCart)
  const clearCart = useStore((s) => s.clearCart)
  const addOrder = useStore((s) => s.addOrder)
  const [form, setForm] = useState({
    name: '',
    phone: '',
    recipient: '',
    address: '',
    date: today(),
    time: slots[0],
    note: '',
    payment: 'cash' as 'cash' | 'card',
  })
  const [error, setError] = useState({ text: '', n: 0 })
  const [done, setDone] = useState(false)

  const lines = cart
    .map((l) => ({ ...l, p: products.find((p) => p.id === l.id) }))
    .filter((l): l is typeof l & { p: NonNullable<typeof l.p> } => Boolean(l.p))
  const subtotal = lines.reduce((s, l) => s + l.p.price * l.qty, 0)
  const delivery = subtotal >= settings.freeDeliveryFrom ? 0 : settings.deliveryFee
  const total = subtotal + delivery
  const list = useRef<HTMLDivElement>(null)
  useRearrange(list, `${lines.map((l) => l.id).join()} ${delivery > 0}`)

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.phone.trim() || !form.address.trim()) {
      setError((e) => ({ text: t.cart.required, n: e.n + 1 }))
      return
    }
    setError({ text: '', n: 0 })
    const order = {
      id: uid(),
      createdAt: Date.now(),
      ...form,
      lines: lines.map((l) => ({ id: l.id, name: l.p.name[lang], qty: l.qty, price: l.p.price })),
      total,
    }
    addOrder(order)
    const text = [
      `🪐 Cosmic — ${t.cart.checkout}`,
      '',
      ...order.lines.map((l) => `• ${l.name} × ${l.qty} — ${fmt(l.price * l.qty)}`),
      `${t.cart.delivery}: ${delivery ? fmt(delivery) : t.cart.free}`,
      `${t.cart.total}: ${fmt(total)}`,
      '',
      `${t.cart.name}: ${form.name}`,
      `${t.cart.phone}: ${form.phone}`,
      form.recipient && `${t.cart.recipient}: ${form.recipient}`,
      `${t.cart.address}: ${form.address}`,
      `${t.cart.date}: ${form.date}, ${form.time}`,
      `${t.cart.payment}: ${form.payment === 'cash' ? t.cart.cash : t.cart.card}`,
      form.note && `${t.cart.note}: ${form.note}`,
    ]
      .filter(Boolean)
      .join('\n')
    window.open(waLink(settings.whatsapp, text), '_blank', 'noopener')
    clearCart()
    setDone(true)
    scrollTo(0, 0) // the page gets much shorter, the thank-you is at its top
  }

  if (done)
    return (
      <section className="section page-top">
        <div className="container empty big-empty">
          <div className="stamped">
            <LogoMark size={148} />
          </div>
          <h1 className="h2" ref={reveal}>{t.cart.sent}</h1>
          <p ref={reveal}>{t.cart.sentText}</p>
          <Link to="/catalog" viewTransition ref={reveal} className="btn btn-primary">
            {t.nav.catalog}
          </Link>
        </div>
      </section>
    )

  if (!lines.length)
    return (
      <section className="section page-top">
        <div className="container empty big-empty">
          <h1 className="h2" ref={reveal}>{t.cart.empty}</h1>
          <p ref={reveal}>{t.cart.emptyText}</p>
          <Link to="/catalog" viewTransition ref={reveal} className="btn btn-primary">
            {t.nav.catalog}
          </Link>
        </div>
      </section>
    )

  return (
    <section className="section page-top">
      <div className="container">
        <Title text={t.cart.title} />
        <div className="cart-layout">
          <div className="cart-list" ref={list}>
            {lines.map((l) => (
              <div className="cart-item" key={l.id} ref={reveal}>
                <Link to={`/product/${l.id}`} viewTransition className="cart-thumb">
                  <ProductImage p={l.p} />
                </Link>
                <div className="cart-info">
                  <Link to={`/product/${l.id}`} viewTransition className="card-title">
                    {l.p.name[lang]}
                  </Link>
                  <span className="muted small">{l.p.composition[lang]}</span>
                  <div className="qty small-qty">
                    <button onClick={() => setQty(l.id, l.qty - 1)} aria-label="−">
                      −
                    </button>
                    <Roll value={l.qty} />
                    <button onClick={() => setQty(l.id, l.qty + 1)} aria-label="+">
                      +
                    </button>
                  </div>
                </div>
                <div className="cart-right">
                  <strong>
                    <Roll value={l.p.price * l.qty}>{fmt(l.p.price * l.qty)}</Roll>
                  </strong>
                  <button className="icon-btn" onClick={() => removeFromCart(l.id)} aria-label={t.cart.remove}>
                    <Trash width={18} height={18} />
                  </button>
                </div>
              </div>
            ))}
            <div className="summary" ref={reveal}>
              <div>
                <span>{t.cart.subtotal}</span>
                <Roll value={subtotal}>{fmt(subtotal)}</Roll>
              </div>
              <div>
                <span>{t.cart.delivery}</span>
                <span>{delivery ? fmt(delivery) : t.cart.free}</span>
              </div>
              {delivery > 0 && (
                <p className="muted small">
                  {fmt(settings.freeDeliveryFrom)}+ — {t.cart.freeFrom}
                </p>
              )}
              <div className="summary-total">
                <span>{t.cart.total}</span>
                <Roll value={total}>{fmt(total)}</Roll>
              </div>
            </div>
          </div>

          <form className="checkout-form panel" ref={reveal} onSubmit={submit} noValidate>
            <h2 className="h3">{t.cart.form}</h2>
            <div className="row2">
              <label>
                {t.cart.name}*
                <input value={form.name} onChange={set('name')} autoComplete="name" />
              </label>
              <label>
                {t.cart.phone}*
                <input value={form.phone} onChange={set('phone')} type="tel" placeholder="+994" autoComplete="tel" />
              </label>
            </div>
            <label>
              {t.cart.recipient}
              <input value={form.recipient} onChange={set('recipient')} />
            </label>
            <label>
              {t.cart.address}*
              <input value={form.address} onChange={set('address')} autoComplete="street-address" />
            </label>
            <div className="row2">
              <label>
                {t.cart.date}
                <input type="date" value={form.date} min={today()} onChange={set('date')} />
              </label>
              <div className="label">
                {t.cart.time}
                <Dropdown wide label={t.cart.time} value={form.time} onChange={(time) => setForm((f) => ({ ...f, time }))} options={slots.map((s) => ({ id: s, label: s }))} />
              </div>
            </div>
            <label>
              {t.cart.note}
              <textarea rows={3} value={form.note} onChange={set('note')} />
            </label>
            <fieldset className="radio-row">
              <legend>{t.cart.payment}</legend>
              {(['cash', 'card'] as const).map((m) => (
                <label key={m} className={`radio ${form.payment === m ? 'is-active' : ''}`}>
                  <input type="radio" name="pay" checked={form.payment === m} onChange={() => setForm((f) => ({ ...f, payment: m }))} />
                  {m === 'cash' ? t.cart.cash : t.cart.card}
                </label>
              ))}
            </fieldset>
            {error.text && (
              <p className="form-error" role="alert" key={error.n}>
                {error.text}
              </p>
            )}
            <button className="btn btn-primary full" type="submit">
              <Whatsapp width={18} height={18} /> {t.cart.checkout} · {fmt(total)}
            </button>
          </form>
        </div>
      </div>
    </section>
  )
}
