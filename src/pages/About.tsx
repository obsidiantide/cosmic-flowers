import { reveal } from '../anim'
import { useT } from '../i18n'
import { BouquetArt } from '../components/BouquetArt'
import { Title } from '../components/Motion'
import { Hand, Sparkle, Truck } from '../components/Icons'

export function About() {
  const { t } = useT()
  return (
    <section className="section page-top">
      <div className="container about">
        <div>
          <p className="kicker" ref={reveal}>{t.about.kicker}</p>
          <Title text={t.about.title} />
          <p className="lead" ref={reveal}>{t.about.p1}</p>
          <p className="lead" ref={reveal}>{t.about.p2}</p>
          <ul className="values">
            <li ref={reveal}>
              <Sparkle /> {t.about.v1}
            </li>
            <li ref={reveal}>
              <Hand /> {t.about.v2}
            </li>
            <li ref={reveal}>
              <Truck /> {t.about.v3}
            </li>
          </ul>
        </div>
        <div className="about-visual">
          <div className="about-tile t1" ref={reveal}>
            <BouquetArt id="nebula" palette={['#ff9ccf', '#9fc8ff', '#ffd1ea', '#6d8bff']} />
          </div>
          <div className="about-tile t2" ref={reveal}>
            <BouquetArt id="orbit" palette={['#ff7eb6', '#ffc2dc', '#ff4f9a']} kind="box" />
          </div>
          <div className="about-tile t3" ref={reveal}>
            <BouquetArt id="pisces" palette={['#5cc8ff', '#8fe3e0', '#3a7bff']} />
          </div>
        </div>
      </div>
    </section>
  )
}
