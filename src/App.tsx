import { lazy, Suspense } from 'react'

// Loaded separately so guests on the tour don't download the whole gallery.
const DeptApp = lazy(() => import('./DeptApp'))
const Tour = lazy(() => import('./tour/Tour'))

export default function App() {
  const isTour = /^\/tour\/?$/.test(window.location.pathname)
  return <Suspense fallback={null}>{isTour ? <Tour /> : <DeptApp />}</Suspense>
}
