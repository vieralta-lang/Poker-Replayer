import { useEffect, useRef, useState } from 'react'

export function useAnimatedNumber(targetValue: number, durationMs = 260) {
  const [animatedValue, setAnimatedValue] = useState(targetValue)
  const currentValueRef = useRef(targetValue)

  useEffect(() => {
    currentValueRef.current = animatedValue
  }, [animatedValue])

  useEffect(() => {
    const startValue = currentValueRef.current
    const endValue = targetValue

    const startedAt = performance.now()
    let frameId = 0

    const tick = (now: number) => {
      const elapsed = now - startedAt
      const progress = Math.min(elapsed / durationMs, 1)
      const eased = 1 - (1 - progress) * (1 - progress)
      const nextValue = startValue + (endValue - startValue) * eased
      setAnimatedValue(nextValue)

      if (progress < 1) {
        frameId = requestAnimationFrame(tick)
      }
    }

    frameId = requestAnimationFrame(tick)

    return () => cancelAnimationFrame(frameId)
  }, [targetValue, durationMs])

  return animatedValue
}
