import type { ParsedHand, ReplayStage } from '../hand-parser/types'
import { STREET_RANK } from '../hand-parser/types'

export function buildReplayStages(hand: ParsedHand): ReplayStage[] {
  const stages: ReplayStage[] = [{ street: 'preflop', label: 'Pré-flop' }]

  if (hand.board.flop.length > 0 || hand.actions.some((item) => item.street === 'flop')) {
    stages.push({ street: 'flop', label: `Flop: ${hand.board.flop.join(' ') || '-'}` })
  }

  if (hand.board.turn || hand.actions.some((item) => item.street === 'turn')) {
    stages.push({ street: 'turn', label: `Turn: ${hand.board.turn ?? '-'}` })
  }

  if (hand.board.river || hand.actions.some((item) => item.street === 'river')) {
    stages.push({ street: 'river', label: `River: ${hand.board.river ?? '-'}` })
  }

  return stages
}

export function getBoardCardsForStage(
  parsedHand: ParsedHand | null,
  stages: ReplayStage[],
  step: number,
): string[] {
  if (!parsedHand || stages.length === 0) return []

  const stage = stages[step]
  if (!stage) return []

  const cards: string[] = []
  if (stage.street === 'flop' || stage.street === 'turn' || stage.street === 'river') {
    cards.push(...parsedHand.board.flop)
  }
  if ((stage.street === 'turn' || stage.street === 'river') && parsedHand.board.turn) {
    cards.push(parsedHand.board.turn)
  }
  if (stage.street === 'river' && parsedHand.board.river) {
    cards.push(parsedHand.board.river)
  }

  return cards
}

export function getReplayLogForStage(
  parsedHand: ParsedHand | null,
  stages: ReplayStage[],
  step: number,
): string[] {
  if (!parsedHand || stages.length === 0) return []

  const stage = stages[step]
  if (!stage) return []

  return parsedHand.actions
    .filter((action) => STREET_RANK[action.street] <= STREET_RANK[stage.street])
    .map((action) => action.raw)
}

export function getPotForStage(
  parsedHand: ParsedHand | null,
  stages: ReplayStage[],
  step: number,
): number {
  if (!parsedHand || stages.length === 0) return 0

  const stage = stages[step]
  if (!stage) return 0

  const relevantActions = parsedHand.actions.filter(
    (action) => STREET_RANK[action.street] <= STREET_RANK[stage.street],
  )

  const total = relevantActions.reduce((acc, action) => {
    const amount = action.amount ?? 0

    if (action.actionType === 'post' || action.actionType === 'call' || action.actionType === 'bet' || action.actionType === 'raise') {
      return acc + amount
    }

    if (action.actionType === 'uncalled') {
      return acc - amount
    }

    return acc
  }, 0)

  return Math.max(0, total)
}

export function getCurrentActionForStage(
  parsedHand: ParsedHand | null,
  stages: ReplayStage[],
  step: number,
) {
  if (!parsedHand || stages.length === 0) return null

  const stage = stages[step]
  if (!stage) return null

  const relevantActions = parsedHand.actions.filter(
    (action) => STREET_RANK[action.street] <= STREET_RANK[stage.street],
  )

  return relevantActions.at(-1) ?? null
}

export function formatActionTag(actionType?: string, amount?: number): string {
  if (!actionType) return ''

  const labels: Record<string, string> = {
    post: 'POST',
    call: 'CALL',
    bet: 'BET',
    raise: 'RAISE',
    check: 'CHECK',
    fold: 'FOLD',
    collect: 'WIN',
    uncalled: 'RETURN',
    other: 'ACTION',
  }

  const label = labels[actionType] ?? 'ACTION'
  if (typeof amount !== 'number' || Number.isNaN(amount) || amount <= 0) {
    return label
  }

  const amountLabel = Number.isInteger(amount) ? `${amount}` : amount.toFixed(2)
  return `${label} ${amountLabel}`
}
