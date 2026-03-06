export type Street = 'preflop' | 'flop' | 'turn' | 'river' | 'showdown'

export type Player = {
  seat: number
  name: string
  stack?: string
}

export type ParsedAction = {
  street: Street
  raw: string
  actor?: string
  actionType:
    | 'post'
    | 'call'
    | 'bet'
    | 'raise'
    | 'check'
    | 'fold'
    | 'collect'
    | 'uncalled'
    | 'other'
  amount?: number
}

export type ParsedHand = {
  title: string
  table?: string
  buttonSeat?: number
  hero?: string
  players: Player[]
  holeCards?: string[]
  board: {
    flop: string[]
    turn?: string
    river?: string
  }
  actions: ParsedAction[]
}

export type ReplayStage = {
  street: Exclude<Street, 'showdown'>
  label: string
}

export const STREET_ORDER: Street[] = ['preflop', 'flop', 'turn', 'river', 'showdown']

export const STREET_RANK: Record<Street, number> = {
  preflop: 0,
  flop: 1,
  turn: 2,
  river: 3,
  showdown: 4,
}
