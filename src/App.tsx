import { lazy, Suspense } from 'react'

// Loaded separately so guests on the tour don't download the whole gallery.
const DeptApp = lazy(() => import('./DeptApp'))
const guestPages: Record<string, ReturnType<typeof lazy>> = {
  '/tour': lazy(() => import('./tour/Tour')),
  '/tour/vote': lazy(() => import('./tour/Vote')),
  '/village': lazy(() => import('./tour/Village')),
  '/tour/results': lazy(() => import('./tour/Results')),
}

export default function App() {
  const Page = guestPages[window.location.pathname.replace(/\/$/, '')] ?? DeptApp
  return (
    <Suspense fallback={null}>
      <Page />
    </Suspense>
  )
}
