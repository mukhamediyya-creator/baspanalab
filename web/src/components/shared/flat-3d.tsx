import { RotateCcwIcon, RotateCwIcon } from "@/components/icons"
import { useEffect, useRef, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { drawHome, HOME_YAW, roomCount } from "@/core/home3d.js"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

// The angle survives a page change, so the flat does not jump back.
const view = { yaw: HOME_YAW }

/**
 * An open flat of `area` m² drawn to scale; one floor tile is one square metre.
 * `fit` is the largest area that should share this scale, so a smaller flat looks smaller.
 */
export function Flat3D({
  area,
  fit,
  className,
  canvasClassName,
  caption,
  controls = true,
}: {
  area: number
  fit?: number
  className?: string
  canvasClassName?: string
  caption?: ReactNode
  controls?: boolean
}) {
  const { tr, number, lang } = useI18n()
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<{ show: (area: number, fit: number) => void; turn: (step: number) => void } | null>(null)
  const meter = tr("м", "м", "m")
  const zalName = tr("Зал", "Зал", "Living room")
  const count = roomCount(area)
  const rooms =
    area < 30
      ? tr("Студия", "Студия", "Studio")
      : tr(
          `${count} бөлме`,
          `${count} ${count === 1 ? "комната" : count < 5 ? "комнаты" : "комнат"}`,
          `${count} ${count === 1 ? "room" : "rooms"}`
        )

  useEffect(() => {
    const node = canvas.current
    const context = node?.getContext("2d")
    if (!node || !context) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    const state = { area: 0, fit: 0, yaw: view.yaw }
    let motion: { from: typeof state; to: Partial<typeof state>; start: number; ms: number } | null = null
    let frame = 0
    const paint = () => {
      const box = node.getBoundingClientRect()
      if (!box.width || !state.area) return
      const ratio = Math.min(2, devicePixelRatio || 1)
      const width = Math.round(box.width * ratio)
      const height = Math.round(box.height * ratio)
      if (node.width !== width || node.height !== height) Object.assign(node, { width, height })
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      drawHome(context, box.width, box.height, { ...state, meter: (value: number) => `${number(value, 1)} ${meter}`, zalName })
    }
    const request = () => {
      if (!frame) frame = requestAnimationFrame(tick)
    }
    function tick(now: number) {
      frame = 0
      if (motion) {
        const progress = Math.min(1, (now - motion.start) / motion.ms)
        const eased = 1 - (1 - progress) ** 4
        for (const key of Object.keys(motion.to) as (keyof typeof state)[]) {
          state[key] = motion.from[key] + ((motion.to[key] as number) - motion.from[key]) * eased
        }
        view.yaw = state.yaw
        if (progress === 1) motion = null
      }
      paint()
      if (motion) request()
    }
    const glide = (to: Partial<typeof state>, ms: number) => {
      if (calm) Object.assign(state, to)
      else motion = { from: { ...state }, to: { ...motion?.to, ...to }, start: performance.now(), ms }
      request()
    }
    engine.current = {
      show(nextArea, nextFit) {
        const target = { area: Math.max(4, nextArea), fit: Math.max(nextArea, Math.min(nextFit, nextArea * 2.4), 4) }
        if (!state.area) {
          Object.assign(state, target)
          request()
        } else glide(target, 700)
      },
      turn: (step) => glide({ yaw: state.yaw + (step * Math.PI) / 4 }, 500),
    }
    let drag: number | null = null
    const down = (event: PointerEvent) => {
      drag = event.clientX
      node.setPointerCapture(event.pointerId)
    }
    const move = (event: PointerEvent) => {
      if (drag === null) return
      delete motion?.to.yaw
      state.yaw -= (event.clientX - drag) * 0.009
      view.yaw = state.yaw
      drag = event.clientX
      request()
    }
    const up = () => {
      drag = null
    }
    node.addEventListener("pointerdown", down)
    node.addEventListener("pointermove", move)
    node.addEventListener("pointerup", up)
    node.addEventListener("pointercancel", up)
    const observer = new ResizeObserver(request)
    observer.observe(node)
    void document.fonts?.ready.then(request)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      node.removeEventListener("pointerdown", down)
      node.removeEventListener("pointermove", move)
      node.removeEventListener("pointerup", up)
      node.removeEventListener("pointercancel", up)
      engine.current = null
    }
  }, [meter, number, zalName])

  useEffect(() => {
    if (Number.isFinite(area) && area > 0) engine.current?.show(area, fit ?? area)
  }, [area, fit, lang])

  return (
    <figure className={cn("relative overflow-hidden rounded-xl bg-stage", className)}>
      {caption ? (
        <figcaption className="pointer-events-none absolute top-4 left-5 z-10" aria-live="polite">
          {caption}
        </figcaption>
      ) : null}
      <canvas
        ref={canvas}
        role="img"
        aria-label={tr(
          `${number(area)} m² пәтердің 3D көрінісі: ортасында залы, кілемі мен дастарқаны бар`,
          `3D-вид квартиры ${number(area)} m²: зал с ковром и дастарханом`,
          `3D view of a ${number(area)} m² flat with a carpeted living room and a low tea table`
        )}
        className={cn("block h-80 w-full cursor-grab touch-pan-y active:cursor-grabbing", canvasClassName)}
      />
      {Number.isFinite(area) && area > 0 ? (
        <span className="pointer-events-none absolute bottom-3 left-5 rounded-sm bg-card px-3 py-1 text-sm font-semibold text-foreground">
          {rooms}
        </span>
      ) : null}
      {controls ? (
        <div className="absolute top-3 right-3 flex gap-1.5" data-print="hide">
          <Button
            variant="secondary"
            size="icon"
            aria-label={tr("Солға бұру", "Повернуть влево", "Turn left")}
            onClick={() => engine.current?.turn(-1)}
          >
            <RotateCcwIcon />
          </Button>
          <Button
            variant="secondary"
            size="icon"
            aria-label={tr("Оңға бұру", "Повернуть вправо", "Turn right")}
            onClick={() => engine.current?.turn(1)}
          >
            <RotateCwIcon />
          </Button>
        </div>
      ) : null}
    </figure>
  )
}
