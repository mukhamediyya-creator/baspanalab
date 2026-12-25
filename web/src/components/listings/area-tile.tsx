/** The floor of a flat as a square on one scale for the whole list: one cell is one square metre. */
export function AreaTile({ area, largest }: { area: number; largest: number }) {
  const side = Math.sqrt(area)
  const full = Math.max(side, Math.sqrt(largest))
  const line = full / 80
  // A huge area would only turn the grid into a solid colour.
  const cells = full <= 20 ? Array.from({ length: Math.ceil(side) - 1 }, (_, index) => index + 1) : []
  return (
    <svg viewBox={`0 0 ${full} ${full}`} className="size-20 shrink-0 text-primary sm:size-24" aria-hidden>
      <rect width={full} height={full} rx={full / 12} className="fill-stage" />
      <g transform={`translate(0 ${full - side})`}>
        <rect width={side} height={side} rx={full / 24} fill="currentColor" fillOpacity={0.3} />
        {cells.map((at) => (
          <path key={at} d={`M${at} 0V${side}M0 ${side - at}H${side}`} stroke="currentColor" strokeOpacity={0.45} strokeWidth={line} />
        ))}
        <rect
          x={line}
          y={line}
          width={side - line * 2}
          height={side - line * 2}
          rx={full / 24}
          fill="none"
          stroke="currentColor"
          strokeWidth={line * 2}
        />
      </g>
    </svg>
  )
}
