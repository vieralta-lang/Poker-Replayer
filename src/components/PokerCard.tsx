type PokerCardProps = {
  value?: string
  faceDown?: boolean
}

function PokerCard({ value, faceDown = false }: PokerCardProps) {
  const normalized = (value ?? '').trim()
  const rank = normalized.slice(0, -1).toUpperCase()
  const suit = normalized.slice(-1).toLowerCase()

  const suitByCode: Record<string, string> = {
    s: '♠',
    h: '♥',
    d: '♦',
    c: '♣',
  }

  const isRedSuit = suit === 'h' || suit === 'd'
  const suitSymbol = suitByCode[suit] ?? ''

  return (
    <span className={`card ${faceDown ? 'face-down' : ''} ${isRedSuit ? 'red-suit' : 'black-suit'}`}>
      {faceDown ? (
        <span className="card-back" aria-hidden="true" />
      ) : (
        <>
          <span className="card-rank">{rank || '?'}</span>
          <span className="card-suit">{suitSymbol || '?'}</span>
        </>
      )}
    </span>
  )
}

export default PokerCard
