import { useT } from '../i18n'
import { BouquetArt } from '../components/BouquetArt'
import { Hand, Sparkle, Truck } from '../components/Icons'

export function About() {
  const { t } = useT()
  return (
    <section className="section page-top">
      <div className="container about">
        <div>
          <p className="kicker">{t.about.kicker}</p>
          <h1 className="h1">{t.about.title}</h1>
          <p className="lead">{t.about.p1}</p>
          <p className="lead">{t.about.p2}</p>
          <ul className="values">
            <li>
              <Sparkle /> {t.about.v1}
            </li>
            <li>
              <Hand /> {t.about.v2}
            </li>
            <li>
              <Truck /> {t.about.v3}
            </li>
          </ul>
        </div>
        <div className="about-visual">
          <div className="about-tile t1">
            <BouquetArt id="nebula" palette={['#ff9ccf', '#9fc8ff', '#ffd1ea', '#6d8bff']} />
          </div>
          <div className="about-tile t2">
            <BouquetArt id="orbit" palette={['#ff7eb6', '#ffc2dc', '#ff4f9a']} kind="box" />
          </div>
          <div className="about-tile t3">
            <BouquetArt id="pisces" palette={['#5cc8ff', '#8fe3e0', '#3a7bff']} />
          </div>
        </div>
      </div>
    </section>
  )
}
