import { createBrowserRouter, createRoutesFromElements, Route, RouterProvider, useParams } from 'react-router-dom'
import { skipEntrances } from './anim'
import { Layout } from './components/Layout'
import { Catalog } from './pages/Catalog'
import { ProductPage } from './pages/Product'
import { Favorites } from './pages/Favorites'
import { Cart } from './pages/Cart'
import { About } from './pages/About'
import { Contact } from './pages/Contact'
import { NotFound } from './pages/NotFound'

/** Every product is a page of its own, so the next one starts fresh. */
function Product() {
  const { id } = useParams()
  return <ProductPage key={id} />
}

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<Layout />}>
      <Route path="/catalog" element={<Catalog key="all" />} />
      <Route path="/bouquets" element={<Catalog key="ready" readyOnly />} />
      <Route path="/product/:id" element={<Product />} />
      <Route path="/favorites" element={<Favorites />} />
      <Route path="/cart" element={<Cart />} />
      <Route path="/about" element={<About />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/admin" lazy={async () => ({ Component: (await import('./pages/Admin')).Admin })} />
      <Route path="*" element={<NotFound />} />
    </Route>,
  ),
)
router.subscribe((s) => skipEntrances(s.historyAction === 'POP'))

export default function App() {
  return <RouterProvider router={router} />
}
