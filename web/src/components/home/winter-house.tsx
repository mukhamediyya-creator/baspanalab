import { houseDecor, isWinter, snowflakes } from "@/core/winter.js"
import { useI18n } from "@/lib/i18n"

const winter = isWinter()
const decor = winter ? houseDecor() : ""

export function House() {
  const { tr } = useI18n()
  return (
    <div className="house relative mx-auto aspect-square w-full max-w-md lg:max-w-lg">
      <img
        src={winter ? "/winter-house.webp" : "/dashboard-home.webp"}
        width="1050"
        height="1050"
        fetchPriority="high"
        className="size-full"
        alt={
          winter
            ? tr(
                "Қар басқан заманауи үйдің 3D суреті",
                "3D-иллюстрация заснеженного современного дома",
                "3D illustration of a snow-covered modern home"
              )
            : tr(
                "Жасыл шатырлы заманауи үйдің 3D суреті",
                "3D-иллюстрация современного дома с зелёной крышей",
                "3D illustration of a modern home with a green roof"
              )
        }
      />
      {/* Our own static drawing, no outside data goes into it. */}
      {winter ? <div className="pointer-events-none absolute inset-0" aria-hidden dangerouslySetInnerHTML={{ __html: decor }} /> : null}
    </div>
  )
}

export function Snow() {
  if (!winter) return null
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {snowflakes.map((flake, index) => (
        <i
          key={index}
          className="snowflake"
          style={
            {
              left: flake.left,
              width: flake.size,
              height: flake.size,
              opacity: flake.opacity,
              animationDuration: flake.duration,
              animationDelay: flake.delay,
              "--drift": flake.drift,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  )
}
