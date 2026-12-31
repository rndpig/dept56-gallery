import { useEffect, useRef, useState } from 'react'
import pieces from './pieces.json'
import { found, finished, skip, start, type Mode, type Progress } from './progress'
import { focusRing, primary, secondary } from './styles'

type Piece = (typeof pieces)[number]

const SAVE_KEY = 'd56-tour'
const byId = new Map(pieces.map((p) => [p.id, p]))

// Guests lock their phones between stops, so progress survives a reload.
function load(): Progress | null {
  try {
    const p = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null') as Progress | null
    return p && [...p.queue, ...p.done].every((id) => byId.has(id)) ? p : null
  } catch {
    return null
  }
}

function save(p: Progress | null) {
  try {
    if (p) localStorage.setItem(SAVE_KEY, JSON.stringify(p))
    else localStorage.removeItem(SAVE_KEY)
  } catch {
    // Private browsing: the tour still works, it just won't survive a reload.
  }
}

const MODES: { mode: Mode; title: string; blurb: string }[] = [
  { mode: 'tour', title: 'Take the tour', blurb: 'Eight favorite stops, with a story at each one.' },
  { mode: 'kids', title: 'Picture hunt', blurb: 'See a picture, then find the real thing. Three to find.' },
  { mode: 'expert', title: 'Riddle hunt', blurb: 'No pictures. Solve three riddles by looking closely.' },
]

function Photo({ piece }: { piece: Piece }) {
  return (
    <img
      src={piece.photo}
      alt={piece.name}
      className="mx-auto aspect-square w-full max-w-sm rounded-2xl bg-white object-contain p-3"
    />
  )
}

function Step({ progress, onChange }: { progress: Progress; onChange: (p: Progress) => void }) {
  const piece = byId.get(progress.queue[0])!
  const { mode } = progress
  const [revealed, setRevealed] = useState(false)
  const [wrong, setWrong] = useState<string[]>([])
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    window.scrollTo(0, 0)
    heading.current?.focus()
  }, [revealed])

  const showPiece = mode === 'tour' || revealed
  const count =
    mode === 'tour'
      ? `Stop ${progress.goal - progress.queue.length + 1} of ${progress.goal}`
      : `Find ${progress.done.length + 1} of ${progress.goal}`

  return (
    <div className="space-y-5">
      <p className="text-amber-200">{count}</p>
      <h1 ref={heading} tabIndex={-1} className="font-serif text-3xl leading-tight text-balance outline-none">
        {showPiece ? (revealed ? `You found ${piece.name}!` : piece.name) : mode === 'kids' ? 'Can you find this one?' : piece.riddle}
      </h1>

      {(showPiece || mode === 'kids') && <Photo piece={piece} />}
      {piece.where && !revealed && (
        <p className="rounded-xl bg-emerald-900 px-4 py-3">
          <span className="font-semibold text-amber-200">Where to look: </span>
          {piece.where}
          {mode === 'tour' && (
            <a href={`/village?piece=${piece.id}`} className={`-mx-2 mt-1 flex min-h-11 items-center rounded-lg px-2 text-amber-200 underline hover:bg-emerald-800 active:bg-emerald-700 ${focusRing}`}>
              Show me in 3D
            </a>
          )}
        </p>
      )}

      {showPiece && <p className="text-lg">{piece.story}</p>}

      {mode === 'tour' && (
        <details className="rounded-xl bg-emerald-900 px-4 py-3">
          <summary className={`-mx-4 -my-3 cursor-pointer rounded-xl px-4 py-3 hover:bg-emerald-800 active:bg-emerald-700 ${focusRing}`}>Look closer: {piece.question}</summary>
          <p className="mt-2 font-semibold text-amber-200">{piece.answer}</p>
        </details>
      )}

      {mode === 'expert' && !revealed && (
        <div className="space-y-3">
          <p className="text-lg">Found it? Prove it. {piece.question}</p>
          {piece.options.map((option) => (
            <button
              key={option}
              type="button"
              disabled={wrong.includes(option)}
              onClick={() => (option === piece.answer ? setRevealed(true) : setWrong([...wrong, option]))}
              className={`${secondary} text-left disabled:line-through disabled:opacity-60`}
            >
              {option}
            </button>
          ))}
          <p role="status" className="text-amber-200">
            {wrong.length > 0 && 'Not quite. Take another look.'}
          </p>
        </div>
      )}

      {showPiece && (
        <button type="button" className={primary} onClick={() => onChange(found(progress))}>
          {mode === 'tour' ? 'Found it. Next' : 'Next'}
        </button>
      )}
      {mode === 'kids' && !revealed && (
        <button type="button" className={primary} onClick={() => setRevealed(true)}>
          I found it!
        </button>
      )}
      {!revealed && (
        <button type="button" className={secondary} onClick={() => onChange(skip(progress))}>
          {mode === 'tour' ? "Can't find it. Skip this stop" : "Can't find it. Try a different one"}
        </button>
      )}
    </div>
  )
}

