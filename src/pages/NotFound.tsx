import { reveal } from '../anim'
import { useT } from '../i18n'

export function NotFound() {
  const { t } = useT()
  return (
    <section className="section page-top">
      <div className="container empty big-empty">
        <div className="big-404 grad-text" ref={reveal}>404</div>
        <h1 className="h2" ref={reveal}>{t.notFound.title}</h1>
        <p ref={reveal}>{t.notFound.text}</p>
        <a href="/" className="btn btn-primary" ref={reveal}>
          {t.notFound.home}
        </a>
      </div>
    </section>
  )
}
