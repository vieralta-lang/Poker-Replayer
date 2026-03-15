import { useEffect, useMemo } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import type {
  ApiHandResponse,
  ApiReplayFrame,
  ApiReplayTimelineFrame,
  ButtonStreetView,
  StreetView,
  TablePlayer,
} from './replayTypes'
import { STREET_BUTTON_ORDER, STREET_VIEW_ORDER } from './replayTypes'
import {
  getReplayTimeline,
  getStreetViewsFromTimeline,
  isReplayStreet,
  isTimelineFrame,
  mapFallbackPlayers,
  mapFallbackRootPlayers,
  mapFramePlayers,
  parseCardString,
} from './replayHelpers'

type UseReplayDerivedStateArgs = {
  response: ApiHandResponse | null
  selectedView: StreetView
  setSelectedView: Dispatch<SetStateAction<StreetView>>
  currentFrameIndex: number
}

export type ReplayDerivedState = {
  availableViews: StreetView[]
  availableStreetViews: ButtonStreetView[]
  currentStreetIndex: number
  replayTimeline: ApiReplayTimelineFrame[]
  displayedFrame: ApiReplayFrame | ApiReplayTimelineFrame | null
  tablePlayers: TablePlayer[]
  boardCards: string[]
  potAmount: number
}

export function useReplayDerivedState({
  response,
  selectedView,
  setSelectedView,
  currentFrameIndex,
}: UseReplayDerivedStateArgs): ReplayDerivedState {
  const replayTimeline = useMemo(() => getReplayTimeline(response), [response])

  const availableViews = useMemo(() => {
    if (!response) return ['TABLE'] as StreetView[]

    if (replayTimeline.length > 0) {
      const fromTimeline = getStreetViewsFromTimeline(replayTimeline)
      return ['TABLE', ...fromTimeline] as StreetView[]
    }

    return STREET_VIEW_ORDER.filter((view) => view === 'TABLE' || Boolean(response.snapshot?.[view]))
  }, [response, replayTimeline])

  const availableStreetViews = useMemo(() => {
    if (!response) return [] as ButtonStreetView[]

    if (replayTimeline.length > 0) {
      return getStreetViewsFromTimeline(replayTimeline)
    }

    return STREET_BUTTON_ORDER.filter((view) => Boolean(response.snapshot?.[view]))
  }, [response, replayTimeline])

  const currentStreetIndex = useMemo(() => availableStreetViews.findIndex((street) => street === selectedView), [
    availableStreetViews,
    selectedView,
  ])

  const activeSnapshot = useMemo(() => {
    if (!response) return null
    if (!response.table) return null
    if (selectedView === 'TABLE') return response.table
    return response.snapshot?.[selectedView] ?? response.table
  }, [response, selectedView])

  const displayedFrame = useMemo(() => {
    if (replayTimeline.length === 0) {
      if (!response?.replay || !isReplayStreet(selectedView)) return null
      const base = response.replay.streetBase?.[selectedView]
      const frames = response.replay.streetFrames?.[selectedView] ?? []
      const frameIndex = Math.max(0, Math.min(currentFrameIndex, Math.max(0, frames.length - 1)))
      return (frames[frameIndex] ?? base ?? null) as ApiReplayFrame | null
    }

    const clamped = Math.max(0, Math.min(currentFrameIndex, replayTimeline.length - 1))
    return replayTimeline[clamped]
  }, [response, selectedView, replayTimeline, currentFrameIndex])

  useEffect(() => {
    if (!displayedFrame || replayTimeline.length === 0) return
    if (isTimelineFrame(displayedFrame) && selectedView !== displayedFrame.street) {
      setSelectedView(displayedFrame.street)
    }
  }, [displayedFrame, replayTimeline.length, selectedView, setSelectedView])

  const fallbackTablePlayers = useMemo(() => {
    if (activeSnapshot) return mapFallbackPlayers(activeSnapshot.players)
    if (response?.players) return mapFallbackRootPlayers(response.players)
    return []
  }, [activeSnapshot, response])

  const tablePlayers = useMemo<TablePlayer[]>(() => {
    if (!displayedFrame) return fallbackTablePlayers
    return mapFramePlayers(displayedFrame.players)
  }, [displayedFrame, fallbackTablePlayers])

  const boardCards = useMemo(
    () => (displayedFrame ? displayedFrame.boardCards : parseCardString(activeSnapshot?.communityCards)),
    [displayedFrame, activeSnapshot?.communityCards],
  )

  const potAmount = useMemo(() => {
    if (displayedFrame) return displayedFrame.potAmount
    return activeSnapshot?.totalPot ?? 0
  }, [displayedFrame, activeSnapshot])

  return {
    availableViews,
    availableStreetViews,
    currentStreetIndex,
    replayTimeline,
    displayedFrame,
    tablePlayers,
    boardCards,
    potAmount,
  }
}