function Finish({ progress, onRestart }: { progress: Progress; onRestart: () => void }) {
  return (
    <div className="space-y-5">
      <h1 className="font-serif text-3xl leading-tight text-balance">
        {progress.mode === 'tour' ? "That's the tour!" : 'You found all three!'}
      </h1>
      {progress.mode !== 'tour' && <p className="text-lg">Show this screen to your host.</p>}
      <ul className="grid grid-cols-2 gap-3">
        {progress.done.map((id) => {
          const piece = byId.get(id)!
          return (
            <li key={id} className="space-y-1 text-sm">
              <Photo piece={piece} />
              <p>{piece.name}</p>
            </li>
          )
        })}
      </ul>
      <a href="/tour/vote" className={`${primary} block text-center`}>
        Vote for your favorite house
      </a>
      <button type="button" className={secondary} onClick={onRestart}>
        Play again
      </button>
      <a href="/" className={`${secondary} block text-center`}>
        See the whole collection
      </a>
    </div>
  )
}

export default function Tour() {
  const [progress, setProgress] = useState<Progress | null>(load)

  useEffect(() => {
    document.title = 'Village Tour'
  }, [])

  const update = (p: Progress | null) => {
    save(p)
    setProgress(p)
    window.scrollTo(0, 0)
  }

  return (
    <main className="own-states min-h-screen bg-emerald-950 px-5 py-8 text-emerald-50">
      <div className="mx-auto max-w-md">
        {!progress ? (
          <div className="space-y-5">
            <h1 className="font-serif text-4xl leading-tight text-balance">Welcome to the North Pole</h1>
            <p className="text-lg">Pick a way to explore the village. Please look with your eyes, not your hands.</p>
            {MODES.map(({ mode, title, blurb }) => (
              <button
                key={mode}
                type="button"
                onClick={() => update(start(mode, pieces))}
                className={`w-full rounded-2xl bg-emerald-900 p-5 text-left hover:bg-emerald-800 active:bg-emerald-700 ${focusRing}`}
              >
                <span className="block text-xl font-semibold text-amber-200">{title}</span>
                <span className="mt-1 block">{blurb}</span>
              </button>
            ))}
            <a href="/village" className={`block rounded-2xl bg-emerald-900 p-5 hover:bg-emerald-800 active:bg-emerald-700 ${focusRing}`}>
              <span className="block text-xl font-semibold text-amber-200">See the village in 3D</span>
              <span className="mt-1 block">Fly around the whole display and find any house by name.</span>
            </a>
            <a href="/tour/vote" className={`block rounded-2xl bg-emerald-900 p-5 hover:bg-emerald-800 active:bg-emerald-700 ${focusRing}`}>
              <span className="block text-xl font-semibold text-amber-200">Vote for your favorite</span>
              <span className="mt-1 block">Pick the house you love most. One vote per phone.</span>
            </a>
            <a href="/" className={`${secondary} block text-center`}>
              See the whole collection
            </a>
          </div>
        ) : finished(progress) ? (
          <Finish progress={progress} onRestart={() => update(null)} />
        ) : (
          <>
            <Step key={progress.queue[0]} progress={progress} onChange={update} />
            <button
              type="button"
              className={`mt-6 w-full rounded py-3 text-emerald-200 underline hover:bg-emerald-900 active:bg-emerald-800 ${focusRing}`}
              onClick={() => update(null)}
            >
              Start over
            </button>
          </>
        )}
      </div>
    </main>
  )
}
