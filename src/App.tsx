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
type ReplayStreet = Extract<SnapshotStreetView, 'PREFLOP' | 'FLOP' | 'TURN' | 'RIVER' | 'SHOWDOWN'>

type ReplayAction = {
  street: ReplayStreet
  actor: string
  actionType: 'ante' | 'small-blind' | 'big-blind' | 'fold' | 'call' | 'raise' | 'bet' | 'check'
  amount?: number
  raiseIncrement?: number
}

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

function parseAmount(raw: string): number {
  const cleaned = raw.replace(/[^\d.,-]/g, '').replace(',', '.')
  const parsed = Number(cleaned)
  return Number.isFinite(parsed) ? parsed : 0
}

function parseReplayActionsFromHandText(rawHandText: string): ReplayAction[] {
  const lines = rawHandText
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

  const actions: ReplayAction[] = []
  let currentStreet: ReplayStreet = 'PREFLOP'

  for (const line of lines) {
    if (/^\*\*\*\s*FLOP/i.test(line)) {
      currentStreet = 'FLOP'
      continue
    }
    if (/^\*\*\*\s*TURN/i.test(line)) {
      currentStreet = 'TURN'
      continue
    }
    if (/^\*\*\*\s*RIVER/i.test(line)) {
      currentStreet = 'RIVER'
      continue
    }
    if (/^\*\*\*\s*SHOW\s*DOWN/i.test(line)) {
      currentStreet = 'SHOWDOWN'
      continue
    }

    const match = line.match(/^([^:]+):\s+(.+)$/)
    if (!match) continue

    const actor = match[1].trim()
    const actionText = match[2].trim()

    if (/^posts\s+the\s+ante\s+/i.test(actionText)) {
      const amount = parseAmount(actionText.replace(/^posts\s+the\s+ante\s+/i, ''))
      actions.push({ street: currentStreet, actor, actionType: 'ante', amount })
      continue
    }

    if (/^posts\s+small\s+blind\s+/i.test(actionText)) {
      const amount = parseAmount(actionText.replace(/^posts\s+small\s+blind\s+/i, ''))
      actions.push({ street: currentStreet, actor, actionType: 'small-blind', amount })
      continue
    }

    if (/^posts\s+big\s+blind\s+/i.test(actionText)) {
      const amount = parseAmount(actionText.replace(/^posts\s+big\s+blind\s+/i, ''))
      actions.push({ street: currentStreet, actor, actionType: 'big-blind', amount })
      continue
    }

    if (/^folds/i.test(actionText)) {
      actions.push({ street: currentStreet, actor, actionType: 'fold' })
      continue
    }

    if (/^checks/i.test(actionText)) {
      actions.push({ street: currentStreet, actor, actionType: 'check' })
      continue
    }

    if (/^calls\s+/i.test(actionText)) {
      const amount = parseAmount(actionText.replace(/^calls\s+/i, ''))
      actions.push({ street: currentStreet, actor, actionType: 'call', amount })
      continue
    }

    const raiseMatch = actionText.match(/^raises\s+(.+?)\s+to\s+(.+)$/i)
    if (raiseMatch) {
      const raiseIncrement = parseAmount(raiseMatch[1])
      const amount = parseAmount(raiseMatch[2])
      actions.push({ street: currentStreet, actor, actionType: 'raise', amount, raiseIncrement })
      continue
    }

    if (/^bets\s+/i.test(actionText)) {
      const amount = parseAmount(actionText.replace(/^bets\s+/i, ''))
      actions.push({ street: currentStreet, actor, actionType: 'bet', amount })
    }
  }

  return actions
}

