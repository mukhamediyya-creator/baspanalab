/** The sun of our mark, drawn in thin lines: behind the house on the home page and in the corner of every page top. */
export function Sun({ className }: { className?: string }) {
  const rays = Array.from({ length: 24 }, (_, index) => (index * Math.PI) / 12)
  return (
    <svg viewBox="-100 -100 200 200" className={className} fill="none" stroke="#fff3da" strokeLinecap="round" aria-hidden focusable="false">
      <circle r="52" strokeWidth="1.1" />
      <circle r="66" strokeWidth="0.7" />
      <path d="M-50 -14Q0 -26 50 -14M-50 16Q0 4 50 16M-15 -50V50M15 -50V50" strokeWidth="0.7" />
      {rays.map((angle, index) => {
        const end = index % 2 ? 84 : 98
        return (
          <path
            key={index}
            strokeWidth="0.9"
            d={`M${Math.cos(angle) * 72} ${Math.sin(angle) * 72}L${Math.cos(angle) * end} ${Math.sin(angle) * end}`}
          />
        )
      })}
    </svg>
  )
}
