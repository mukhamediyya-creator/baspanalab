import { useEffect, useRef, useState } from "react"

/** Counts from the previous value to the new one, so it is clear what an edit changed. */
export function AnimatedNumber({ value, format, className }: { value: number; format: (value: number) => string; className?: string }) {
  const [shown, setShown] = useState(value)
  const current = useRef(value)
  useEffect(() => {
    const from = current.current
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    if (calm || !Number.isFinite(from) || !Number.isFinite(value) || from === value) {
      current.current = value
      setShown(value)
      return
    }
    const start = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      const progress = Math.min(1, (now - start) / 450)
      current.current = progress === 1 ? value : from + (value - from) * (1 - (1 - progress) ** 4)
      setShown(current.current)
      if (progress < 1) frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [value])
  return (
    <span className={className} style={{ fontVariantNumeric: "tabular-nums" }}>
      {format(shown)}
    </span>
  )
}
