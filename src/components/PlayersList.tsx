import type { Player } from '../features/hand-parser/types'

type PlayersListProps = {
  players: Player[]
}

function PlayersList({ players }: PlayersListProps) {
  return (
    <article className="panel nested">
      <h3>Jogadores</h3>
      {players.length ? (
        <ul className="plain-list">
          {players.map((player) => (
            <li key={`${player.seat}-${player.name}`}>
              Seat {player.seat}: {player.name}
              {player.stack ? ` (${player.stack})` : ''}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">Sem jogadores identificados.</p>
      )}
    </article>
  )
}

export default PlayersList
