import { signInAnonymously } from 'firebase/auth'
import { collection, doc, getDoc, getDocs, onSnapshot, setDoc } from 'firebase/firestore'
import { auth, db } from '../lib/firebase'

export type VoteHouse = { id: string; name: string; photo: string }

// Catalog houses that were not in the display on December 31, 2026, so they stay off the ballot.
// Delete a line when its house goes on display.
export const notOnDisplay = new Set([
  '185886af-4a4d-4799-a27e-f4a6d2d4248d', // Christmas Sweet Shop
  'd1b1ed26-d432-497e-9b4d-c92c8d09add1', // Ginger's Cottage
  '79f72aba-c3e6-4beb-8626-19030f805604', // Gingerbread Bakery
  '40516f90-c6ef-42bb-9321-7ebe4e583ba4', // Gingerbread Cookie Mill
  'bb2227ef-5e9c-4591-a4f6-fd93cfc98c5a', // Gingerbread Supply Company
  'b4f731ca-6d47-440b-a28e-7f591892a690', // Nanook's Home
  'e9103464-720e-48d0-bc14-9d95693b255c', // North Pole Grandma’s Bakery
  '9dc7313e-93ef-47ce-8a06-ca9e155f0c2f', // North Pole Ribbon Candy
  'b16f2919-0f10-4a23-866f-60c7d8751846', // Real Plastic Snow Factory
  'a5b9379b-1b3e-493e-b995-756d4135c2fb', // S'mores & Hot Chocolate Stand
  '54ad199d-b095-43f5-8a15-0856c212566b', // Santa By the Light Of The Moon
  '6998d144-8183-40d3-814a-7b483077d8d4', // Santa's Hot Cocoa Café
])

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
