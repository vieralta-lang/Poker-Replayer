import { useEffect, useMemo, useState } from 'react'
import './App.css'
import PokerTable from './components/PokerTable'
import PlayersList from './components/PlayersList'
import { SAMPLE_TOURNEY_HAND } from './features/hand-parser/constants'
import { isSupportedTourneyFormat, parseHandText } from './features/hand-parser/parser'
import { STREET_ORDER, type ParsedHand, type ReplayStage } from './features/hand-parser/types'
import {
  buildReplayStages,
  formatActionTag,
  getBoardCardsForStage,
  getCurrentActionForStage,
  getPotForStage,
  getReplayLogForStage,
} from './features/replay/replay'

function App() {
  const [handText, setHandText] = useState(SAMPLE_TOURNEY_HAND)
  const [parsedHand, setParsedHand] = useState<ParsedHand | null>(null)
  const [stages, setStages] = useState<ReplayStage[]>([])
  const [step, setStep] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (!isPlaying) return
    if (stages.length === 0) return
    if (step >= stages.length - 1) {
      setIsPlaying(false)
      return
    }

    const timer = setInterval(() => {
      setStep((prev) => {
        if (prev >= stages.length - 1) {
          setIsPlaying(false)
          return prev
        }
        return prev + 1
      })
    }, 1100)

    return () => clearInterval(timer)
  }, [isPlaying, step, stages.length])

  const currentStage = stages[step]

  const boardCards = useMemo(
    () => getBoardCardsForStage(parsedHand, stages, step),
    [parsedHand, stages, step],
  )

  const replayLog = useMemo(
    () => getReplayLogForStage(parsedHand, stages, step),
    [parsedHand, stages, step],
  )

  const potAmount = useMemo(
    () => getPotForStage(parsedHand, stages, step),
    [parsedHand, stages, step],
  )

  const currentAction = useMemo(
    () => getCurrentActionForStage(parsedHand, stages, step),
    [parsedHand, stages, step],
  )

  const currentActionTag = useMemo(
    () => formatActionTag(currentAction?.actionType, currentAction?.amount),
    [currentAction?.actionType, currentAction?.amount],
  )

  function handleParseHand() {
    try {
      if (!isSupportedTourneyFormat(handText)) {
        throw new Error(
          'Não foi possível ler: formato de mão não suportado. Use o padrão “***** Hand History for Game ... (PokerStars)” com “** Dealing down cards **” e “** Dealing Flop **”.',
        )
      }

      const nextHand = parseHandText(handText)
      if (nextHand.actions.length === 0) {
        throw new Error('Não encontrei ações válidas nessa mão.')
      }

      setParsedHand(nextHand)
      setStages(buildReplayStages(nextHand))
      setStep(0)
      setIsPlaying(false)
      setErrorMessage('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao ler a mão.'
      setErrorMessage(message)
      setParsedHand(null)
      setStages([])
      setStep(0)
      setIsPlaying(false)
    }
  }

  function handleResetReplay() {
    setStep(0)
    setIsPlaying(false)
  }

  function handlePreviousStep() {
    setIsPlaying(false)
    setStep((prev) => Math.max(0, prev - 1))
  }

  function handleNextStep() {
    setStep((prev) => Math.min(stages.length - 1, prev + 1))
  }

  return (
    <main className="page">
      <header className="header">
        <h1>Poker Hand Replayer</h1>
        <p>Cole o histórico da mão em texto e reproduza ação por ação.</p>
      </header>

      <section className="panel">
        <h2>Input da mão (.txt)</h2>
        <textarea
          className="hand-input"
          value={handText}
          onChange={(event) => setHandText(event.target.value)}
          placeholder="Cole aqui o histórico da mão..."
        />
        <div className="toolbar">
          <button type="button" onClick={handleParseHand}>
            Ler mão
          </button>
          <button type="button" className="secondary" onClick={() => setHandText(SAMPLE_TOURNEY_HAND)}>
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
          <h2>Replay</h2>
          <p>{parsedHand?.title ?? 'Nenhuma mão carregada ainda.'}</p>
          {parsedHand?.table && <p>{parsedHand.table}</p>}
          {parsedHand?.hero && parsedHand.holeCards && (
            <p>
              Hero: {parsedHand.hero} • Cartas: {parsedHand.holeCards.join(' ')}
            </p>
          )}
        </div>

        <PokerTable
          players={parsedHand?.players ?? []}
          boardCards={boardCards}
          hero={parsedHand?.hero}
          heroCards={parsedHand?.holeCards}
          buttonSeat={parsedHand?.buttonSeat}
          potAmount={potAmount}
          activeActor={currentAction?.actor}
          activeActionTag={currentActionTag}
        />

        <div className="toolbar">
          <button type="button" className="secondary" onClick={handleResetReplay} disabled={stages.length === 0}>
            Início
          </button>
          <button
            type="button"
            className="secondary"
            onClick={handlePreviousStep}
            disabled={stages.length === 0 || step === 0}
          >
            Anterior
          </button>
          <button
            type="button"
            className="secondary"
            onClick={handleNextStep}
            disabled={stages.length === 0 || step >= stages.length - 1}
          >
            Próxima
          </button>
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            disabled={stages.length === 0 || step >= stages.length - 1}
          >
            {isPlaying ? 'Pausar' : 'Play'}
          </button>
        </div>

        {stages.length > 0 && (
          <p className="step-info">
            Etapa {step + 1} de {stages.length} • {currentStage?.label}
          </p>
        )}

        <div className="columns">
          <PlayersList players={parsedHand?.players ?? []} />

          <article className="panel nested">
            <h3>Ações até agora</h3>
            {replayLog.length > 0 ? (
              <ul className="plain-list">
                {replayLog.map((line, index) => (
                  <li key={`${index}-${line}`}>{line}</li>
                ))}
              </ul>
            ) : (
              <p className="muted">Sem ações exibidas ainda.</p>
            )}
          </article>
        </div>

        {parsedHand && (
          <p className="muted">
            Ruas detectadas:{' '}
            {STREET_ORDER.filter((street) => parsedHand.actions.some((action) => action.street === street)).join(', ') ||
              'nenhuma'}
          </p>
        )}
      </section>
    </main>
  )
}

export default App
