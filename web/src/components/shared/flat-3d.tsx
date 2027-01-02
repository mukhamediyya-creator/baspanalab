import { RefreshCwIcon, RotateCcwIcon, RotateCwIcon } from "@/components/icons"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import {
  canStand,
  drawHome,
  footprint,
  furniture,
  HOME_YAW,
  homeView,
  movedTo,
  pieceAt,
  quarterTurn,
  roomCount,
  settle,
} from "@/core/home3d.js"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

// The angle survives a page change, so the flat does not jump back.
const view = { yaw: HOME_YAW }
type Piece = ReturnType<typeof furniture>[number]
/** Furniture moved by hand, by flat: it is still there when the visitor comes back to the same flat. */
const arranged = new Map<string, Piece[]>()
const DRAWN_PITCH = 0.66
type Engine = {
  show: (area: number, fit: number, rooms: number) => void
  turn: (step: number) => void
  turnPiece: () => void
  nextPiece: () => void
  reset: () => void
}

/**
 * An open flat of `area` m² drawn to scale; one floor tile is one square metre.
 * `fit` is the largest area that should share this scale, so a smaller flat looks smaller.
 * `rooms` draws a real flat with that many rooms. `movable` names the flat and lets the visitor move its furniture.
 */
export function Flat3D({
  area,
  fit,
  className,
  canvasClassName,
  caption,
  controls = true,
  rooms: known = 0,
  movable = "",
}: {
  area: number
  fit?: number
  className?: string
  canvasClassName?: string
  caption?: ReactNode
  controls?: boolean
  rooms?: number
  movable?: string
}) {
  const { tr, number, lang } = useI18n()
  const canvas = useRef<HTMLCanvasElement>(null)
  const engine = useRef<Engine | null>(null)
  // Whether a piece is chosen and whether anything was moved: only the buttons need to know.
  const [hand, setHand] = useState({ chosen: false, moved: false })
  const meter = tr("м", "м", "m")
  const zalName = tr("Зал", "Зал", "Living room")
  const count = known || roomCount(area)
  const rooms =
    area < 30 && known < 2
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
    let roomsNow = 0
    // The flat is furnished anew whenever its size changes; a piece can be taken only once the size has settled.
    let pieces: Piece[] = []
    let chosen = -1
    let grip: { x: number; y: number; start: Piece; free: boolean; moved: boolean } | null = null
    const key = () => `${movable}/${roomsNow}/${state.area.toFixed(1)}`
    const settled = () => !!movable && !motion?.to.area
    const report = () => setHand({ chosen: chosen >= 0, moved: arranged.has(key()) })
    const furnish = () => {
      pieces = arranged.get(key()) ?? furniture(state.area, roomsNow)
      chosen = -1
      grip = null
      report()
    }
    const others = () => pieces.filter((_, index) => index !== chosen)
    const put = (piece: Piece) => {
      pieces = pieces.map((item, index) => (index === chosen ? piece : item))
      arranged.set(key(), pieces)
      report()
    }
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
      drawHome(context, box.width, box.height, {
        ...state,
        rooms: roomsNow,
        items: settled() ? pieces : null,
        held: settled() && chosen >= 0 ? { index: chosen, lifted: !!grip?.moved, free: grip?.free ?? true } : null,
        meter: (value: number) => `${number(value, 1)} ${meter}`,
        zalName,
      })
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
        if (progress === 1) {
          const resized = motion.to.area !== undefined
          motion = null
          if (resized && movable) furnish()
        }
      }
      paint()
      if (motion) request()
    }
    const glide = (to: Partial<typeof state>, ms: number) => {
      if (calm) {
        Object.assign(state, to)
        if (to.area !== undefined && movable) furnish()
      } else motion = { from: { ...state }, to: { ...motion?.to, ...to }, start: performance.now(), ms }
      request()
    }
    engine.current = {
      show(nextArea, nextFit, nextRooms) {
        const target = { area: Math.max(4, nextArea), fit: Math.max(nextArea, Math.min(nextFit, nextArea * 2.4), 4) }
        const same = roomsNow === nextRooms && Math.abs((motion?.to.area ?? state.area) - target.area) < 1e-6
        roomsNow = nextRooms
        if (!state.area) {
          Object.assign(state, target)
          if (movable) furnish()
          request()
        } else if (same) glide({ fit: target.fit }, 700)
        else glide(target, 700)
      },
      turn: (step) => glide({ yaw: state.yaw + (step * Math.PI) / 4 }, 500),
      turnPiece() {
        if (chosen < 0 || !settled()) return
        const turned = quarterTurn(pieces[chosen], others(), state.area, roomsNow)
        if (turned) put(turned as Piece)
        request()
      },
      nextPiece() {
        if (!settled()) return
        chosen = (chosen + 1) % pieces.length
        report()
        request()
      },
      reset() {
        arranged.delete(key())
        furnish()
        request()
      },
    }
    const look = () => {
      const box = node.getBoundingClientRect()
      return { box, home: homeView(box.width, box.height, { ...state, pitch: DRAWN_PITCH }) }
    }
    const under = (clientX: number, clientY: number) => {
      const { box, home } = look()
      const x = clientX - box.left
      const y = clientY - box.top
      return { index: settled() ? pieceAt(home, pieces, x, y) : -1, at: home.floor(x, y) }
    }
    let drag: number | null = null
    const down = (event: PointerEvent) => {
      if (event.button) return
      node.setPointerCapture(event.pointerId)
      const { index, at } = under(event.clientX, event.clientY)
      if (movable && chosen !== index) {
        chosen = index
        report()
        request()
      }
      if (index < 0) {
        drag = event.clientX
        return
      }
      const spot = footprint(pieces[index])
      grip = { x: at[0] - spot.x, y: at[1] - spot.y, start: pieces[index], free: true, moved: false }
    }
    const move = (event: PointerEvent) => {
      if (grip) {
        const { at } = under(event.clientX, event.clientY)
        const next = movedTo(grip.start, at[0] - grip.x, at[1] - grip.y, state.area) as Piece
        const from = footprint(grip.start)
        const to = footprint(next)
        // A tap with a trembling finger only chooses the piece.
        if (!grip.moved && Math.hypot(to.x - from.x, to.y - from.y) < 0.08) return
        grip.moved = true
        grip.free = canStand(next, others(), state.area, roomsNow)
        pieces = pieces.map((item, index) => (index === chosen ? next : item))
        request()
        return
      }
      if (drag === null) {
        if (movable && event.pointerType === "mouse") node.style.cursor = under(event.clientX, event.clientY).index < 0 ? "" : "move"
        return
      }
      delete motion?.to.yaw
      state.yaw -= (event.clientX - drag) * 0.009
      view.yaw = state.yaw
      drag = event.clientX
      request()
    }
    const up = (event: PointerEvent) => {
      drag = null
      if (!grip) return
      const { start, moved } = grip
      grip = null
      // Over a wall, a doorway or another piece it takes the nearest free place; with none near, it goes back.
      const place = moved && event.type === "pointerup" ? settle(pieces[chosen], others(), state.area, roomsNow) : null
      if (place) put(place as Piece)
      else pieces = pieces.map((item, index) => (index === chosen ? start : item))
      request()
    }
    // A finger on a piece moves the piece; anywhere else it scrolls the page as usual.
    const touch = (event: TouchEvent) => {
      const finger = event.touches[0]
      if (movable && event.touches.length === 1 && under(finger.clientX, finger.clientY).index >= 0) event.preventDefault()
    }
    const press = (event: KeyboardEvent) => {
      if (!movable || chosen < 0 || !settled()) return
      if (event.key === "Escape") {
        chosen = -1
        report()
        return request()
      }
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key]
      if (!step) return
      event.preventDefault()
      // Arrows follow the picture, so they are turned to the wall the arrow points along.
      const cos = Math.cos(state.yaw)
      const sin = Math.sin(state.yaw)
      const dx = step[0] * cos + step[1] * sin
      const dy = -step[0] * sin + step[1] * cos
      const along = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]
      const spot = footprint(pieces[chosen])
      // A wall or another piece is stepped over when there is a free place right behind it.
      for (let far = 0.15; far < 3; far += 0.15) {
        const next = movedTo(pieces[chosen], spot.x + along[0] * far, spot.y + along[1] * far, state.area) as Piece
        const now = footprint(next)
        if (Math.hypot(now.x - spot.x, now.y - spot.y) < 0.01) break
        if (canStand(next, others(), state.area, roomsNow)) {
          put(next)
          break
        }
      }
      request()
    }
    node.addEventListener("pointerdown", down)
    node.addEventListener("pointermove", move)
    node.addEventListener("pointerup", up)
    node.addEventListener("pointercancel", up)
    node.addEventListener("touchstart", touch, { passive: false })
    node.addEventListener("keydown", press)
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
      node.removeEventListener("touchstart", touch)
      node.removeEventListener("keydown", press)
      engine.current = null
    }
  }, [meter, movable, number, zalName])

  useEffect(() => {
    if (Number.isFinite(area) && area > 0) engine.current?.show(area, fit ?? area, known)
  }, [area, fit, known, lang, movable])

  return (
    <figure className={cn("relative overflow-hidden rounded-xl bg-stage", className)}>
      {caption ? (
        <figcaption className="pointer-events-none absolute top-4 left-5 z-10" aria-live="polite">
          {caption}
        </figcaption>
      ) : null}
      <canvas
        ref={canvas}
        role={movable ? "application" : "img"}
        tabIndex={movable ? 0 : undefined}
        aria-label={tr(
          `${number(area)} m² пәтердің 3D көрінісі: ортасында залы, кілемі мен дастарқаны бар`,
          `3D-вид квартиры ${number(area)} m²: зал с ковром и дастарханом`,
          `3D view of a ${number(area)} m² flat with a carpeted living room and a low tea table`
        )}
        className={cn(
          "block h-80 w-full cursor-grab touch-pan-y active:cursor-grabbing",
          movable && "outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset",
          canvasClassName
        )}
      />
      {Number.isFinite(area) && area > 0 ? (
        <span className="pointer-events-none absolute bottom-3 left-5 rounded-sm bg-card px-3 py-1 text-sm font-semibold text-foreground">
          {movable ? tr("Жиһазды жылжытыңыз", "Двигайте мебель", "Move the furniture") : rooms}
        </span>
      ) : null}
      {controls ? (
        <div className="absolute top-3 right-3 flex gap-1.5" data-print="hide">
          <Button
            variant="secondary"
            size="icon"
            className="bg-card"
            aria-label={tr("Солға бұру", "Повернуть влево", "Turn left")}
            onClick={() => engine.current?.turn(-1)}
          >
            <RotateCcwIcon />
          </Button>
          <Button
            variant="secondary"
            size="icon"
            className="bg-card"
            aria-label={tr("Оңға бұру", "Повернуть вправо", "Turn right")}
            onClick={() => engine.current?.turn(1)}
          >
            <RotateCwIcon />
          </Button>
        </div>
      ) : null}
      {movable ? (
        <div className="absolute right-3 bottom-3 flex flex-wrap justify-end gap-1.5" data-print="hide">
          {hand.moved ? (
            <Button variant="secondary" className="h-11 bg-card" onClick={() => engine.current?.reset()}>
              <RefreshCwIcon data-icon="inline-start" />
              {tr("Бастапқы орны", "Как было", "Put back")}
            </Button>
          ) : null}
          {hand.chosen ? (
            <Button className="h-11" onClick={() => engine.current?.turnPiece()}>
              <RotateCwIcon data-icon="inline-start" />
              {tr("Жиһазды бұру", "Повернуть мебель", "Turn the piece")}
            </Button>
          ) : null}
          {/* For the keyboard: the mouse and the finger take a piece directly. */}
          <Button
            variant="secondary"
            className="sr-only h-11 focus-visible:not-sr-only"
            onClick={() => {
              engine.current?.nextPiece()
              canvas.current?.focus()
            }}
          >
            {tr("Келесі жиһазды таңдау", "Выбрать следующий предмет", "Choose the next piece")}
          </Button>
        </div>
      ) : null}
    </figure>
  )
}
