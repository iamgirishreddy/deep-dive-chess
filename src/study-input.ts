// Positive scores always favor White, including when Black is to move.
export function whiteShare(kind:string, score:number) {
  if (kind === 'mate') return score > 0 ? 100 : 0
  return 100 / (1 + Math.exp(-score / 250))
}

export function boardSwipe(dx:number, dy:number, elapsed:number) {
  if (elapsed > 700) return
  if (Math.abs(dx) >= 64 && Math.abs(dx) > 1.7 * Math.abs(dy))
    return dx < 0 ? 'next' : 'previous'
  if (dy >= 64 && dy > 1.7 * Math.abs(dx)) return 'flip'
}
