export type ApiCard = {
  rank:
    | 'ACE'
    | 'KING'
    | 'QUEEN'
    | 'JACK'
    | 'TEN'
    | 'NINE'
    | 'EIGHT'
    | 'SEVEN'
    | 'SIX'
    | 'FIVE'
    | 'FOUR'
    | 'THREE'
    | 'TWO'
  suit: 'SPADES' | 'HEARTS' | 'DIAMONDS' | 'CLUBS'
}

export type ApiPlayer = {
  name: string
  chipStack: number
  status: string
  cards: ApiCard[]
  position: string
  seatNumber: number
  holeCards: string | null
  action: Record<string, string>
}

export type ApiHandPlayer = {
  seat: number
  name: string
  stack: number
  position?: string
}

export type ApiTimelineActionType =
  | 'ante'
  | 'post_sb'
  | 'post_bb'
  | 'fold'
  | 'call'
  | 'check'
  | 'bet'
  | 'raise'
  | 'all_in'
  | string

export type ApiTimelineAction = {
  seat: number
  type: ApiTimelineActionType
  amount: number | null
}

export type ApiTimelinePlayerUpdate = {
  seat: number
  stack?: number
  holeCards?: string
  folded?: boolean
  inHand?: boolean
}

export type ApiTimelineFrame = {
  street: ReplayStreet
  step: number
  pot: number
  board: string[]
  actions: ApiTimelineAction[]
  playerUpdates: ApiTimelinePlayerUpdate[]
}

export type ApiStreetSnapshot = {
  communityCards: string
  potAtStreetStart: number
  streetContribution: number
  totalPot: number
  players: ApiPlayer[]
}

export type ApiReplayPlayerState = {
  seat: number
  name: string
  stack: number
  cards: string[]
  positionLabel?: string
  status?: string
  folded: boolean
  tableBet: number
  actionLabel?: string
}

export type ApiReplayFrame = {
  step: number
  potAmount: number
  boardCards: string[]
  players: ApiReplayPlayerState[]
}

export type StreetView = 'TABLE' | 'NONE' | 'PREFLOP' | 'FLOP' | 'TURN' | 'RIVER' | 'SHOWDOWN'
export type SnapshotStreetView = Exclude<StreetView, 'TABLE'>
export type ReplayStreet = Extract<SnapshotStreetView, 'PREFLOP' | 'FLOP' | 'TURN' | 'RIVER' | 'SHOWDOWN'>
export type ButtonStreetView = ReplayStreet

export type ApiReplayTimelineFrame = ApiReplayFrame & {
  street: ReplayStreet
}

export type ApiReplay = {
  streetBase?: Partial<Record<ReplayStreet, ApiReplayFrame>>
  streetFrames?: Partial<Record<ReplayStreet, ApiReplayFrame[]>>
  timeline?: ApiReplayTimelineFrame[]
  streetStartIndex?: Partial<Record<ReplayStreet, number>>
  streetEndIndex?: Partial<Record<ReplayStreet, number>>
  initialIndex?: number
}

export type ApiHandResult = {
  winners?: {
    seat: number
    amount: number
    hand?: string
    handDescription?: string
  }[]
  pots?: {
    amount: number
    winnerSeats: number[]
  }[]
}

export type ApiHandResponse = {
  handId: string
  tournamentId: string
  tableName: string
  maxPlayers: number
  buttonSeat: number
  blind: {
    smallBlindAmount: number
    bigBlindAmount: number
    ante: number
  }
  table?: ApiStreetSnapshot
  level: string
  ante?: string
  players?: ApiHandPlayer[]
  result?: ApiHandResult
  timeline?: ApiTimelineFrame[]
  snapshot?: Partial<Record<'NONE' | ReplayStreet, ApiStreetSnapshot>>
  replay?: ApiReplay
}

export type TablePlayer = {
  seat: number
  name: string
  stack: number
  cards: string[]
  positionLabel?: string
  status?: string
  isFolded: boolean
  tableBet: number
  actionLabel?: string
}

export const STREET_VIEW_ORDER: StreetView[] = ['TABLE', 'NONE', 'PREFLOP', 'FLOP', 'TURN', 'RIVER', 'SHOWDOWN']
export const STREET_BUTTON_ORDER: ButtonStreetView[] = ['PREFLOP', 'FLOP', 'TURN', 'RIVER', 'SHOWDOWN']

export const STREET_LABEL: Record<StreetView, string> = {
  TABLE: 'Mesa',
  NONE: 'Antes',
  PREFLOP: 'Pre-flop',
  FLOP: 'Flop',
  TURN: 'Turn',
  RIVER: 'River',
  SHOWDOWN: 'Showdown',
}
