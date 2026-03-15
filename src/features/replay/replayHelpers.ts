import type {
  ApiHandPlayer,
  ApiHandResponse,
  ApiPlayer,
  ApiReplayFrame,
  ApiReplayPlayerState,
  ApiReplayTimelineFrame,
  ApiTimelineAction,
  ApiTimelineFrame,
  ReplayStreet,
  StreetView,
  TablePlayer,
} from './replayTypes'

const RANK_TO_SHORT: Record<ApiPlayer['cards'][number]['rank'], string> = {
  ACE: 'A',
  KING: 'K',
  QUEEN: 'Q',
  JACK: 'J',
  TEN: 'T',
  NINE: '9',
  EIGHT: '8',
  SEVEN: '7',
  SIX: '6',
  FIVE: '5',
  FOUR: '4',
  THREE: '3',
  TWO: '2',
}

const SUIT_TO_SHORT: Record<ApiPlayer['cards'][number]['suit'], string> = {
  SPADES: 's',
  HEARTS: 'h',
  DIAMONDS: 'd',
  CLUBS: 'c',
}

const ACTION_LABEL_BY_TYPE: Record<string, string> = {
  ante: 'Ante',
  post_sb: 'SB',
  post_bb: 'BB',
  fold: 'Fold',
  call: 'Call',
  check: 'Check',
  bet: 'Bet',
  raise: 'Raise',
  all_in: 'All-in',
}

export function parseCardString(cardsText: string | null | undefined): string[] {
  if (!cardsText) return []
  return cardsText
    .trim()
    .split(/\s+/)
    .filter(Boolean)
}

export function cardsFromApi(player: ApiPlayer): string[] {
  const fromHoleText = parseCardString(player.holeCards)
  if (fromHoleText.length > 0) return fromHoleText

  return player.cards.map((card) => `${RANK_TO_SHORT[card.rank]}${SUIT_TO_SHORT[card.suit]}`)
}

export function isReplayStreet(view: StreetView): view is ReplayStreet {
  return view === 'PREFLOP' || view === 'FLOP' || view === 'TURN' || view === 'RIVER' || view === 'SHOWDOWN'
}

export function isTimelineFrame(
  frame: ApiReplayFrame | ApiReplayTimelineFrame | null,
): frame is ApiReplayTimelineFrame {
  return frame !== null && typeof frame === 'object' && 'street' in frame
}

function formatActionLabel(action: ApiTimelineAction): string {
  const base = ACTION_LABEL_BY_TYPE[action.type] ?? action.type
  if (typeof action.amount === 'number') return `${base} ${action.amount}`
  return base
}

function shouldCountAsBet(action: ApiTimelineAction): boolean {
  return (
    action.type === 'ante' ||
    action.type === 'post_sb' ||
    action.type === 'post_bb' ||
    action.type === 'call' ||
    action.type === 'bet' ||
    action.type === 'raise' ||
    action.type === 'all_in'
  )
}

function sortBySeat<T extends { seat: number }>(items: T[]): T[] {
  return items.slice().sort((a, b) => a.seat - b.seat)
}

function mapRootPlayers(players: ApiHandPlayer[]): TablePlayer[] {
  return players.map((player) => ({
    seat: player.seat,
    name: player.name,
    stack: player.stack,
    cards: [],
    positionLabel: player.position,
    status: undefined,
    isFolded: false,
    tableBet: 0,
    actionLabel: undefined,
  }))
}

function toReplayPlayerState(player: TablePlayer): ApiReplayPlayerState {
  return {
    seat: player.seat,
    name: player.name,
    stack: player.stack,
    cards: player.cards,
    positionLabel: player.positionLabel,
    status: player.status,
    folded: player.isFolded,
    tableBet: player.tableBet,
    actionLabel: player.actionLabel,
  }
}

