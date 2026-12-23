import type { Product } from '../data/products'
import { BouquetArt } from './BouquetArt'

/** Photos fade in once they are really there; cached ones are there at once. */
const shown = (img: HTMLImageElement | null) => {
  if (img?.complete) img.dataset.ready = ''
}

export function ProductImage({ p, className = 'media-fill' }: { p: Product; className?: string }) {
  if (p.image) return <img src={p.image} alt={p.name.az} className={`${className} photo`} loading="lazy" decoding="async" ref={shown} onLoad={(e) => shown(e.currentTarget)} />
  return <BouquetArt id={p.id} palette={p.palette} kind={p.collection === 'box' ? 'box' : 'bouquet'} className={`${className} art`} />
}
