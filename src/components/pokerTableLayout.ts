import type { CSSProperties } from 'react'

type TablePlayer = {
  seat: number
  name: string
  stack?: string | number
  cards?: string[]
  positionLabel?: string
  isFolded?: boolean
  tableBet?: number
  actionLabel?: string
}

type SeatAnchor = {
  left: number
  top: number
  cardsPlacement?: 'above' | 'below' | 'left' | 'right'
}

export type PositionedPlayer = TablePlayer & {
  left: number
  top: number
}

const SEAT_LAYOUTS: Record<number, SeatAnchor[]> = {
  2: [
    { left: 50, top: 87, cardsPlacement: 'above' },
    { left: 50, top: 14, cardsPlacement: 'below' },
  ],
  3: [
    { left: 50, top: 87, cardsPlacement: 'above' },
    { left: 20, top: 24, cardsPlacement: 'below' },
    { left: 80, top: 24, cardsPlacement: 'below' },
  ],
  4: [
    { left: 50, top: 87, cardsPlacement: 'above' },
    { left: 17, top: 33, cardsPlacement: 'right' },
    { left: 50, top: 14, cardsPlacement: 'below' },
    { left: 83, top: 33, cardsPlacement: 'left' },
  ],
  5: [
    { left: 50, top: 87, cardsPlacement: 'above' },
    { left: 17, top: 47, cardsPlacement: 'right' },
    { left: 30, top: 19, cardsPlacement: 'below' },
    { left: 70, top: 19, cardsPlacement: 'below' },
    { left: 83, top: 47, cardsPlacement: 'left' },
  ],
  6: [
    { left: 50, top: 87, cardsPlacement: 'above' },
    { left: 22, top: 72, cardsPlacement: 'above' },
    { left: 12, top: 47, cardsPlacement: 'right' },
    { left: 31, top: 19, cardsPlacement: 'below' },
    { left: 69, top: 19, cardsPlacement: 'below' },
    { left: 88, top: 47, cardsPlacement: 'left' },
  ],
  7: [
    { left: 50, top: 87, cardsPlacement: 'above' },
    { left: 24, top: 74, cardsPlacement: 'above' },
    { left: 11, top: 50, cardsPlacement: 'right' },
    { left: 28, top: 20, cardsPlacement: 'below' },
    { left: 50, top: 13, cardsPlacement: 'below' },
    { left: 72, top: 20, cardsPlacement: 'below' },
    { left: 89, top: 50, cardsPlacement: 'left' },
  ],
  8: [
    { left: 50, top: 87, cardsPlacement: 'above' },
    { left: 26, top: 76, cardsPlacement: 'above' },
    { left: 10, top: 53, cardsPlacement: 'right' },
    { left: 17, top: 29, cardsPlacement: 'right' },
    { left: 50, top: 13, cardsPlacement: 'below' },
    { left: 83, top: 29, cardsPlacement: 'left' },
    { left: 90, top: 53, cardsPlacement: 'left' },
    { left: 74, top: 76, cardsPlacement: 'above' },
  ],
  9: [
    { left: 50, top: 87, cardsPlacement: 'above' },
    { left: 28, top: 76, cardsPlacement: 'above' },
    { left: 11, top: 59, cardsPlacement: 'right' },
    { left: 13, top: 34, cardsPlacement: 'right' },
    { left: 31, top: 16, cardsPlacement: 'below' },
    { left: 50, top: 12, cardsPlacement: 'below' },
    { left: 69, top: 16, cardsPlacement: 'below' },
    { left: 87, top: 34, cardsPlacement: 'left' },
    { left: 89, top: 59, cardsPlacement: 'left' },
  ],
}

function rotateFromIndex<T>(list: T[], startIndex: number): T[] {
  if (startIndex <= 0) return list
  return [...list.slice(startIndex), ...list.slice(0, startIndex)]
}

function getSeatAnchors(playerCount: number): SeatAnchor[] {
  if (playerCount <= 1) return [{ left: 50, top: 87, cardsPlacement: 'above' }]
  if (playerCount >= 9) return SEAT_LAYOUTS[9]
  return SEAT_LAYOUTS[playerCount]
}

function getPositionLabels(playerCount: number): string[] {
  const labelsByCount: Record<number, string[]> = {
    2: ['BTN/SB', 'BB'],
    3: ['BTN', 'SB', 'BB'],
    4: ['BTN', 'SB', 'BB', 'CO'],
    5: ['BTN', 'SB', 'BB', 'UTG', 'CO'],
    6: ['BTN', 'SB', 'BB', 'UTG', 'HJ', 'CO'],
    7: ['BTN', 'SB', 'BB', 'UTG', 'MP', 'HJ', 'CO'],
    8: ['BTN', 'SB', 'BB', 'UTG', 'UTG+1', 'MP', 'HJ', 'CO'],
    9: ['BTN', 'SB', 'BB', 'UTG', 'UTG+1', 'MP', 'LJ', 'HJ', 'CO'],
  }

  if (playerCount <= 1) return ['BTN']
  if (playerCount >= 9) return labelsByCount[9]
  return labelsByCount[playerCount]
}

export function getPositionedPlayers(players: TablePlayer[], buttonSeat?: number): PositionedPlayer[] {
  const sortedPlayers = players.slice().sort((a, b) => a.seat - b.seat)
  const buttonIndex = sortedPlayers.findIndex((player) => player.seat === buttonSeat)
  const positionLabels = getPositionLabels(sortedPlayers.length)
  const labelBySeat = new Map<number, string>()

  sortedPlayers.forEach((player, index, list) => {
    const relativeIndex = buttonIndex >= 0 ? (index - buttonIndex + list.length) % list.length : index
    labelBySeat.set(player.seat, positionLabels[relativeIndex] ?? `P${relativeIndex + 1}`)
  })

  const visualPlayers = rotateFromIndex(sortedPlayers, 0)
  const seatAnchors = getSeatAnchors(visualPlayers.length)

  return visualPlayers.map((player, index) => {
    const anchor = seatAnchors[index] ?? { left: 50, top: 50 }

    return {
      ...player,
      left: anchor.left,
      top: anchor.top,
      positionLabel: player.positionLabel ?? labelBySeat.get(player.seat),
    }
  })
}

export function getBoardSlots(boardCards: string[]): Array<string | null> {
  return Array.from({ length: 5 }, (_, index) => boardCards[index] ?? null)
}

export function getDealerButtonStyle(
  dealerSeat: Pick<PositionedPlayer, 'left' | 'top'> | undefined,
  isCrowdedTable: boolean,
): CSSProperties | undefined {
  if (!dealerSeat) return undefined

  const dealerOffset = isCrowdedTable ? 9 : 10
  const dealerSideOffset = isCrowdedTable ? 3.2 : 4.2
  const dealerScreenRightOffset = isCrowdedTable ? 8.9 : 4.8

  const dx = 50 - dealerSeat.left
  const dy = 50 - dealerSeat.top
  const distance = Math.hypot(dx, dy) || 1

  const nx = dx / distance
  const ny = dy / distance
  const tx = -ny
  const ty = nx

  return {
    left: `${dealerSeat.left + nx * dealerOffset + tx * dealerSideOffset + dealerScreenRightOffset}%`,
    top: `${dealerSeat.top + ny * dealerOffset + ty * dealerSideOffset}%`,
  }
}
