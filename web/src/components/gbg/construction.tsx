import { SectionTitle } from "@/components/shared/page"
import { useI18n } from "@/lib/i18n"

type Text = [kk: string, ru: string, en: string]
/** Files GBG handed over on 30.12.2026, dated by their names. The flat was photographed before any finishing. */
const FRAMES: { file: string; when: Text; what: Text }[] = [
  {
    file: "render",
    when: ["Рендер", "Рендер", "Render"],
    what: ["Жоба бойынша көрінісі", "Как задумано", "As designed"],
  },
  {
    file: "frame",
    when: ["Қыркүйек 2024", "Сентябрь 2024", "September 2024"],
    what: ["Қабаттардың қаңқасы көтеріліп жатыр", "Поднимают каркас этажей", "The frame goes up"],
  },
  {
    file: "facade",
    when: ["Сәуір 2025", "Апрель 2025", "April 2025"],
    what: ["Терезе қойылған, қабырға жылытылған", "Окна стоят, стены утеплены", "Windows in, walls insulated"],
  },
  {
    file: "flat",
    when: ["Сәуір 2025", "Апрель 2025", "April 2025"],
    what: ["Пәтердің іші", "Квартира внутри", "Inside a flat"],
  },
]

/** One GBG building from its render to the site: photographs, not promises. */
export function Construction() {
  const { tr } = useI18n()
  return (
    <section className="pt-16">
      <SectionTitle
        title={tr("GBG қалай салады: рендерден құрылысқа", "Как строит GBG: от рендера до стройки", "How GBG builds: from render to site")}
        description={tr(
          "Мысал ретінде BAILYQ кешені, А. Байтұрсынұлы көшесі, Астана. GBG дерегі бойынша үй 2025 жылдың III тоқсанында тапсырылған.",
          "На примере ЖК BAILYQ, улица А. Байтурсынова, Астана. По данным GBG, дом сдан в III квартале 2025 года.",
          "BAILYQ on Baitursynov Street, Astana, as an example. According to GBG it was commissioned in Q3 2025."
        )}
      />
      <ol className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
        {FRAMES.map(({ file, when, what }) => (
          <li key={file} className="flex w-[75vw] shrink-0 snap-start flex-col gap-3 sm:w-auto">
            <img
              src={`/renders/bailyq/${file}-1200.webp`}
              srcSet={`/renders/bailyq/${file}-600.webp 600w, /renders/bailyq/${file}-1200.webp 1200w`}
              sizes="(min-width: 1024px) 300px, (min-width: 640px) 45vw, 75vw"
              alt={`BAILYQ: ${tr(...what)}`}
              loading="lazy"
              className="aspect-[3/4] w-full rounded-3xl bg-stage object-cover"
            />
            <span className="flex flex-col">
              <span className="font-semibold">{tr(...when)}</span>
              <span className="text-muted-foreground">{tr(...what)}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
