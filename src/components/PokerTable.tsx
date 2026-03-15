import PokerCard from './PokerCard'
import PokerPlayer from './PokerPlayer'
import type { CSSProperties } from 'react'
import { getBoardSlots, getDealerButtonStyle, getPositionedPlayers } from './pokerTableLayout'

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

type PokerTableProps = {
  players: TablePlayer[]
  boardCards: string[]
  buttonSeat?: number
  potAmount?: number
}

function PokerTable({
  players,
  boardCards,
  buttonSeat,
  potAmount = 0,
}: PokerTableProps) {
  const positionedPlayers = getPositionedPlayers(players, buttonSeat)

  const dealerSeat = positionedPlayers.find((player) => player.seat === buttonSeat)
  const isCrowdedTable = positionedPlayers.length >= 8
  const boardSlots = getBoardSlots(boardCards)
  const dealerButtonStyle = getDealerButtonStyle(dealerSeat, isCrowdedTable)

  return (
    <div className="poker-table" aria-label="Mesa de poker">
      <div className="table-shell">
        <div className={`felt ${isCrowdedTable ? 'crowded-table' : ''}`}>
          <div className="pot-badge">
            <span className="pot-chip-stack" aria-hidden="true">
              <span className="pot-chip-layer" />
              <span className="pot-chip-layer" />
              <span className="pot-chip-layer" />
            </span>
            Pot: {potAmount.toFixed(2)}
          </div>

          <div className="board-cards" aria-label="Board">
            {boardSlots.map((card, index) => {
              const animationStyle = { '--card-index': index } as CSSProperties

              return (
                <div key={`board-slot-${index}`} className={`board-slot ${card ? 'revealed' : ''}`} style={animationStyle}>
                  {card ? <PokerCard value={card} /> : null}
                </div>
              )
            })}
          </div>

          {positionedPlayers.map((player, index) => (
            <PokerPlayer
              key={`${player.seat}-${player.name}`}
              seat={player.seat}
              name={player.name}
              stack={player.stack}
              left={player.left}
              top={player.top}
              cards={player.cards}
              isHero={index === 0}
              isFolded={Boolean(player.isFolded)}
              tableBet={player.tableBet}
              actionLabel={player.actionLabel}
            />
          ))}

          {dealerSeat && (
            <div
              className="dealer-button"
              style={dealerButtonStyle}
              aria-label="Dealer button"
            >
              D
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default PokerTable