function App() {
  const [apiUrl, setApiUrl] = useState(DEFAULT_API_URL)
  const [handText, setHandText] = useState(SAMPLE_HAND_TEXT)
  const [response, setResponse] = useState<ApiHandResponse | null>(null)
  const [selectedView, setSelectedView] = useState<StreetView>('TABLE')
  const [actionStep, setActionStep] = useState(0)
  const [replayActions, setReplayActions] = useState<ReplayAction[]>([])
  const [animatedPot, setAnimatedPot] = useState(0)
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

  const currentStreetIndex = useMemo(
    () => availableStreetViews.findIndex((street) => street === selectedView),
    [availableStreetViews, selectedView],
  )

  const currentStreetActions = useMemo(() => {
    if (!['PREFLOP', 'FLOP', 'TURN', 'RIVER', 'SHOWDOWN'].includes(selectedView)) return []
    return replayActions.filter((action) => action.street === selectedView)
  }, [replayActions, selectedView])

  const currentStreetActionFrames = useMemo(() => {
    if (currentStreetActions.length === 0) return [] as ReplayAction[][]

    // In preflop, all antes are treated as a single replay step.
    if (selectedView === 'PREFLOP') {
      const antes = currentStreetActions.filter((action) => action.actionType === 'ante')
      const nonAntes = currentStreetActions.filter((action) => action.actionType !== 'ante')
      const frames: ReplayAction[][] = []
      if (antes.length > 0) frames.push(antes)
      nonAntes.forEach((action) => frames.push([action]))
      return frames
    }

    return currentStreetActions.map((action) => [action])
  }, [currentStreetActions, selectedView])

  const visibleStreetActions = useMemo(() => {
    const visibleFrames = currentStreetActionFrames.slice(0, Math.min(actionStep, currentStreetActionFrames.length))
    return visibleFrames.flat()
  }, [currentStreetActionFrames, actionStep])

  const cumulativeVisibleActions = useMemo(() => {
    if (!['PREFLOP', 'FLOP', 'TURN', 'RIVER', 'SHOWDOWN'].includes(selectedView)) return []

    const currentStreet = selectedView as ReplayStreet
    const currentStreetOrder = STREET_BUTTON_ORDER.indexOf(currentStreet)

    return replayActions.filter((action) => {
      const order = STREET_BUTTON_ORDER.indexOf(action.street)
      if (order < currentStreetOrder) return true
      if (order > currentStreetOrder) return false
      return visibleStreetActions.includes(action)
    })
  }, [replayActions, selectedView, visibleStreetActions])

  const activeSnapshot = useMemo(() => {
    if (!response) return null
    if (selectedView === 'TABLE') return response.table
    return response.snapshot?.[selectedView] ?? response.table
  }, [response, selectedView])

  const currentStreetPot = useMemo(() => {
    return cumulativeVisibleActions.reduce((sum, action) => {
      if (
        action.actionType === 'ante' ||
        action.actionType === 'small-blind' ||
        action.actionType === 'big-blind' ||
        action.actionType === 'call' ||
        action.actionType === 'bet'
      ) {
        return sum + (action.amount ?? 0)
      }

      if (action.actionType === 'raise') {
        return sum + (action.raiseIncrement ?? action.amount ?? 0)
      }

      return sum
    }, 0)
  }, [cumulativeVisibleActions])

  useEffect(() => {
    const startValue = animatedPot
    const endValue = currentStreetPot

    if (Math.abs(endValue - startValue) < 0.01) {
      setAnimatedPot(endValue)
      return
    }

    const durationMs = 260
    const startedAt = performance.now()
    let frameId = 0

    const tick = (now: number) => {
      const elapsed = now - startedAt
      const progress = Math.min(elapsed / durationMs, 1)
      const eased = 1 - (1 - progress) * (1 - progress)
      const nextValue = startValue + (endValue - startValue) * eased
      setAnimatedPot(nextValue)

      if (progress < 1) {
        frameId = requestAnimationFrame(tick)
      }
    }

    frameId = requestAnimationFrame(tick)

    return () => cancelAnimationFrame(frameId)
  }, [currentStreetPot])

  const boardCards = useMemo(() => parseCardString(activeSnapshot?.communityCards), [activeSnapshot?.communityCards])

  const tablePlayers = useMemo(() => {
    if (!activeSnapshot) return []

    const foldedPlayers = new Set(
      cumulativeVisibleActions.filter((action) => action.actionType === 'fold').map((action) => action.actor),
    )

    const baseStacksSource = response?.snapshot?.NONE?.players ?? activeSnapshot.players
    const baseStackByPlayer = new Map<string, number>()
    baseStacksSource.forEach((player) => {
      baseStackByPlayer.set(player.name, player.chipStack)
    })

    const paidByPlayer = new Map<string, number>()
    cumulativeVisibleActions.forEach((action) => {
      let paid = 0
      if (
        action.actionType === 'ante' ||
        action.actionType === 'small-blind' ||
        action.actionType === 'big-blind' ||
        action.actionType === 'call' ||
        action.actionType === 'bet'
      ) {
        paid = action.amount ?? 0
      } else if (action.actionType === 'raise') {
        paid = action.raiseIncrement ?? action.amount ?? 0
      }

      if (paid > 0) {
        const previous = paidByPlayer.get(action.actor) ?? 0
        paidByPlayer.set(action.actor, previous + paid)
      }
    })

    const streetContributionByPlayer = new Map<string, number>()
    const lastActionLabelByPlayer = new Map<string, string>()

    visibleStreetActions.forEach((action) => {
      if (action.actionType === 'small-blind' || action.actionType === 'big-blind') {
        const previous = streetContributionByPlayer.get(action.actor) ?? 0
        streetContributionByPlayer.set(action.actor, previous + (action.amount ?? 0))
        const label = action.actionType === 'small-blind' ? 'SB' : 'BB'
        lastActionLabelByPlayer.set(action.actor, label)
        return
      }

      if (action.actionType === 'ante') {
        return
      }

      if (action.actionType === 'call' || action.actionType === 'bet') {
        const previous = streetContributionByPlayer.get(action.actor) ?? 0
        streetContributionByPlayer.set(action.actor, previous + (action.amount ?? 0))
        lastActionLabelByPlayer.set(action.actor, `${action.actionType.toUpperCase()} ${action.amount ?? 0}`)
        return
      }

      if (action.actionType === 'raise') {
        streetContributionByPlayer.set(action.actor, action.amount ?? 0)
        const inc = action.raiseIncrement ?? 0
        lastActionLabelByPlayer.set(action.actor, `RAISE +${inc}`)
        return
      }

      if (action.actionType === 'fold') {
        lastActionLabelByPlayer.set(action.actor, 'FOLD')
        return
      }

      if (action.actionType === 'check') {
        lastActionLabelByPlayer.set(action.actor, 'CHECK')
      }
    })

    return activeSnapshot.players.map((player) => ({
      seat: player.seatNumber,
      name: player.name,
      stack: Math.max(0, (baseStackByPlayer.get(player.name) ?? player.chipStack) - (paidByPlayer.get(player.name) ?? 0)),
      cards: cardsFromApi(player),
      positionLabel: player.position,
      status: player.status,
      isFolded: foldedPlayers.has(player.name),
      tableBet: streetContributionByPlayer.get(player.name) ?? 0,
      actionLabel: lastActionLabelByPlayer.get(player.name),
    }))
  }, [activeSnapshot, cumulativeVisibleActions, visibleStreetActions, response])

  useEffect(() => {
    if (!isAutoPlaying) return

    if (currentStreetActionFrames.length === 0) {
      if (currentStreetIndex >= 0 && currentStreetIndex < availableStreetViews.length - 1) {
        const nextStreet = availableStreetViews[currentStreetIndex + 1]
        setSelectedView(nextStreet)
        setActionStep(0)
        return
      }

      setIsAutoPlaying(false)
      return
    }

    const timer = setTimeout(() => {
      if (actionStep < currentStreetActionFrames.length) {
        setActionStep((prev) => Math.min(prev + 1, currentStreetActionFrames.length))
        return
      }

      if (currentStreetIndex >= 0 && currentStreetIndex < availableStreetViews.length - 1) {
        const nextStreet = availableStreetViews[currentStreetIndex + 1]
        const nextStreetActions = replayActions.filter((action) => action.street === nextStreet)
        const nextStreetActionFramesLength =
          nextStreet === 'PREFLOP'
            ? (nextStreetActions.some((action) => action.actionType === 'ante') ? 1 : 0) +
              nextStreetActions.filter((action) => action.actionType !== 'ante').length
            : nextStreetActions.length
        setSelectedView(nextStreet)
        setActionStep(nextStreetActionFramesLength > 0 ? 1 : 0)
        return
      }

      setIsAutoPlaying(false)
    }, 1000)

    return () => clearTimeout(timer)
  }, [
    isAutoPlaying,
    actionStep,
    currentStreetActionFrames.length,
    currentStreetIndex,
    availableStreetViews,
    replayActions,
  ])

  function goToPrevStreet() {
    setIsAutoPlaying(false)

    if (actionStep > 0) {
      setActionStep((prev) => Math.max(prev - 1, 0))
      return
    }

    if (currentStreetIndex > 0) {
      const prevStreet = availableStreetViews[currentStreetIndex - 1]
      const prevStreetActions = replayActions.filter((action) => action.street === prevStreet)
      const prevStreetActionsLength =
        prevStreet === 'PREFLOP'
          ? (prevStreetActions.some((action) => action.actionType === 'ante') ? 1 : 0) +
            prevStreetActions.filter((action) => action.actionType !== 'ante').length
          : prevStreetActions.length
      setSelectedView(prevStreet)
      setActionStep(prevStreetActionsLength)
    }
  }

  function goToNextStreet() {
    setIsAutoPlaying(false)

    if (actionStep < currentStreetActionFrames.length) {
      setActionStep((prev) => Math.min(prev + 1, currentStreetActionFrames.length))
      return
    }

    if (currentStreetIndex >= 0 && currentStreetIndex < availableStreetViews.length - 1) {
      const nextStreet = availableStreetViews[currentStreetIndex + 1]
      const nextStreetActions = replayActions.filter((action) => action.street === nextStreet)
      const nextStreetActionsLength =
        nextStreet === 'PREFLOP'
          ? (nextStreetActions.some((action) => action.actionType === 'ante') ? 1 : 0) +
            nextStreetActions.filter((action) => action.actionType !== 'ante').length
          : nextStreetActions.length
      setSelectedView(nextStreet)
      setActionStep(nextStreetActionsLength > 0 ? 1 : 0)
    }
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
      setReplayActions(parseReplayActionsFromHandText(handText))
      const firstStreet = STREET_BUTTON_ORDER.find((view) => Boolean(payload.snapshot?.[view]))
      setSelectedView(firstStreet ?? 'TABLE')
      setActionStep(0)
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

  const hasPreviousStep = actionStep > 0 || currentStreetIndex > 0
  const hasNextStep =
    actionStep < currentStreetActionFrames.length ||
    (currentStreetIndex >= 0 && currentStreetIndex < availableStreetViews.length - 1)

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
          potAmount={animatedPot}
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
                    setActionStep(0)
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
                    setActionStep(0)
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
              disabled={!hasPreviousStep}
            >
              {'<'}
            </button>
            <button
              type="button"
              className="nav-pill play"
              onClick={() => setIsAutoPlaying((prev) => !prev)}
              disabled={!hasNextStep}
            >
              {isAutoPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              className="nav-pill"
              onClick={goToNextStreet}
              disabled={!hasNextStep}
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
