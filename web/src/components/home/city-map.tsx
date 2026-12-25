import data from "@/core/astana-points.json"

const points = data.points as [lon: number, lat: number, status: string][]
const lons = points.map(([lon]) => lon)
const lats = points.map(([, lat]) => lat)
const box = {
  west: Math.min(...lons),
  east: Math.max(...lons),
  south: Math.min(...lats),
  north: Math.max(...lats),
}
// At Astana's latitude a degree of longitude is 0.63 of a degree of latitude.
const WIDTH = 100
const HEIGHT = (WIDTH * (box.north - box.south)) / ((box.east - box.west) * 0.63)
const fill: Record<string, string> = {
  completed: "var(--chart-1)",
  building: "var(--chart-2)",
}

export const astanaCatalogue = {
  total: data.total,
  collectedAt: data.collectedAt,
}

/** Every development on sale in Astana at its real place in the city. */
export function CityDots({ className }: { className?: string }) {
  return (
    <svg
      viewBox={`-3 -3 ${WIDTH + 6} ${HEIGHT + 6}`}
      preserveAspectRatio="xMaxYMid meet"
      className={className}
      aria-hidden
      focusable="false"
    >
      {points.map(([lon, lat, status], index) => (
        <circle
          key={index}
          cx={((lon - box.west) / (box.east - box.west)) * WIDTH}
          cy={((box.north - lat) / (box.north - box.south)) * HEIGHT}
          r={1.5}
          fill={fill[status] ?? "var(--chart-4)"}
          fillOpacity={0.85}
        />
      ))}
    </svg>
  )
}
