import PokerCard from './PokerCard'
import PlayerChips from './PlayerChips'
import PlayerPosition from './PlayerPosition'

type PokerPlayerProps = {
  seat: number
  name: string
  stack?: string
  left: number
  top: number
  isHero: boolean
  cards?: string[]
  positionLabel?: string
  isActive?: boolean
  actionTag?: string
}

function PokerPlayer({
  seat,
  name,
  stack,
  left,
  top,
  isHero,
  cards,
  positionLabel,
  isActive = false,
  actionTag,
}: PokerPlayerProps) {
  const displayedCards = isHero ? [cards?.[0] ?? '', cards?.[1] ?? ''] : ['', '']

  return (
    <div
      className={`seat ${isHero ? 'hero' : 'opponent'} ${isActive ? 'active-seat' : ''}`}
      style={{ left: `${left}%`, top: `${top}%` }}
    >
      <div className="player-cards" aria-label="Cartas do jogador">
        {displayedCards.map((card, index) => (
          <PokerCard key={`${seat}-card-${index}`} value={card} faceDown={!isHero || !card} />
        ))}
      </div>
      {isActive && actionTag && <span className="action-tag">{actionTag}</span>}
      <PlayerPosition label={positionLabel} />
      <strong>{name}</strong>
      <span>Seat {seat}</span>
      <PlayerChips stack={stack} />
    </div>
  )
}

export default PokerPlayer
