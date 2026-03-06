type PlayerChipsProps = {
  stack?: string
}

function PlayerChips({ stack }: PlayerChipsProps) {
  return (
    <span className="player-chips" aria-label="Fichas do jogador">
      <span className="chip-dot" aria-hidden="true" />
      {stack ?? '--'}
    </span>
  )
}

export default PlayerChips
