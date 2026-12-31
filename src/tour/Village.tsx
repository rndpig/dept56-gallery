import { useEffect, useMemo, useRef, useState } from 'react'
import { Spinner } from '../Button'
import data from './village.json'
import { focusRing, primary } from './styles'
import type { Scene, View } from './villageScene'

export type VillagePiece = (typeof data.pieces)[number]

// A house from a link such as /village?piece=<catalog id>
const linked = () => data.pieces.find((p) => p.id && p.id === new URLSearchParams(window.location.search).get('piece')) ?? null
const plain = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]/g, '')
const bar = `min-h-11 rounded-xl border border-emerald-600 bg-emerald-950/90 px-4 text-emerald-50 hover:bg-emerald-900 active:bg-emerald-800 ${focusRing}`

function Details({ piece, onClose }: { piece: VillagePiece; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
    heading.current?.focus({ preventScroll: true })
    // Browsers focus the button at the bottom first, which scrolls a long description past its photo.
    dialog.current?.scrollTo(0, 0)
  }, [])
  return (
    <dialog
      ref={dialog}
      aria-labelledby="piece-name"
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && dialog.current.close()}
      className="own-states m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-2xl border border-emerald-600 bg-emerald-950 p-0 text-emerald-50 backdrop:bg-black/60"
    >
      <div className="space-y-3 p-4">
        {piece.photo && <img src={piece.photo} alt={piece.name} className="mx-auto max-h-[40dvh] w-full rounded-xl bg-white object-contain" />}
        <h2 id="piece-name" ref={heading} tabIndex={-1} className="font-serif text-2xl leading-tight outline-none">
          {piece.name}
        </h2>
        <p className="text-emerald-200">{[piece.area, piece.year && `Introduced in ${piece.year}`].filter(Boolean).join(' · ')}</p>
        <p className="text-lg">{piece.description}</p>
        {piece.confidence !== 'sure' && <p className="text-amber-200">We think this is the one, but we're not certain.</p>}
        <button type="button" className={primary} onClick={() => dialog.current?.close()}>
          Back to the village
        </button>
      </div>
    </dialog>
  )
}

