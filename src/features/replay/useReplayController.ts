import { useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import type { ApiHandResponse, ButtonStreetView, StreetView, TablePlayer } from './replayTypes'
import { STREET_BUTTON_ORDER } from './replayTypes'
import { useReplayDerivedState } from './useReplayDerivedState'
import { useReplayPlayback } from './useReplayPlayback'
import { getReplayTimeline, getStreetViewsFromTimeline } from './replayHelpers'

type ReplayController = {
  selectedView: StreetView
  setSelectedView: Dispatch<SetStateAction<StreetView>>
  currentFrameIndex: number
  setCurrentFrameIndex: Dispatch<SetStateAction<number>>
  isAutoPlaying: boolean
  setIsAutoPlaying: Dispatch<SetStateAction<boolean>>
  availableViews: StreetView[]
  availableStreetViews: ButtonStreetView[]
  tablePlayers: TablePlayer[]
  boardCards: string[]
  potAmount: number
  hasPreviousStep: boolean
  hasNextStep: boolean
  goToPrevStreet: () => void
  goToNextStreet: () => void
  syncAfterSubmit: (payload: ApiHandResponse) => void
}

export function useReplayController(response: ApiHandResponse | null): ReplayController {
  const [selectedView, setSelectedView] = useState<StreetView>('TABLE')
  const [currentFrameIndex, setCurrentFrameIndex] = useState(0)
  const [isAutoPlaying, setIsAutoPlaying] = useState(false)

  const { availableViews, availableStreetViews, currentStreetIndex, replayTimeline, tablePlayers, boardCards, potAmount } =
    useReplayDerivedState({
      response,
      selectedView,
      setSelectedView,
      currentFrameIndex,
    })

  const { hasPreviousStep, hasNextStep, goToPrevStreet, goToNextStreet } = useReplayPlayback({
    response,
    selectedView,
    setSelectedView,
    isAutoPlaying,
    setIsAutoPlaying,
    currentFrameIndex,
    setCurrentFrameIndex,
    replayTimeline,
    currentStreetIndex,
    availableStreetViews,
  })

  function syncAfterSubmit(payload: ApiHandResponse) {
    const replayTimeline = getReplayTimeline(payload)
    const initialIndex = payload.replay?.initialIndex ?? 0
    const firstStreet = replayTimeline[initialIndex]?.street
    const fallbackStreet =
      getStreetViewsFromTimeline(replayTimeline)[0] ?? STREET_BUTTON_ORDER.find((view) => Boolean(payload.snapshot?.[view]))

    setSelectedView(firstStreet ?? fallbackStreet ?? 'TABLE')
    setCurrentFrameIndex(Math.max(0, Math.min(initialIndex, Math.max(0, replayTimeline.length - 1))))
    setIsAutoPlaying(false)
  }

  return {
    selectedView,
    setSelectedView,
    currentFrameIndex,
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
  }
}
