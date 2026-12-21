import { Link } from 'react-router-dom'
import { useT } from '../i18n'

export function NotFound() {
  const { t } = useT()
  return (
    <section className="section page-top">
      <div className="container empty big-empty">
        <div className="big-404 grad-text">404</div>
        <h1 className="h2">{t.notFound.title}</h1>
        <p>{t.notFound.text}</p>
        <Link to="/" className="btn btn-primary">
          {t.notFound.home}
        </Link>
      </div>
    </section>
  )
}
