export type Mode = 'tour' | 'kids' | 'expert'
export type Progress = { mode: Mode; queue: string[]; done: string[]; goal: number }

type Piece = { id: string; tour: boolean }

export function start(mode: Mode, pieces: Piece[]): Progress {
  if (mode === 'tour') {
    const queue = pieces.filter((p) => p.tour).map((p) => p.id)
    return { mode, queue, done: [], goal: queue.length }
  }
  const queue = pieces.map((p) => p.id)
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[queue[i], queue[j]] = [queue[j], queue[i]]
  }
  return { mode, queue, done: [], goal: 3 }
}

export function found(p: Progress): Progress {
  return { ...p, queue: p.queue.slice(1), done: [...p.done, p.queue[0]] }
}

/** Not every cataloged piece is on display. A hunt moves on to another clue; the tour drops the stop. */
export function skip(p: Progress): Progress {
  const [current, ...rest] = p.queue
  return { ...p, queue: p.mode === 'tour' ? rest : [...rest, current] }
}

export function finished(p: Progress): boolean {
  return p.done.length >= p.goal || p.queue.length === 0
}
