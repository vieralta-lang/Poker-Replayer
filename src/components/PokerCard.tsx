type PokerCardProps = {
  value?: string
  faceDown?: boolean
}

function PokerCard({ value, faceDown = false }: PokerCardProps) {
  return <span className={`card ${faceDown ? 'face-down' : ''}`}>{faceDown ? '🂠' : value}</span>
}

export default PokerCard
