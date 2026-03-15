import { STREET_LABEL } from './replayTypes'
import type { ButtonStreetView, StreetView } from './replayTypes'

type ReplayControlsProps = {
  availableStreetViews: ButtonStreetView[]
  availableViews: StreetView[]
  selectedView: StreetView
  hasResponse: boolean
  isAutoPlaying: boolean
  hasPreviousStep: boolean
  hasNextStep: boolean
  onSelectStreet: (street: StreetView) => void
  onPrev: () => void
  onNext: () => void
  onTogglePlay: () => void
}

function ReplayControls({
  availableStreetViews,
  availableViews,
  selectedView,
  hasResponse,
  isAutoPlaying,
  hasPreviousStep,
  hasNextStep,
  onSelectStreet,
  onPrev,
  onNext,
  onTogglePlay,
}: ReplayControlsProps) {
  return (
    <div className="street-replay-bar" aria-label="Ruas da mão">
      <div className="street-bar-list" aria-label="Ruas da mão">
        {availableStreetViews.length > 0
          ? availableStreetViews.map((street) => (
              <button
                key={street}
                type="button"
                className={`street-pill ${selectedView === street ? 'active' : ''}`}
                onClick={() => onSelectStreet(street)}
              >
                {STREET_LABEL[street]}
              </button>
            ))
          : availableViews.map((street) => (
              <button
                key={street}
                type="button"
                className={`street-pill ${selectedView === street ? 'active' : ''}`}
                onClick={() => onSelectStreet(street)}
                disabled={!hasResponse}
              >
                {STREET_LABEL[street]}
              </button>
            ))}
      </div>

      <div className="street-nav-controls" aria-label="Controles de replay">
        <button type="button" className="nav-pill" onClick={onPrev} disabled={!hasPreviousStep}>
          {'<'}
        </button>
        <button type="button" className="nav-pill play" onClick={onTogglePlay} disabled={!hasNextStep}>
          {isAutoPlaying ? 'Pause' : 'Play'}
        </button>
        <button type="button" className="nav-pill" onClick={onNext} disabled={!hasNextStep}>
          {'>'}
        </button>
      </div>
    </div>
  )
}

export default ReplayControls
