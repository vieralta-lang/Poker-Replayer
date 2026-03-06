import type { ParsedAction, ParsedHand, Street } from './types'

function parseAmount(value: string): number | undefined {
  const cleaned = value.replace(/[^\d,.-]/g, '').replace(',', '.')
  const amount = Number(cleaned)
  return Number.isFinite(amount) ? amount : undefined
}

function extractBracketGroups(line: string): string[] {
  return [...line.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1])
}

function parseCards(group: string): string[] {
  return group
    .split(/[\s,]+/)
    .map((part) => part.trim())
    .filter(Boolean)
}

function normalizeStack(rawStack: string): string {
  return rawStack.replace(/in chips/i, '').trim()
}

function normalizeHandText(text: string): string {
  return text
    .replace(/\r/g, '\n')
    .replace(/(\*{2,3}\s*(?:Dealing down cards|Dealing Flop|Dealing Turn|Dealing River|HOLE CARDS|FLOP|TURN|RIVER|SHOW DOWN|SUMMARY)\s*\*{2,3})/gi, '\n$1\n')
    .replace(/\s+(?=\*\*\s*Dealing\s+)/gi, '\n')
    .replace(/\s+(?=\*\*\*\s*(?:HOLE CARDS|FLOP|TURN|RIVER|SHOW DOWN|SUMMARY)\s*\*\*\*)/gi, '\n')
    .replace(/\s+(?=Seat\s+\d+:)/gi, '\n')
    .replace(/\s+(?=Table\s+)/gi, '\n')
    .replace(/\s+(?=Dealt to\s+)/gi, '\n')
    .replace(/\s+(?=[A-Za-z][\w ]+\s+(?:posts|folds|calls|raises|bets|checks|wins|collected)\b)/gi, '\n')
    .replace(/\.\s+(?=(?:[A-Za-z][\w ]+\s+(?:posts|folds|calls|raises|bets|checks|wins)|Uncalled bet|Seat\s+\d+:|\*\*|Table\s+))/gi, '.\n')
}

export function isSupportedTourneyFormat(text: string): boolean {
  const normalized = normalizeHandText(text)

  const hasHeader = /\*{5}\s*Hand History for Game\s+\d+\s*\*{5}\s*\(PokerStars\)/i.test(normalized)
  const hasButton = /Seat\s+\d+\s+is\s+the\s+button/i.test(normalized)
  const hasSeats = /Seat\s+\d+:\s+.+\(\s*\d+/i.test(normalized)
  const hasDealingDown = /\*\*\s*Dealing down cards\s*\*\*/i.test(normalized)
  const hasFlop = /\*\*\s*Dealing Flop\s*\*\*/i.test(normalized)

  return hasHeader && hasButton && hasSeats && hasDealingDown && hasFlop
}

function parseNamedActionLine(line: string, street: Street): ParsedAction | null {
  const normalized = line.trim().replace(/\s+/g, ' ')

  const actionMatch = normalized.match(/^(.+?)\s+(posts|folds|calls|bets|raises|checks|wins|collected)\b(.*)$/i)
  if (!actionMatch) return null

  const actor = actionMatch[1].trim()
  const verb = actionMatch[2].toLowerCase()
  const rest = actionMatch[3].trim()
  const bracketAmount = parseAmount(extractBracketGroups(normalized)[0] ?? '')
  const plainAmountMatch = rest.match(/(\d+[\d.,]*)/)
  const plainAmount = plainAmountMatch ? parseAmount(plainAmountMatch[1]) : undefined
  const amount = bracketAmount ?? plainAmount

  if (verb === 'posts') return { street, raw: normalized, actor, actionType: 'post', amount }
  if (verb === 'folds') return { street, raw: normalized, actor, actionType: 'fold' }
  if (verb === 'checks') return { street, raw: normalized, actor, actionType: 'check' }
  if (verb === 'calls') return { street, raw: normalized, actor, actionType: 'call', amount }
  if (verb === 'bets') return { street, raw: normalized, actor, actionType: 'bet', amount }
  if (verb === 'raises') return { street, raw: normalized, actor, actionType: 'raise', amount }
  if (verb === 'wins' || verb === 'collected') {
    return { street, raw: normalized, actor, actionType: 'collect', amount }
  }

  return { street, raw: normalized, actor, actionType: 'other' }
}

function parseActionLine(line: string, street: Street): ParsedAction {
  const normalized = line.trim()

  const uncalledMatch = normalized.match(/^Uncalled bet \(([^)]+)\) returned to (.+)$/i)
  if (uncalledMatch) {
    return {
      street,
      raw: normalized,
      actor: uncalledMatch[2],
      actionType: 'uncalled',
      amount: parseAmount(uncalledMatch[1]),
    }
  }

  const split = normalized.split(':')
  if (split.length < 2) {
    return parseNamedActionLine(normalized, street) ?? { street, raw: normalized, actionType: 'other' }
  }

  const actor = split[0].trim()
  const actionText = split.slice(1).join(':').trim()

  if (/^folds/i.test(actionText)) return { street, raw: normalized, actor, actionType: 'fold' }
  if (/^checks/i.test(actionText)) return { street, raw: normalized, actor, actionType: 'check' }

  const postMatch = actionText.match(/^posts (small blind|big blind|blind) (.+)$/i)
  if (postMatch) return { street, raw: normalized, actor, actionType: 'post', amount: parseAmount(postMatch[2]) }

  const callMatch = actionText.match(/^calls (.+)$/i)
  if (callMatch) return { street, raw: normalized, actor, actionType: 'call', amount: parseAmount(callMatch[1]) }

  const betMatch = actionText.match(/^bets (.+)$/i)
  if (betMatch) return { street, raw: normalized, actor, actionType: 'bet', amount: parseAmount(betMatch[1]) }

  const raiseMatch = actionText.match(/^raises .+ to (.+)$/i)
  if (raiseMatch) return { street, raw: normalized, actor, actionType: 'raise', amount: parseAmount(raiseMatch[1]) }

  const collectMatch = actionText.match(/^collected (.+) from pot$/i)
  if (collectMatch) {
    return { street, raw: normalized, actor, actionType: 'collect', amount: parseAmount(collectMatch[1]) }
  }

  return { street, raw: normalized, actor, actionType: 'other' }
}