export default function Village() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const pin = useRef<HTMLDivElement>(null)
  const scene = useRef<Scene | null>(null)
  const [loaded, setLoaded] = useState(0)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [piece, setPiece] = useState<VillagePiece | null>(linked)
  const [details, setDetails] = useState(false)
  const [touring, setTouring] = useState(false)
  const [searching, setSearching] = useState(false)
  const [query, setQuery] = useState('')

  useEffect(() => {
    document.title = 'The Village in 3D'
  }, [])

  useEffect(() => {
    let live = true
    setError('')
    setLoaded(0)
    import('./villageScene')
      .then(({ openScene }) => openScene(canvas.current!, pin.current!, data.pieces, linked() ?? data.areas[0], { progress: (f) => live && setLoaded(f), pick: (p) => picked.current(p), closeUp: () => setDetails(true) }))
      .then((s) => {
        if (!live) return s.close()
        scene.current = s
        setLoaded(1)
      })
      .catch((e) => {
        console.error(e)
        if (live) setError('The 3D village did not load. Check your connection and try again.')
      })
    return () => {
      live = false
      scene.current?.close()
      scene.current = null
    }
  }, [attempt])

  useEffect(() => scene.current?.mark(piece), [piece, loaded])

  // Tapping the marked piece again opens its details.
  const picked = useRef<(p: VillagePiece | null) => void>(() => {})
  picked.current = (p) => (p && p === piece && p.description ? setDetails(true) : setPiece(p))

  const tour = () => {
    setPiece(null)
    setSearching(false)
    setTouring(true)
    scene.current?.tour(() => setTouring(false))
  }

  const go = (v: View) => scene.current?.fly(v)
  const matches = useMemo(() => {
    const words = plain(query).split(' ').filter(Boolean)
    return data.pieces.filter((p) => words.every((w) => plain(p.name).includes(w)))
  }, [query])

  return (
    <main className="own-states fixed inset-0 overflow-hidden bg-[#0b1430] text-emerald-50">
      <h1 className="sr-only">The village in 3D</h1>
      <canvas ref={canvas} aria-label="3D model of the village. Drag to turn, pinch or scroll to move closer, tap a house to see its name." className="h-full w-full touch-none" />
      <div ref={pin} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 h-14 w-14 rounded-full border-4 border-amber-300 shadow-[0_0_0_2px_rgb(0_0_0/0.5)]" style={{ display: 'none' }} />

      {loaded < 1 && (
        <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-8 text-center">
          {error ? (
            <>
              <p className="text-lg">{error}</p>
              <button type="button" className={`${primary} max-w-xs`} onClick={() => setAttempt(attempt + 1)}>
                Try again
              </button>
            </>
          ) : (
            <>
              <Spinner className="text-amber-200" />
              <p className="text-lg">Opening the village… {Math.round(loaded * 100)}%</p>
            </>
          )}
        </div>
      )}

      {/* Black at first, so the flight seems to come out of the tunnel. */}
      {touring && <div aria-hidden="true" className="tunnel pointer-events-none absolute inset-0 bg-black" />}
      {touring && (
        <button type="button" autoFocus className={`${bar} absolute bottom-4 left-1/2 -translate-x-1/2`} onClick={() => scene.current?.stop()}>
          Stop the flight
        </button>
      )}

      <div className={`absolute inset-x-0 top-0 flex gap-2 p-3 ${touring ? 'hidden' : ''}`}>
        <a
          href="/tour"
          className={`${bar} flex items-center`}
          onClick={(e) => {
            // Return to the page that opened this one, which may be the gallery or a tour stop.
            if (!document.referrer.startsWith(window.location.origin)) return
            e.preventDefault()
            window.history.back()
          }}
        >
          Back
        </a>
        <button type="button" className={`${bar} flex-1 text-left sm:max-w-sm`} aria-expanded={searching} onClick={() => setSearching(!searching)}>
          Find a house…
        </button>
      </div>

      {searching && (
        <div className="absolute inset-x-3 top-[4.25rem] flex max-h-[65%] flex-col rounded-2xl border border-emerald-600 bg-emerald-950/95 p-3 sm:max-w-md">
          <label className="block">
            <span className="mb-1 block text-amber-200">Name of the house or piece</span>
            <input
              autoFocus
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={`min-h-11 w-full rounded-lg border border-emerald-600 bg-emerald-900 px-3 text-base ${focusRing}`}
            />
          </label>
          <ul className="mt-2 overflow-y-auto">
            {matches.map((p, i) => (
              <li key={i}>
                <button
                  type="button"
                  className="min-h-11 w-full rounded-lg px-3 py-2 text-left hover:bg-emerald-900 active:bg-emerald-800 focus-visible:outline focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-amber-300"
                  onClick={() => {
                    setSearching(false)
                    setPiece(p)
                    go(p)
                  }}
                >
                  {p.name}
                  <span className="block text-sm text-emerald-200">{p.area}</span>
                </button>
              </li>
            ))}
          </ul>
          {!matches.length && <p className="px-3 py-2">No piece in the village has that name.</p>}
        </div>
      )}

      <div className={`absolute inset-x-0 bottom-0 space-y-3 p-3 ${touring ? 'hidden' : ''}`}>
        {piece && !searching && (
          <section aria-live="polite" className="space-y-3 rounded-2xl border border-emerald-600 bg-emerald-950/95 p-3 sm:max-w-md">
            <div className="flex gap-3">
              {piece.photo && <img src={piece.photo} alt="" className="h-20 w-20 shrink-0 rounded-lg bg-white object-contain" />}
              <div className="min-w-0 flex-1">
                <h2 className="font-serif text-xl leading-tight">{piece.name}</h2>
                <p className="text-sm text-emerald-200">{piece.area}</p>
                {piece.confidence !== 'sure' && <p className="text-sm text-amber-200">We think this is the one, but we're not certain.</p>}
              </div>
            </div>
            <div className="flex gap-2">
              {piece.description && (
                <button type="button" className={bar} onClick={() => setDetails(true)}>
                  Details
                </button>
              )}
              <button type="button" className={bar} onClick={() => go(piece)}>
                Fly closer
              </button>
              <button type="button" className={bar} onClick={() => setPiece(null)}>
                Close
              </button>
            </div>
          </section>
        )}
        <nav aria-label="Parts of the village" className="flex gap-2 overflow-x-auto p-1">
          <button type="button" className={`${bar} shrink-0 !border-amber-300 text-amber-200`} disabled={loaded < 1} onClick={tour}>
            Fly through
          </button>
          {data.areas.map((a) => (
            <button key={a.name} type="button" className={`${bar} shrink-0`} disabled={loaded < 1} onClick={() => go(a)}>
              {a.name}
            </button>
          ))}
        </nav>
      </div>
      {details && piece && <Details piece={piece} onClose={() => setDetails(false)} />}
    </main>
  )
}
