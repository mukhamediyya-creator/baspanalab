import { Link } from "react-router"
import { CompanyLogo } from "@/components/shared/company"
import { Button } from "@/components/ui/button"
import { PROMOTED } from "@/core/hub.js"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

/** Renders of the two GBG homes on sale, placed around our mark like poles around a shanyraq. */
const AROUND = [
  ["ozat/facade-1", "top-0 left-1/2 -translate-x-1/2"],
  ["kokjiek/facade-4", "top-1/2 right-0 -translate-y-1/2"],
  ["ozat/yard-2", "bottom-0 left-1/2 -translate-x-1/2"],
  ["kokjiek/flat-1", "top-1/2 left-0 -translate-y-1/2"],
]
/** The last call on the page: one step, to the GBG homes. */
export function Start() {
  const { tr } = useI18n()
  return (
    <section className="sky-panel grid items-center gap-x-12 gap-y-10 overflow-hidden rounded-3xl px-6 py-10 sm:rounded-4xl sm:px-12 sm:py-14 lg:grid-cols-2 lg:px-16">
      <div className="relative mx-auto size-72 sm:size-88" aria-hidden>
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0"
          fill="none"
          stroke="#7a3a12"
          strokeOpacity="0.55"
          strokeWidth="0.5"
          strokeDasharray="1 2"
        >
          <circle cx="50" cy="50" r="35" />
          <path d="M50 15V85M15 50H85" />
        </svg>
        <img src="/favicon.svg" alt="" className="absolute inset-0 m-auto size-18 sm:size-22" />
        {AROUND.map(([file, place]) => (
          <img
            key={file}
            src={`/renders/${file}-800.webp`}
            alt=""
            loading="lazy"
            width="120"
            height="120"
            className={cn("absolute size-24 rounded-full border-4 border-card object-cover shadow-lift sm:size-30", place)}
          />
        ))}
        <CompanyLogo name={PROMOTED} size="sm" className="absolute top-[13%] right-[6%] shadow-lift" />
        {[1, 2, 3].map((rooms, index) => (
          <span
            key={rooms}
            className={cn(
              "absolute rounded-lg bg-card px-3 py-1.5 text-sm font-semibold shadow-lift",
              ["top-[13%] left-[3%]", "bottom-[13%] left-[3%]", "right-[4%] bottom-[13%]"][index]
            )}
          >
            {tr(`${rooms} бөлме`, `${rooms}-комн.`, `${rooms} ${rooms === 1 ? "room" : "rooms"}`)}
          </span>
        ))}
      </div>
      <div className="flex flex-col items-start gap-6">
        <h2 className="text-4xl leading-[1.04] sm:text-6xl">
          {tr("Үйіңізді бүгін іздей бастаңыз", "Начните искать свой дом сегодня", "Start looking for your home today")}
        </h2>
        <p className="max-w-lg text-lg sm:text-xl">
          {tr(
            "GBG-дің Астанадағы екі кешенінде пәтерлер сатылып жатыр. Бағасын, төлемін және суреттерін бірден көресіз.",
            "В двух комплексах GBG в Астане продаются квартиры. Цены, платежи и изображения видно сразу.",
            "Flats are on sale in two GBG developments in Astana. See prices, payments and pictures right away."
          )}
        </p>
        <Button asChild size="lg" className="h-14 px-7 text-lg">
          <Link to="/gbg">{tr("GBG үйлерін көру", "Посмотреть дома GBG", "See GBG homes")}</Link>
        </Button>
      </div>
    </section>
  )
}
