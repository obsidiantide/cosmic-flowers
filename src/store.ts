import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Lang } from './i18n'
import { seedProducts, type Product } from './data/products'

export type Theme = 'light' | 'dark'

export type Settings = {
  phone: string
  whatsapp: string
  instagram: string
  email: string
  address: string
  deliveryFee: number
  freeDeliveryFrom: number
}

export type CartLine = { id: string; qty: number }

export type Order = {
  id: string
  createdAt: number
  name: string
  phone: string
  recipient: string
  address: string
  date: string
  time: string
  note: string
  payment: 'cash' | 'card'
  lines: { id: string; name: string; qty: number; price: number }[]
  total: number
}

export type Message = {
  id: string
  createdAt: number
  name: string
  phone: string
  message: string
}

// Contact details from the @cosmic.baku Instagram profile.
// They can be changed from /admin → Settings without touching code.
export const defaultSettings: Settings = {
  phone: '+994 70 222 07 09',
  whatsapp: '+994702220709',
  instagram: 'cosmic.baku',
  email: '',
  address: 'Ağ Şəhər, Xəqani Rüstəmov 8, Bakı',
  deliveryFee: 10,
  freeDeliveryFrom: 200,
}

type State = {
  lang: Lang
  theme: Theme
  cart: CartLine[]
  favorites: string[]
  products: Product[]
  settings: Settings
  orders: Order[]
  messages: Message[]
  setLang: (l: Lang) => void
  toggleTheme: () => void
  addToCart: (id: string, qty?: number) => void
  setQty: (id: string, qty: number) => void
  removeFromCart: (id: string) => void
  clearCart: () => void
  toggleFavorite: (id: string) => void
  upsertProduct: (p: Product) => void
  deleteProduct: (id: string) => void
  resetProducts: () => void
  saveSettings: (s: Settings) => void
  addOrder: (o: Order) => void
  addMessage: (m: Message) => void
  deleteOrder: (id: string) => void
  deleteMessage: (id: string) => void
}

const prefersDark =
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches

export const useStore = create<State>()(
  persist(
    (set) => ({
      lang: 'ru',
      theme: prefersDark ? 'dark' : 'light',
      cart: [],
      favorites: [],
      products: seedProducts,
      settings: defaultSettings,
      orders: [],
      messages: [],
      setLang: (lang) => set({ lang }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      addToCart: (id, qty = 1) =>
        set((s) => {
          const line = s.cart.find((l) => l.id === id)
          if (line) return { cart: s.cart.map((l) => (l.id === id ? { ...l, qty: l.qty + qty } : l)) }
          return { cart: [...s.cart, { id, qty }] }
        }),
      setQty: (id, qty) =>
        set((s) => ({
          cart: qty <= 0 ? s.cart.filter((l) => l.id !== id) : s.cart.map((l) => (l.id === id ? { ...l, qty } : l)),
        })),
      removeFromCart: (id) => set((s) => ({ cart: s.cart.filter((l) => l.id !== id) })),
      clearCart: () => set({ cart: [] }),
      toggleFavorite: (id) =>
        set((s) => ({
          favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [...s.favorites, id],
        })),
      upsertProduct: (p) =>
        set((s) => {
          const exists = s.products.some((x) => x.id === p.id)
          return { products: exists ? s.products.map((x) => (x.id === p.id ? p : x)) : [p, ...s.products] }
        }),
      deleteProduct: (id) =>
        set((s) => ({
          products: s.products.filter((p) => p.id !== id),
          cart: s.cart.filter((l) => l.id !== id),
          favorites: s.favorites.filter((f) => f !== id),
        })),
      resetProducts: () => set({ products: seedProducts }),
      saveSettings: (settings) => set({ settings }),
      addOrder: (o) => set((s) => ({ orders: [o, ...s.orders] })),
      addMessage: (m) => set((s) => ({ messages: [m, ...s.messages] })),
      deleteOrder: (id) => set((s) => ({ orders: s.orders.filter((o) => o.id !== id) })),
      deleteMessage: (id) => set((s) => ({ messages: s.messages.filter((m) => m.id !== id) })),
    }),
    {
      name: 'cosmic-flowers',
      version: 2,
      // v2: real contact details replaced the placeholders
      migrate: (persisted, version) => {
        const s = persisted as Partial<State>
        if (version < 2) return { ...s, settings: defaultSettings } as State
        return s as State
      },
    },
  ),
)

export const fmt = (n: number) => `${n.toLocaleString('ru-RU')} ₼`

export const uid = () => Math.random().toString(36).slice(2, 10)

export function waLink(phone: string, text: string) {
  return `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`
}
