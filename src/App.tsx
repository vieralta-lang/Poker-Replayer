import { useEffect, useMemo, useState } from 'react'
import './App.css'
import PokerTable from './components/PokerTable'
import PlayersList from './components/PlayersList'

const DEFAULT_API_URL = import.meta.env.VITE_REPLAY_API_URL ?? '/api/replay'

const SAMPLE_HAND_TEXT = `PokerStars Hand #260055683764: Tournament #3982603844, $4.40+$0.60 USD Hold'em No Limit - Level II (15/30) - 2026/03/11 22:11:13 ET
Table '3982603844 1' 9-max Seat #6 is the button
Seat 1: Fulano (1492 in chips)
Seat 2: Kashchei19 (1355 in chips)
Seat 3: hawaiisc (780 in chips)
Seat 4: BerserkGutts (3077 in chips)
Seat 5: Allnuzee (1375 in chips)
Seat 6: bruma1312 (307 in chips)
Seat 7: hossD59 (1582 in chips)
Seat 8: sploosh21 (1305 in chips)
Seat 9: kkcunha (2227 in chips)
Fulano: posts the ante 4
Kashchei19: posts the ante 4
hawaiisc: posts the ante 4
BerserkGutts: posts the ante 4
Allnuzee: posts the ante 4
bruma1312: posts the ante 4
hossD59: posts the ante 4
sploosh21: posts the ante 4
kkcunha: posts the ante 4
hossD59: posts small blind 15
sploosh21: posts big blind 30
*** HOLE CARDS ***
Dealt to BerserkGutts [7s Ks]
kkcunha: folds
Fulano: calls 30
Kashchei19: folds
hawaiisc: calls 30
BerserkGutts: calls 30
Allnuzee: calls 30
bruma1312: folds
hossD59: folds
sploosh21: checks
*** FLOP *** [5s 3s Th]
sploosh21: checks
Fulano: checks
hawaiisc: checks
BerserkGutts: checks
Allnuzee: checks
*** TURN *** [5s 3s Th] [5c]
sploosh21: checks
Fulano: checks
hawaiisc: checks
BerserkGutts: checks
Allnuzee: checks
*** RIVER *** [5s 3s Th 5c] [9c]
sploosh21: checks
Fulano: checks
hawaiisc: checks
BerserkGutts: checks
Allnuzee: checks
*** SHOW DOWN ***
sploosh21: shows [9h 4d] (two pair, Nines and Fives)
Fulano: mucks hand
hawaiisc: mucks hand
BerserkGutts: mucks hand
Allnuzee: mucks hand
sploosh21 collected 201 from pot`

type ApiCard = {
  rank:
    | 'ACE'
    | 'KING'
    | 'QUEEN'
    | 'JACK'
    | 'TEN'
    | 'NINE'
    | 'EIGHT'
    | 'SEVEN'
    | 'SIX'
    | 'FIVE'
    | 'FOUR'
    | 'THREE'
    | 'TWO'
  suit: 'SPADES' | 'HEARTS' | 'DIAMONDS' | 'CLUBS'
}

type ApiPlayer = {
  name: string
  chipStack: number
  status: string
  cards: ApiCard[]
  position: string
  seatNumber: number
  holeCards: string | null
  action: Record<string, string>
}

type ApiStreetSnapshot = {
  communityCards: string
  potAtStreetStart: number
  streetContribution: number
  totalPot: number
  players: ApiPlayer[]
}

type ApiHandResponse = {
  handId: string
  tournamentId: string
  tableName: string
  maxPlayers: number
  buttonSeat: number
  blind: {
    smallBlindAmount: number
    bigBlindAmount: number
    ante: number
  }
  table: ApiStreetSnapshot
  level: string
  ante: string
  snapshot?: Partial<Record<'NONE' | 'PREFLOP' | 'FLOP' | 'TURN' | 'RIVER' | 'SHOWDOWN', ApiStreetSnapshot>>
}

type StreetView = 'TABLE' | 'NONE' | 'PREFLOP' | 'FLOP' | 'TURN' | 'RIVER' | 'SHOWDOWN'
type SnapshotStreetView = Exclude<StreetView, 'TABLE'>

const STREET_VIEW_ORDER: StreetView[] = ['TABLE', 'NONE', 'PREFLOP', 'FLOP', 'TURN', 'RIVER', 'SHOWDOWN']
const STREET_BUTTON_ORDER: SnapshotStreetView[] = ['PREFLOP', 'FLOP', 'TURN', 'RIVER', 'SHOWDOWN']
const STREET_LABEL: Record<StreetView, string> = {
  TABLE: 'Mesa',
  NONE: 'Antes',
  PREFLOP: 'Pre-flop',
  FLOP: 'Flop',
  TURN: 'Turn',
  RIVER: 'River',
  SHOWDOWN: 'Showdown',
}