export function parseHandText(text: string): ParsedHand {
  const lines = normalizeHandText(text)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

  const hand: ParsedHand = {
    title: lines[0] ?? 'Mão sem título',
    players: [],
    board: { flop: [] },
    actions: [],
  }

  let currentStreet: Street = 'preflop'

  for (const line of lines) {
    if (!hand.table && /^Table /i.test(line)) {
      hand.table = line
      const buttonMatch = line.match(/Seat\s+#?(\d+)\s+is\s+the\s+button/i)
      if (buttonMatch) hand.buttonSeat = Number(buttonMatch[1])
      continue
    }

    const seatMatch = line.match(/^Seat\s+(\d+):\s+(.+?)\s+\(\s*([^)]+?)\s*\)(?:\s*-\s*\(.+\))?$/i)
    if (seatMatch) {
      const seatName = seatMatch[2].trim()
      hand.players.push({ seat: Number(seatMatch[1]), name: seatName, stack: normalizeStack(seatMatch[3]) })
      if (!hand.hero && /\bhero\b/i.test(seatName)) hand.hero = seatName
      continue
    }

    const dealtMatch = line.match(/^Dealt to (.+?) \[([^\]]+)\]$/i)
    if (dealtMatch) {
      hand.hero = dealtMatch[1]
      hand.holeCards = parseCards(dealtMatch[2])
      continue
    }

    if (/\*{2,3}\s*HOLE CARDS\s*\*{2,3}/i.test(line) || /\*{2,3}\s*Dealing down cards\s*\*{2,3}/i.test(line)) {
      currentStreet = 'preflop'
      continue
    }

    if (/\*{2,3}\s*FLOP\s*\*{2,3}/i.test(line) || /\*{2,3}\s*Dealing Flop\s*\*{2,3}/i.test(line)) {
      currentStreet = 'flop'
      const groups = extractBracketGroups(line)
      if (groups.length > 0) hand.board.flop = parseCards(groups[0])
      continue
    }

    if (/\*{2,3}\s*TURN\s*\*{2,3}/i.test(line) || /\*{2,3}\s*Dealing Turn\s*\*{2,3}/i.test(line)) {
      currentStreet = 'turn'
      const groups = extractBracketGroups(line)
      if (groups.length > 0) hand.board.turn = parseCards(groups[groups.length - 1])[0]
      continue
    }

    if (/\*{2,3}\s*RIVER\s*\*{2,3}/i.test(line) || /\*{2,3}\s*Dealing River\s*\*{2,3}/i.test(line)) {
      currentStreet = 'river'
      const groups = extractBracketGroups(line)
      if (groups.length > 0) hand.board.river = parseCards(groups[groups.length - 1])[0]
      continue
    }

    if (/^\[[^\]]+\]$/.test(line)) {
      const groups = extractBracketGroups(line)
      if (groups.length > 0) {
        if (currentStreet === 'flop' && hand.board.flop.length === 0) {
          hand.board.flop = parseCards(groups[0])
          continue
        }

        if (currentStreet === 'turn' && !hand.board.turn) {
          hand.board.turn = parseCards(groups[groups.length - 1])[0]
          continue
        }

        if (currentStreet === 'river' && !hand.board.river) {
          hand.board.river = parseCards(groups[groups.length - 1])[0]
          continue
        }
      }
    }

    if (/\*{2,3}\s*SHOW DOWN\s*\*{2,3}/i.test(line) || /\*{2,3}\s*SUMMARY\s*\*{2,3}/i.test(line)) {
      currentStreet = 'showdown'
      continue
    }

    if (
      line.includes(':') ||
      /^Uncalled bet/i.test(line) ||
      /\b(posts|folds|calls|raises|bets|checks|wins|collected)\b/i.test(line)
    ) {
      hand.actions.push(parseActionLine(line, currentStreet))
    }
  }

  hand.players.sort((a, b) => a.seat - b.seat)
  return hand
}
