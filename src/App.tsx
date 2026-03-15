import { useCallback } from 'react'
import './App.css'
import PokerTable from './components/PokerTable'
import PlayersList from './components/PlayersList'
import { useReplayController } from './features/replay/useReplayController'
import { useReplayRequest } from './features/replay/useReplayRequest'
import { useAnimatedNumber } from './features/replay/useAnimatedNumber'
import { SAMPLE_HAND_TEXT } from './features/replay/sampleHandText'
import ReplayRequestPanel from './features/replay/ReplayRequestPanel'
import ReplayControls from './features/replay/ReplayControls'
import { getReplayTimeline, getStreetStartIndexMap } from './features/replay/replayHelpers'

const DEFAULT_API_URL = import.meta.env.VITE_REPLAY_API_URL ?? '/api/replay'

function App() {
  const {
    apiUrl,
    setApiUrl,
    handText,
    setHandText,
    response,
    isSubmitting,
    errorMessage,
    submitHand,
  } = useReplayRequest({
    defaultApiUrl: DEFAULT_API_URL,
    initialHandText: SAMPLE_HAND_TEXT,
  })

  const {
    selectedView,
    setSelectedView,
    setCurrentFrameIndex,
    isAutoPlaying,
    setIsAutoPlaying,
    availableViews,
    availableStreetViews,
    tablePlayers,
    boardCards,
    potAmount,
    hasPreviousStep,
    hasNextStep,
    goToPrevStreet,
    goToNextStreet,
    syncAfterSubmit,
  } = useReplayController(response)

  const animatedPot = useAnimatedNumber(potAmount)

  const handleSelectStreet = useCallback(
    (street: typeof selectedView) => {
      setIsAutoPlaying(false)
      setSelectedView(street)

      if (response) {
        const replayTimeline = getReplayTimeline(response)
        const streetStartIndex = getStreetStartIndexMap(replayTimeline)

        if (replayTimeline.length > 0) {
          const replayStreet = street === 'TABLE' || street === 'NONE' ? undefined : street
          const index = replayStreet ? streetStartIndex[replayStreet] : undefined
          setCurrentFrameIndex(index ?? 0)
          return
        }
      }

      setCurrentFrameIndex(0)
    },
    [setIsAutoPlaying, setSelectedView, response, setCurrentFrameIndex],
  )

  const handleSubmitHand = useCallback(async () => {
    const payload = await submitHand()
    if (payload) {
      syncAfterSubmit(payload)
      return
    }

    setIsAutoPlaying(false)
  }, [submitHand, syncAfterSubmit, setIsAutoPlaying])

  return (
    <main className="page">
      <header className="header">
        <h1>Poker Hand Replayer</h1>
        <p>Envie o histórico da mão para o backend e visualize a mesa retornada.</p>
      </header>

      <ReplayRequestPanel
        apiUrl={apiUrl}
        handText={handText}
        isSubmitting={isSubmitting}
        errorMessage={errorMessage}
        onApiUrlChange={setApiUrl}
        onHandTextChange={setHandText}
        onSubmit={handleSubmitHand}
        onLoadExample={() => setHandText(SAMPLE_HAND_TEXT)}
      />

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

        <ReplayControls
          availableStreetViews={availableStreetViews}
          availableViews={availableViews}
          selectedView={selectedView}
          hasResponse={Boolean(response)}
          isAutoPlaying={isAutoPlaying}
          hasPreviousStep={hasPreviousStep}
          hasNextStep={hasNextStep}
          onSelectStreet={handleSelectStreet}
          onPrev={goToPrevStreet}
          onNext={goToNextStreet}
          onTogglePlay={() => setIsAutoPlaying((prev) => !prev)}
        />

        <PlayersList players={tablePlayers} />
      </section>
    </main>
  )
}

export default App