function normalizeRootTimelineFrames(response: ApiHandResponse): ApiReplayTimelineFrame[] {
  const basePlayers = response.players ? mapRootPlayers(sortBySeat(response.players)) : []
  const timeline = response.timeline ?? []
  if (basePlayers.length === 0 || timeline.length === 0) return []

  const stateBySeat = new Map<number, TablePlayer>()
  for (const player of basePlayers) {
    stateBySeat.set(player.seat, { ...player })
  }

  return timeline.map((frame: ApiTimelineFrame) => {
    for (const update of frame.playerUpdates ?? []) {
      const existing = stateBySeat.get(update.seat)
      if (!existing) continue

      if (typeof update.stack === 'number') {
        existing.stack = update.stack
      }

      if (typeof update.holeCards === 'string') {
        existing.cards = parseCardString(update.holeCards)
      }

      if (typeof update.folded === 'boolean') {
        existing.isFolded = update.folded
      }

      if (typeof update.inHand === 'boolean') {
        existing.isFolded = !update.inHand
      }
    }

    const frameBetBySeat = new Map<number, number>()
    const frameActionBySeat = new Map<number, string>()

    for (const action of frame.actions ?? []) {
      const existing = stateBySeat.get(action.seat)
      if (!existing) continue

      frameActionBySeat.set(action.seat, formatActionLabel(action))

      if (action.type === 'fold') {
        existing.isFolded = true
      }

      if (typeof action.amount === 'number' && shouldCountAsBet(action)) {
        frameBetBySeat.set(action.seat, (frameBetBySeat.get(action.seat) ?? 0) + action.amount)
      }
    }

    const framePlayers = Array.from(stateBySeat.values())
      .sort((a, b) => a.seat - b.seat)
      .map((player) =>
        toReplayPlayerState({
          ...player,
          tableBet: frameBetBySeat.get(player.seat) ?? 0,
          actionLabel: frameActionBySeat.get(player.seat),
        }),
      )

    return {
      street: frame.street,
      step: frame.step,
      potAmount: frame.pot,
      boardCards: frame.board ?? [],
      players: framePlayers,
    }
  })
}

export function getReplayTimeline(response: ApiHandResponse | null): ApiReplayTimelineFrame[] {
  if (!response) return []
  if ((response.replay?.timeline?.length ?? 0) > 0) return response.replay?.timeline ?? []
  return normalizeRootTimelineFrames(response)
}

export function getStreetStartIndexMap(
  timeline: ApiReplayTimelineFrame[],
): Partial<Record<ReplayStreet, number>> {
  const start: Partial<Record<ReplayStreet, number>> = {}

  timeline.forEach((frame, index) => {
    if (start[frame.street] === undefined) {
      start[frame.street] = index
    }
  })

  return start
}

export function getStreetViewsFromTimeline(timeline: ApiReplayTimelineFrame[]): ReplayStreet[] {
  const streetSeen = new Set<ReplayStreet>()
  const streetViews: ReplayStreet[] = []

  for (const frame of timeline) {
    if (streetSeen.has(frame.street)) continue
    streetSeen.add(frame.street)
    streetViews.push(frame.street)
  }

  return streetViews
}

export function mapFallbackPlayers(players: ApiPlayer[]): TablePlayer[] {
  return players.map((player) => ({
    seat: player.seatNumber,
    name: player.name,
    stack: player.chipStack,
    cards: cardsFromApi(player),
    positionLabel: player.position,
    status: player.status,
    isFolded: false,
    tableBet: 0,
    actionLabel: undefined,
  }))
}

export function mapFallbackRootPlayers(players: ApiHandPlayer[]): TablePlayer[] {
  return mapRootPlayers(players)
}

export function mapFramePlayers(framePlayers: ApiReplayFrame['players']): TablePlayer[] {
  return framePlayers.map((player) => ({
    seat: player.seat,
    name: player.name,
    stack: player.stack,
    cards: player.cards,
    positionLabel: player.positionLabel,
    status: player.status,
    isFolded: player.folded,
    tableBet: player.tableBet,
    actionLabel: player.actionLabel,
  }))
}