const RANK_TO_SHORT: Record<ApiCard['rank'], string> = {
  ACE: 'A',
  KING: 'K',
  QUEEN: 'Q',
  JACK: 'J',
  TEN: 'T',
  NINE: '9',
  EIGHT: '8',
  SEVEN: '7',
  SIX: '6',
  FIVE: '5',
  FOUR: '4',
  THREE: '3',
  TWO: '2',
}

const SUIT_TO_SHORT: Record<ApiCard['suit'], string> = {
  SPADES: 's',
  HEARTS: 'h',
  DIAMONDS: 'd',
  CLUBS: 'c',
}

function parseCardString(cardsText: string | null | undefined): string[] {
  if (!cardsText) return []
  return cardsText
    .trim()
    .split(/\s+/)
    .filter(Boolean)
}

function cardsFromApi(player: ApiPlayer): string[] {
  const fromHoleText = parseCardString(player.holeCards)
  if (fromHoleText.length > 0) return fromHoleText

  return player.cards.map((card) => `${RANK_TO_SHORT[card.rank]}${SUIT_TO_SHORT[card.suit]}`)
}

function App() {
  const [apiUrl, setApiUrl] = useState(DEFAULT_API_URL)
  const [handText, setHandText] = useState(SAMPLE_HAND_TEXT)
  const [response, setResponse] = useState<ApiHandResponse | null>(null)
  const [selectedView, setSelectedView] = useState<StreetView>('TABLE')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isAutoPlaying, setIsAutoPlaying] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const availableViews = useMemo(() => {
    if (!response) return ['TABLE'] as StreetView[]

    return STREET_VIEW_ORDER.filter((view) => {
      if (view === 'TABLE') return true
      return Boolean(response.snapshot?.[view])
    })
  }, [response])

  const availableStreetViews = useMemo(() => {
    if (!response) return [] as SnapshotStreetView[]
    return STREET_BUTTON_ORDER.filter((view) => Boolean(response.snapshot?.[view]))
  }, [response])

  const currentStreetIndex = useMemo(() => {
    return availableStreetViews.findIndex((street) => street === selectedView)
  }, [availableStreetViews, selectedView])

  const activeSnapshot = useMemo(() => {
    if (!response) return null
    if (selectedView === 'TABLE') return response.table
    return response.snapshot?.[selectedView] ?? response.table
  }, [response, selectedView])

  const boardCards = useMemo(() => parseCardString(activeSnapshot?.communityCards), [activeSnapshot?.communityCards])

  const tablePlayers = useMemo(() => {
    if (!activeSnapshot) return []

    return activeSnapshot.players.map((player) => ({
      seat: player.seatNumber,
      name: player.name,
      stack: player.chipStack,
      cards: cardsFromApi(player),
      positionLabel: player.position,
      status: player.status,
    }))
  }, [activeSnapshot])

  useEffect(() => {
    if (!isAutoPlaying) return
    if (availableStreetViews.length === 0) return
    if (currentStreetIndex < 0 || currentStreetIndex >= availableStreetViews.length - 1) {
      setIsAutoPlaying(false)
      return
    }

    const timer = setTimeout(() => {
      const nextStreet = availableStreetViews[currentStreetIndex + 1]
      if (nextStreet) setSelectedView(nextStreet)
    }, 1000)

    return () => clearTimeout(timer)
  }, [isAutoPlaying, availableStreetViews, currentStreetIndex])

  function goToPrevStreet() {
    if (currentStreetIndex <= 0) return
    setIsAutoPlaying(false)
    setSelectedView(availableStreetViews[currentStreetIndex - 1])
  }

  function goToNextStreet() {
    if (currentStreetIndex < 0 || currentStreetIndex >= availableStreetViews.length - 1) return
    setIsAutoPlaying(false)
    setSelectedView(availableStreetViews[currentStreetIndex + 1])
  }

  async function handleSubmitHand() {
    if (!apiUrl.trim()) {
      setErrorMessage('Informe a URL da API antes de enviar a mão.')
      return
    }

    if (!handText.trim()) {
      setErrorMessage('Cole o histórico da mão para enviar ao backend.')
      return
    }

    setIsSubmitting(true)
    try {
      let apiResponse = await fetch(apiUrl.trim(), {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          Accept: 'application/json',
        },
        body: handText,
      })

      if (apiResponse.status === 415) {
        apiResponse = await fetch(apiUrl.trim(), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ handText }),
        })
      }

      if (!apiResponse.ok) {
        const errorText = await apiResponse.text()
        throw new Error(errorText || `Falha na API (${apiResponse.status}).`)
      }

      const payload = (await apiResponse.json()) as ApiHandResponse
      setResponse(payload)
      const firstStreet = STREET_BUTTON_ORDER.find((view) => Boolean(payload.snapshot?.[view]))
      setSelectedView(firstStreet ?? 'TABLE')
      setIsAutoPlaying(false)
      setErrorMessage('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao enviar para o backend.'
      setErrorMessage(message)
      setResponse(null)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="page">
      <header className="header">
        <h1>Poker Hand Replayer</h1>
        <p>Envie o histórico da mão para o backend e visualize a mesa retornada.</p>
      </header>

      <section className="panel">
        <h2>Request para backend</h2>
        <label className="input-label" htmlFor="api-url">
          URL da API
        </label>
        <input
          id="api-url"
          className="api-url-input"
          type="text"
          value={apiUrl}
          onChange={(event) => setApiUrl(event.target.value)}
          placeholder="/api/replay"
        />
        <textarea
          className="hand-input"
          value={handText}
          onChange={(event) => setHandText(event.target.value)}
          placeholder="Cole aqui o histórico da mão do PokerStars..."
        />
        <div className="toolbar">
          <button type="button" onClick={handleSubmitHand} disabled={isSubmitting}>
            {isSubmitting ? 'Enviando...' : 'Enviar POST'}
          </button>
          <button type="button" className="secondary" onClick={() => setHandText(SAMPLE_HAND_TEXT)}>
            Carregar exemplo
          </button>
        </div>
        {errorMessage && (
          <div className="callout callout-error" role="alert">
            {errorMessage}
          </div>
        )}
      </section>

      <section className="panel">
        <div className="summary">
          <h2>Visualizacao da mesa</h2>
          <p>
            {response
              ? `Hand #${response.handId} • Torneio #${response.tournamentId} • Mesa ${response.tableName}`
              : 'Nenhuma resposta carregada ainda.'}
          </p>
          {response && (
            <p>
              Blind: {response.blind.smallBlindAmount}/{response.blind.bigBlindAmount} • Ante: {response.blind.ante}
            </p>
          )}
        </div>

        <PokerTable
          players={tablePlayers}
          boardCards={boardCards}
          buttonSeat={response?.buttonSeat}
          potAmount={activeSnapshot?.totalPot ?? 0}
        />

        <div className="street-replay-bar" aria-label="Ruas da mão">
          <div className="street-bar-list" aria-label="Ruas da mão">
            {availableStreetViews.length > 0 ? (
              availableStreetViews.map((street) => (
                <button
                  key={street}
                  type="button"
                  className={`street-pill ${selectedView === street ? 'active' : ''}`}
                  onClick={() => {
                    setIsAutoPlaying(false)
                    setSelectedView(street)
                  }}
                >
                  {STREET_LABEL[street]}
                </button>
              ))
            ) : (
              availableViews.map((street) => (
                <button
                  key={street}
                  type="button"
                  className={`street-pill ${selectedView === street ? 'active' : ''}`}
                  onClick={() => {
                    setIsAutoPlaying(false)
                    setSelectedView(street)
                  }}
                  disabled={!response}
                >
                  {STREET_LABEL[street]}
                </button>
              ))
            )}
          </div>

          <div className="street-nav-controls" aria-label="Controles de replay">
            <button
              type="button"
              className="nav-pill"
              onClick={goToPrevStreet}
              disabled={availableStreetViews.length === 0 || currentStreetIndex <= 0}
            >
              {'<'}
            </button>
            <button
              type="button"
              className="nav-pill play"
              onClick={() => setIsAutoPlaying((prev) => !prev)}
              disabled={availableStreetViews.length <= 1 || currentStreetIndex >= availableStreetViews.length - 1}
            >
              {isAutoPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              className="nav-pill"
              onClick={goToNextStreet}
              disabled={availableStreetViews.length === 0 || currentStreetIndex >= availableStreetViews.length - 1}
            >
              {'>'}
            </button>
          </div>
        </div>

        <PlayersList players={tablePlayers} />
      </section>
    </main>
  )
}

export default App
