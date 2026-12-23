import { useState } from 'react'
import { reveal } from '../anim'
import { useT } from '../i18n'
import { uid, useStore, waLink } from '../store'
import { Title } from '../components/Motion'
import { Clock, Insta, Mail, Phone, Pin, Whatsapp } from '../components/Icons'

export function Contact() {
  const { t } = useT()
  const settings = useStore((s) => s.settings)
  const addMessage = useStore((s) => s.addMessage)
  const [form, setForm] = useState({ name: '', phone: '', message: '' })
  const [sent, setSent] = useState(false)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.message.trim()) return
    addMessage({ id: uid(), createdAt: Date.now(), ...form })
    const text = [form.message, '', form.name, form.phone].filter((x, i) => i === 1 || x).join('\n')
    window.open(waLink(settings.whatsapp, text), '_blank', 'noopener')
    setForm({ name: '', phone: '', message: '' })
    setSent(true)
  }

  return (
    <section className="section page-top">
      <div className="container contact">
        <div>
          <p className="kicker" ref={reveal}>{t.contact.kicker}</p>
          <Title text={t.contact.title} />
          <p className="lead" ref={reveal}>{t.contact.text}</p>
          <ul className="contact-list">
            <li ref={reveal}>
              <Phone />
              <div>
                <span className="muted small">{t.contact.phoneLabel}</span>
                <a className="draw" href={`tel:${settings.phone.replace(/\s/g, '')}`}>{settings.phone}</a>
              </div>
            </li>
            <li ref={reveal}>
              <Whatsapp />
              <div>
                <span className="muted small">WhatsApp</span>
                <a className="draw" href={`https://wa.me/${settings.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer">
                  {settings.whatsapp.replace(/^\+?(\d{3})(\d{2})(\d{3})(\d{2})(\d{2})$/, '+$1 $2 $3 $4 $5')}
                </a>
              </div>
            </li>
            <li ref={reveal}>
              <Insta />
              <div>
                <span className="muted small">Instagram</span>
                <a className="draw" href={`https://instagram.com/${settings.instagram}`} target="_blank" rel="noreferrer">
                  @{settings.instagram}
                </a>
              </div>
            </li>
            {settings.email && (
            <li ref={reveal}>
              <Mail />
              <div>
                <span className="muted small">E-poçt</span>
                <a className="draw" href={`mailto:${settings.email}`}>{settings.email}</a>
              </div>
            </li>
            )}
            <li ref={reveal}>
              <Pin />
              <div>
                <span className="muted small">{t.contact.address}</span>
                <span>{settings.address}</span>
              </div>
            </li>
            <li ref={reveal}>
              <Clock />
              <div>
                <span className="muted small">{t.contact.hours}</span>
                <span>{t.contact.hoursValue}</span>
              </div>
            </li>
          </ul>
        </div>
        <form className="panel checkout-form" ref={reveal} onSubmit={submit}>
          <label>
            {t.contact.name}
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label>
            {t.contact.phone}
            <input type="tel" placeholder="+994" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </label>
          <label>
            {t.contact.message}
            <textarea required rows={6} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </label>
          {sent && <p className="form-ok">✦ {t.contact.sent}</p>}
          <button className="btn btn-primary full" type="submit">
            {t.contact.send}
          </button>
        </form>
      </div>
    </section>
  )
}
