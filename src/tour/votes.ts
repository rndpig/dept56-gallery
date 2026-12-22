import { signInAnonymously } from 'firebase/auth'
import { collection, doc, getDoc, getDocs, onSnapshot, setDoc } from 'firebase/firestore'
import { auth, db } from '../lib/firebase'

export type VoteHouse = { id: string; name: string; photo: string }

export async function loadHouses(): Promise<VoteHouse[]> {
  const snap = await getDocs(collection(db, 'houses'))
  return snap.docs
    .map((d) => ({ id: d.id, name: d.data().name as string, photo: d.data().photoUrl as string }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

// One vote per phone: the vote is stored under this browser's anonymous ID, and firestore.rules enforces it.
// shortcut: a guest can vote again from a private window, fine for a party; require sign-in if there is ever a prize.
async function myVoteRef() {
  await auth.authStateReady()
  const user = auth.currentUser ?? (await signInAnonymously(auth)).user
  return doc(db, 'votes', user.uid)
}

export async function loadMyVote(): Promise<string | null> {
  await auth.authStateReady()
  if (!auth.currentUser) return null
  return (await getDoc(doc(db, 'votes', auth.currentUser.uid))).data()?.houseId ?? null
}

export async function castVote(houseId: string): Promise<void> {
  await setDoc(await myVoteRef(), { houseId })
}

export function watchVotes(onVotes: (houseIds: string[]) => void, onError: () => void): () => void {
  return onSnapshot(collection(db, 'votes'), (snap) => onVotes(snap.docs.map((d) => d.data().houseId)), onError)
}
