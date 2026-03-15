import { useEffect } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import type { ApiHandResponse, ApiReplayTimelineFrame, ButtonStreetView, StreetView } from './replayTypes'
import { isReplayStreet } from './replayHelpers'

type UseReplayPlaybackArgs = {
  response: ApiHandResponse | null
  selectedView: StreetView
  setSelectedView: Dispatch<SetStateAction<StreetView>>
  isAutoPlaying: boolean
  setIsAutoPlaying: Dispatch<SetStateAction<boolean>>
  currentFrameIndex: number
  setCurrentFrameIndex: Dispatch<SetStateAction<number>>
  replayTimeline: ApiReplayTimelineFrame[]
  currentStreetIndex: number
  availableStreetViews: ButtonStreetView[]
}

type ReplayPlayback = {
  hasPreviousStep: boolean
  hasNextStep: boolean
  goToPrevStreet: () => void
  goToNextStreet: () => void
}

export function useReplayPlayback({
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
}: UseReplayPlaybackArgs): ReplayPlayback {
  useEffect(() => {
    if (!isAutoPlaying) return

    if (replayTimeline.length > 0) {
      if (currentFrameIndex >= replayTimeline.length - 1) {
        setIsAutoPlaying(false)
        return
      }

      const timer = setTimeout(() => {
        setCurrentFrameIndex((prev) => Math.min(prev + 1, replayTimeline.length - 1))
      }, 1000)

      return () => clearTimeout(timer)
    }

    const currentStreetFrames = isReplayStreet(selectedView) ? response?.replay?.streetFrames?.[selectedView] ?? [] : []

    if (currentStreetFrames.length === 0) {
      if (currentStreetIndex >= 0 && currentStreetIndex < availableStreetViews.length - 1) {
        const nextStreet = availableStreetViews[currentStreetIndex + 1]
        setSelectedView(nextStreet)
        setCurrentFrameIndex(0)
        return
      }

      setIsAutoPlaying(false)
      return
    }

    const timer = setTimeout(() => {
      if (currentFrameIndex < currentStreetFrames.length - 1) {
        setCurrentFrameIndex((prev) => Math.min(prev + 1, currentStreetFrames.length - 1))
        return
      }

      if (currentStreetIndex >= 0 && currentStreetIndex < availableStreetViews.length - 1) {
        const nextStreet = availableStreetViews[currentStreetIndex + 1]
        setSelectedView(nextStreet)
        setCurrentFrameIndex(0)
        return
      }

      setIsAutoPlaying(false)
    }, 1000)

    return () => clearTimeout(timer)
  }, [
    isAutoPlaying,
    currentFrameIndex,
    replayTimeline,
    currentStreetIndex,
    selectedView,
    availableStreetViews,
    response,
    setCurrentFrameIndex,
    setIsAutoPlaying,
    setSelectedView,
  ])

  function goToPrevStreet() {
    setIsAutoPlaying(false)

    if (replayTimeline.length > 0 || currentFrameIndex > 0) {
      setCurrentFrameIndex((prev) => Math.max(prev - 1, 0))
      return
    }

    if (currentStreetIndex > 0) {
      const prevStreet = availableStreetViews[currentStreetIndex - 1]
      const prevStreetActionsLength = response?.replay?.streetFrames?.[prevStreet]?.length ?? 0
      setSelectedView(prevStreet)
      setCurrentFrameIndex(Math.max(0, prevStreetActionsLength - 1))
    }
  }

  function goToNextStreet() {
    setIsAutoPlaying(false)

    if (replayTimeline.length > 0) {
      setCurrentFrameIndex((prev) => Math.min(prev + 1, replayTimeline.length - 1))
      return
    }

    const currentStreetFrames = isReplayStreet(selectedView) ? response?.replay?.streetFrames?.[selectedView] ?? [] : []

    if (currentFrameIndex < currentStreetFrames.length - 1) {
      setCurrentFrameIndex((prev) => Math.min(prev + 1, currentStreetFrames.length - 1))
      return
    }

    if (currentStreetIndex >= 0 && currentStreetIndex < availableStreetViews.length - 1) {
      const nextStreet = availableStreetViews[currentStreetIndex + 1]
      setSelectedView(nextStreet)
      setCurrentFrameIndex(0)
    }
  }

  const hasPreviousStep = replayTimeline.length > 0 ? currentFrameIndex > 0 : currentFrameIndex > 0 || currentStreetIndex > 0

  const hasNextStep =
    replayTimeline.length > 0
      ? currentFrameIndex < replayTimeline.length - 1
      : (isReplayStreet(selectedView) && currentFrameIndex < (response?.replay?.streetFrames?.[selectedView]?.length ?? 0) - 1) ||
        (currentStreetIndex >= 0 && currentStreetIndex < availableStreetViews.length - 1)

  return {
    hasPreviousStep,
    hasNextStep,
    goToPrevStreet,
    goToNextStreet,
  }
}
