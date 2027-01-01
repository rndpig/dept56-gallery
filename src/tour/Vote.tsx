import { useEffect, useState } from 'react'
import { Spinner } from '../Button'
import { focusRing, secondary } from './styles'
import { castVote, loadHouses, loadMyVote, notOnDisplay, type VoteHouse } from './votes'

export default function Vote() {
  const [houses, setHouses] = useState<VoteHouse[] | null>(null)
  const [vote, setVote] = useState<string | null>(null)
  const [saving, setSaving] = useState<string | null>(null) // the house being saved
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    document.title = 'Vote for Your Favorite'
    Promise.all([loadHouses(), loadMyVote()])
      .then(([h, v]) => {
        setHouses(h.filter((x) => !notOnDisplay.has(x.id)))
        setVote(v)
      })
      .catch(() => setError("The houses didn't load. Check your connection and reload the page."))
  }, [])

  const choose = async (id: string) => {
    if (saving) return
    setSaving(id)
    setError('')
    try {
      await castVote(id)
      setVote(id)
    } catch {
      setError("Your vote didn't save. Please try again.")
    } finally {
      setSaving(null)
    }
  }

  const chosen = houses?.find((h) => h.id === vote)
  const shown = houses?.filter((h) => h.name.toLowerCase().includes(search.trim().toLowerCase()))

  return (
    <main className="own-states min-h-screen bg-emerald-950 px-5 py-8 text-emerald-50">
      <div className="mx-auto max-w-3xl space-y-5">
        <h1 className="font-serif text-3xl leading-tight text-balance">Vote for your favorite house</h1>
        <div className="sticky top-0 z-10 -mx-5 space-y-3 bg-emerald-950 px-5 py-3">
          <p role="status" className="text-lg text-amber-200">
            {saving
              ? 'Saving your vote…'
              : chosen
                ? `You voted for ${chosen.name}. Tap another house to change it.`
                : houses
                  ? 'Tap a house to vote. One vote per phone.'
                  : !error && 'Loading the houses…'}
          </p>
          {error && (
            <p role="alert" className="rounded-xl bg-red-100 px-4 py-3 text-red-900">
              {error}
            </p>
          )}
          <input
            type="search"
            aria-label="Search houses by name"
            placeholder="Search by name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`w-full rounded-xl bg-white px-4 py-3 text-base text-emerald-950 placeholder:text-emerald-800 ${focusRing}`}
          />
        </div>
        {shown?.length === 0 && <p>No house matches that name.</p>}
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {shown?.map((h) => (
            <li key={h.id}>
              <button
                type="button"
                aria-pressed={h.id === vote}
                disabled={!!saving && saving !== h.id}
                aria-busy={saving === h.id || undefined}
                onClick={() => choose(h.id)}
                className={`relative h-full w-full rounded-2xl p-2 text-left text-sm disabled:opacity-70 ${focusRing} ${
                  h.id === vote
                    ? `bg-amber-300 font-semibold text-emerald-950 ${saving ? '' : 'hover:bg-amber-200 active:bg-amber-500'}`
                    : `bg-emerald-900 ${saving ? '' : 'hover:bg-emerald-800 active:bg-emerald-700'}`
                }`}
              >
                <img src={h.photo} alt="" loading="lazy" className="aspect-square w-full rounded-xl bg-white object-contain p-1" />
                {saving === h.id && <Spinner className="absolute right-4 top-4 !h-8 !w-8 text-emerald-900" />}
                <span className="mt-2 block">
                  {h.id === vote && '✓ '}
                  {h.name}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <a href="/tour" className={`${secondary} block text-center`}>
          Back to the tour
        </a>
      </div>
    </main>
  )
}
