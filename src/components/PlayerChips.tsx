type PlayerChipsProps = {
  stack?: string | number
}

function PlayerChips({ stack }: PlayerChipsProps) {
  const numericStack = typeof stack === 'number' ? stack : Number(stack)

  const formattedStack = Number.isFinite(numericStack)
    ? `$ ${numericStack.toLocaleString('pt-BR')}`
    : String(stack ?? '--')

  return (
    <span className="player-chips" aria-label="Fichas do jogador">
      <span className="chip-value">{formattedStack}</span>
    </span>
  )
}

export default PlayerChips
