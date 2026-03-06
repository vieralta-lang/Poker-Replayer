type PlayerPositionProps = {
  label?: string
}

function PlayerPosition({ label }: PlayerPositionProps) {
  if (!label) return null

  return <span className="player-position">{label}</span>
}

export default PlayerPosition
