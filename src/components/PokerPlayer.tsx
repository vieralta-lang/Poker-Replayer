import PokerCard from './PokerCard'
import PlayerChips from './PlayerChips'
import type { CSSProperties } from 'react'

type PokerPlayerProps = {
  seat: number
  name: string
  stack?: string | number
  left: number
  top: number
  cards?: string[]
  isHero?: boolean
  isFolded?: boolean
  tableBet?: number
  actionLabel?: string
}

function PokerPlayer({
  seat,
  name,
  stack,
  left,
  top,
  cards,
  isHero = false,
  isFolded = false,
  tableBet = 0,
  actionLabel,
}: PokerPlayerProps) {
  const displayedCards = [cards?.[0] ?? '', cards?.[1] ?? '']
  const hasKnownCards = displayedCards.some(Boolean)
  const betChipCount = Math.max(1, Math.min(6, Math.ceil(tableBet / 25)))
  const avatarInitials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')

  return (
    <div
      className={`seat ${isHero ? 'seat-hero' : 'seat-opponent'} ${hasKnownCards ? 'hero' : 'opponent'}`}
      style={{ left: `${left}%`, top: `${top}%` }}
      title={!isHero ? name : undefined}
    >
      {!isFolded && (
        <div className="seat-cards-top" aria-label="Cartas do jogador">
          {displayedCards.map((card, index) =>
            card ? (
              <PokerCard key={`${seat}-card-${index}`} value={card} />
            ) : (
              <span key={`${seat}-skeleton-${index}`} className="card-skeleton" aria-hidden="true" />
            ),
          )}
        </div>
      )}

      <span className="player-avatar" aria-hidden="true">
        {avatarInitials || 'P'}
      </span>

      {isHero ? (
        <>
          <strong>{name}</strong>
          <PlayerChips stack={stack} />
        </>
      ) : (
        <div className="seat-meta">
          <span className="seat-caption">Seat {seat}</span>
          <span className="seat-name">{name}</span>
          <PlayerChips stack={stack} />
        </div>
      )}

      {tableBet > 0 && (
        <span className="seat-bet">
          <span className="seat-bet-stack" aria-hidden="true">
            {Array.from({ length: betChipCount }).map((_, index) => (
              <span key={index} className="seat-bet-chip" style={{ '--chip-index': index } as CSSProperties} />
            ))}
          </span>
          <span>{tableBet.toFixed(0)}</span>
        </span>
      )}
      {actionLabel && <span className="seat-action">{actionLabel}</span>}
    </div>
  )
}

export default PokerPlayer
