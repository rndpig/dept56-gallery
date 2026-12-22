import { useEffect, useState } from 'react'
import { tally } from './tally'
import { loadHouses, watchVotes, type VoteHouse } from './votes'

const SHOWN = 5

/** Live results, meant for a TV or tablet at the open house. */
export default function Results() {
  const [houses, setHouses] = useState<Map<string, VoteHouse> | null>(null)
  const [votes, setVotes] = useState<string[] | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    document.title = 'Village Favorites'
    loadHouses()
      .then((h) => setHouses(new Map(h.map((x) => [x.id, x]))))
      .catch(() => setError(true))
    return watchVotes(setVotes, () => setError(true))
  }, [])

  const top = tally(votes ?? []).slice(0, SHOWN)

  return (
    <main className="min-h-screen bg-emerald-950 px-5 py-8 text-emerald-50 lg:px-16">
      <div className="mx-auto max-w-5xl space-y-6">
        <h1 className="font-serif text-4xl lg:text-6xl">Village favorites</h1>
        <p className="text-lg text-amber-200 lg:text-2xl">
          {votes && `${votes.length} ${votes.length === 1 ? 'vote' : 'votes'} so far. `}
          Vote at dept56.rndpig.com/tour
        </p>
        {error && <p role="alert">The results didn't load. Reload the page to try again.</p>}
        {houses && (
          <ol className="space-y-4">
            {top.map(([id, count]) => (
              <li key={id} className="flex items-center gap-4 lg:gap-6">
                <img
                  src={houses.get(id)?.photo}
                  alt=""
                  className="h-20 w-20 shrink-0 rounded-xl bg-white object-contain p-1 lg:h-28 lg:w-28"
                />
                <div className="min-w-0 flex-1">
                  <p className="flex justify-between gap-4 text-lg lg:text-3xl">
                    <span>{houses.get(id)?.name ?? 'Removed house'}</span>
                    <span className="font-semibold text-amber-200">{count}</span>
                  </p>
                  <div className="mt-2 h-3 rounded-full bg-emerald-900 lg:h-5">
                    <div
                      className="h-full rounded-full bg-amber-300 transition-[width] duration-500 motion-reduce:transition-none"
                      style={{ width: `${(count / top[0][1]) * 100}%` }}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </main>
  )
}
