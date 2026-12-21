import type { Product } from '../data/products'
import { BouquetArt } from './BouquetArt'

export function ProductImage({ p, className = 'media-fill' }: { p: Product; className?: string }) {
  if (p.image) return <img src={p.image} alt={p.name.en} className={className} loading="lazy" />
  return <BouquetArt id={p.id} palette={p.palette} kind={p.collection === 'box' ? 'box' : 'bouquet'} className={`${className} art`} />
}
