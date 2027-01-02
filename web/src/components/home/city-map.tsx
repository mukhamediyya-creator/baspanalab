import { FRAME, place } from "@/core/astana-frame.js"
import data from "@/core/astana-points.json"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const points = (data.points as [lon: number, lat: number, status: string][]).map(([lon, lat, status]) => {
  const [x, y] = place(lon, lat)
  return { x, y, status }
})
const fill: Record<string, string> = {
  completed: "var(--chart-1)",
  building: "var(--chart-2)",
}
/** The GBG homes on sale in Astana, where the catalogue has them. The second stands at the edge, so its name goes to the left. */
const OWN = [
  { name: "OZAT", at: place(71.342747, 51.149626), left: false },
  { name: "KÖKJIEK", at: place(71.538853, 51.126218), left: true },
]
const LETTER = 27

export const astanaCatalogue = {
  total: data.total,
  collectedAt: data.collectedAt,
}

/** Every development on sale in Astana at its real place, on a map of the city drawn in our colours (scripts/astana-map.mjs).
 *  A small picture shows the map and the dots only; a big one also names the river, the lake and the GBG homes. */
export function CityMap({ small, className }: { small?: boolean; className?: string }) {
  const { tr } = useI18n()
  const water = { fontSize: 32, fontStyle: "italic", fontWeight: 500, fill: "var(--map-water-name)" } as const
  return (
    <svg
      viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
      preserveAspectRatio="xMidYMid slice"
      className={cn("rounded-lg bg-stage", className)}
      aria-hidden
      focusable="false"
    >
      <image href="/astana-map.svg" width={FRAME.width} height={FRAME.height} />
      {small ? null : (
        <>
          <text x="278" y="122" {...water}>
            {tr("Есіл", "Есиль", "Esil")}
          </text>
          <text x="272" y="600" textAnchor="middle" {...water}>
            {tr("Талдыкөл", "Талдыколь", "Taldykol")}
          </text>
        </>
      )}
      {points.map(({ x, y, status }, index) => (
        <circle
          key={index}
          cx={x}
          cy={y}
          r={small ? 15 : 9.5}
          fill={fill[status] ?? "var(--chart-4)"}
          stroke="var(--card)"
          strokeWidth={small ? 4 : 2.5}
        />
      ))}
      {small
        ? null
        : OWN.map(({ name, at: [x, y], left }) => {
            const width = name.length * LETTER + 30
            return (
              <g key={name} transform={`translate(${x} ${y})`}>
                <rect x={left ? -width - 30 : 30} y="-70" width={width} height="50" rx="10" fill="var(--brand)" />
                <text
                  x={left ? -width / 2 - 30 : 30 + width / 2}
                  y="-33"
                  textAnchor="middle"
                  fontSize="34"
                  fontWeight="700"
                  fill="var(--brand-foreground)"
                >
                  {name}
                </text>
                <path
                  d="M0 0C-8 -14 -26 -28 -26 -46A26 26 0 0 1 26 -46C26 -28 8 -14 0 0Z"
                  fill="var(--brand)"
                  stroke="var(--card)"
                  strokeWidth="4"
                />
                <circle cy="-46" r="9" fill="var(--brand-foreground)" />
              </g>
            )
          })}
    </svg>
  )
}
