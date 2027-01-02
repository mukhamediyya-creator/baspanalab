import { ChevronLeftIcon, ChevronRightIcon, XIcon } from "@/components/icons"
import { useRef, useState } from "react"
import { CloseLabel } from "@/components/shared/close-label"
import { SectionTitle } from "@/components/shared/page"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

type Text = [kk: string, ru: string, en: string]
type Zone = "facade" | "yard" | "lobby" | "flat"

const ZONES: Record<Zone, Text> = {
  facade: ["Қасбеті", "Фасад", "Exterior"],
  yard: ["Аула", "Двор", "Courtyard"],
  lobby: ["Холл", "Холл", "Lobby"],
  flat: ["Пәтер дизайны", "Дизайн квартиры", "Flat design"],
}

/** Renders GBG handed over on 30.12.2026 (MURAGER on 2.1.2027), kept in public/renders: how many of each, and what they show. */
const RENDERS: Record<string, Partial<Record<Zone, { count: number; text: Text }>>> = {
  ozat: {
    facade: {
      count: 5,
      text: [
        "Бес қабатты үй, бұрышында дүкен мен кафеге арналған блок бар.",
        "Пятиэтажный дом, на углу блок для магазинов и кафе.",
        "A five-storey building with a corner block for shops and cafés.",
      ],
    },
    yard: {
      count: 6,
      text: [
        "Балалар алаңы, мини-футбол алаңы, воркаут аймағы және көлік тұрағы.",
        "Детская площадка, мини-футбольное поле, воркаут-зона и парковка.",
        "Playground, mini football pitch, workout area and parking.",
      ],
    },
    lobby: {
      count: 6,
      text: [
        "Кіреберіс холл, лифт және балалар арбасына арналған бөлме.",
        "Входной холл, лифт и колясочная.",
        "Entrance hall, lift and pram room.",
      ],
    },
  },
  kokjiek: {
    facade: {
      count: 6,
      text: [
        "Қасбеттің күндізгі және кешкі көрінісі.",
        "Фасад днём и с вечерней подсветкой.",
        "The facade by day and with evening lighting.",
      ],
    },
    yard: {
      count: 6,
      text: [
        "Баскетбол алаңы, ағаш балалар алаңы, тренажерлер және гүлзарлар.",
        "Баскетбольная площадка, деревянный детский городок, тренажёры и цветники.",
        "Basketball court, timber playground, outdoor gym and flower beds.",
      ],
    },
    lobby: {
      count: 6,
      text: [
        "Кіреберіс холл, көтергіш платформа, екі лифт және балалар арбасына арналған бөлме.",
        "Входной холл, подъёмная платформа, два лифта и колясочная.",
        "Entrance hall, platform lift, two lifts and a pram room.",
      ],
    },
    flat: {
      count: 6,
      text: [
        "1 және 2 бөлмелі пәтер дизайнының үлгісі. Пәтер қара әрлеумен тапсырылады, жиһаз бен жөндеу тек мысал ретінде көрсетілген.",
        "Пример дизайна 1- и 2-комнатной квартиры. Квартиры сдаются в черновой отделке, ремонт и мебель показаны только для примера.",
        "A sample design for 1- and 2-room flats. Flats are handed over with a rough finish: the furnishing is only an example.",
      ],
    },
  },
  murager: {
    facade: {
      count: 7,
      text: [
        "Бес қабатты үйлер күндіз, кешке және қыста.",
        "Пятиэтажные дома днём, вечером и зимой.",
        "Five-storey buildings by day, in the evening and in winter.",
      ],
    },
    yard: {
      count: 1,
      text: [
        "Жоғарыдан көрінісі: үйлер ауланы қоршап тұр, ішінде балалар және спорт алаңдары бар.",
        "Вид сверху: дома окружают двор с детскими и спортивной площадками.",
        "From above: the buildings enclose a courtyard with playgrounds and a sports pitch.",
      ],
    },
  },
  "shyrai-residence": {
    facade: {
      count: 6,
      text: [
        "Аркалы терезелері бар тоғыз қабатты үйлер және іргесіндегі бизнес-орталық.",
        "Девятиэтажные дома с арочными окнами и бизнес-центр рядом.",
        "Nine-storey buildings with arched windows and a business centre next door.",
      ],
    },
    yard: {
      count: 6,
      text: [
        "Баскетбол алаңы, воркаут аймағы, балалар алаңдары және BBQ беседкасы.",
        "Баскетбольная площадка, воркаут-зона, детские площадки и беседка с BBQ.",
        "Basketball court, workout zone, playgrounds and a BBQ pavilion.",
      ],
    },
    lobby: {
      count: 6,
      text: [
        "Отыратын орны бар кең холл, пошта жәшіктері және балалар арбасына арналған орын.",
        "Просторный холл с местами для отдыха, почтовыми ящиками и колясочной.",
        "A spacious lobby with seating, mailboxes and a place for prams.",
      ],
    },
  },
}

const file = (slug: string, zone: Zone, number: number, width: 800 | 1600) => `/renders/${slug}/${zone}-${number}-${width}.webp`

/** The first exterior view, for the top of the page and the card. Another view can be asked for by its number. */
export const coverOf = (slug: string, view = 1) =>
  RENDERS[slug] ? { small: file(slug, "facade", view, 800), large: file(slug, "facade", view, 1600) } : null

/** The development walked from the street to the flat: one zone at a time, each picture opens full size. */
export function Renders({ slug, name }: { slug: string; name: string }) {
  const { tr } = useI18n()
  const [zone, setZone] = useState<Zone>("facade")
  const [open, setOpen] = useState(0)
  const touch = useRef(0)
  const zones = RENDERS[slug]
  const current = zones?.[zone]
  if (!zones || !current) return null

  const { count, text } = current
  const zoneName = tr(...ZONES[zone])
  const move = (step: number) => setOpen((number) => ((number - 1 + step + count) % count) + 1)

  return (
    <section className="flex flex-col gap-5 pt-16">
      <SectionTitle title={tr("Кешен қандай болады", "Как будет выглядеть комплекс", "What it will look like")} />
      <ToggleGroup
        type="single"
        variant="outline"
        size="lg"
        spacing={1}
        value={zone}
        onValueChange={(next) => next && setZone(next as Zone)}
        className="flex-wrap"
        aria-label={tr("Нені көрсету керек", "Что показать", "What to show")}
      >
        {(Object.keys(zones) as Zone[]).map((id) => (
          <ToggleGroupItem key={id} value={id} className="h-11">
            {tr(...ZONES[id])}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <p className="max-w-2xl text-muted-foreground">{tr(...text)}</p>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {Array.from({ length: count }, (_, index) => index + 1).map((number) => (
          <li
            key={`${zone}-${number}`}
            className={cn(
              "relative aspect-[3/2]",
              count === 1
                ? "col-span-2 lg:col-span-3 lg:aspect-[2/1]"
                : [
                    number === 1 && "col-span-2 lg:row-span-2 lg:aspect-auto",
                    // The last picture closes the row, whatever is left of it: on a phone and on a wide screen.
                    number === count && (count % 2 ? "" : "col-span-2"),
                    number === count && ["lg:col-span-1", "lg:col-span-3 lg:aspect-[5/2]", "lg:col-span-2 lg:aspect-auto"][count % 3],
                  ]
            )}
          >
            <button
              type="button"
              onClick={() => setOpen(number)}
              className="absolute inset-0 cursor-zoom-in overflow-hidden rounded-3xl bg-stage outline-none focus-visible:ring-3 focus-visible:ring-ring"
              aria-label={tr(
                `${zoneName}, ${number}-сурет: үлкейту`,
                `${zoneName}, изображение ${number}: увеличить`,
                `${zoneName}, picture ${number}: enlarge`
              )}
            >
              <img
                src={file(slug, zone, number, 800)}
                srcSet={`${file(slug, zone, number, 800)} 800w, ${file(slug, zone, number, 1600)} 1600w`}
                sizes={number === 1 ? "(min-width: 1024px) 800px, 100vw" : "(min-width: 1024px) 400px, 50vw"}
                alt=""
                loading="lazy"
                decoding="async"
                // A picture cut into a wide strip keeps the ground, not the sky.
                className={cn("size-full object-cover", number === count && count % 3 === 1 && "lg:object-[50%_80%]")}
              />
            </button>
          </li>
        ))}
      </ul>
      <p className="max-w-2xl text-sm text-muted-foreground">
        {tr(
          "Бұл GBG берген жоба көріністері. Дайын үй сәл өзгеше болуы мүмкін.",
          "Это визуализации проекта от GBG. Готовый дом может немного отличаться.",
          "These are project visualisations from GBG. The finished building may differ slightly."
        )}
      </p>

      <Dialog open={open > 0} onOpenChange={(next) => !next && setOpen(0)}>
        <DialogContent
          showCloseButton={false}
          className="max-w-[calc(100%-1rem)] gap-3 p-3 sm:max-w-[min(calc(100%-3rem),76rem)] sm:p-4"
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") move(-1)
            if (event.key === "ArrowRight") move(1)
          }}
        >
          {open > 0 ? (
            <img
              src={file(slug, zone, open, 1600)}
              alt={`${name}, ${zoneName}, ${open}`}
              className="mx-auto max-h-[calc(100dvh-9rem)] max-w-full rounded-3xl"
              onTouchStart={(event) => (touch.current = event.touches[0].clientX)}
              onTouchEnd={(event) => {
                const distance = event.changedTouches[0].clientX - touch.current
                if (Math.abs(distance) > 50) move(distance > 0 ? -1 : 1)
              }}
            />
          ) : null}
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 pl-2">
              <DialogTitle className="truncate">
                {name}, {zoneName.toLowerCase()}
              </DialogTitle>
              <DialogDescription className="tabular-nums" aria-live="polite">
                {open} / {count}
              </DialogDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" size="icon" className="size-11" onClick={() => move(-1)}>
                <ChevronLeftIcon className="size-5" />
                <span className="sr-only">{tr("Алдыңғы сурет", "Предыдущее изображение", "Previous picture")}</span>
              </Button>
              <Button variant="secondary" size="icon" className="size-11" onClick={() => move(1)}>
                <ChevronRightIcon className="size-5" />
                <span className="sr-only">{tr("Келесі сурет", "Следующее изображение", "Next picture")}</span>
              </Button>
              <DialogClose asChild>
                <Button variant="secondary" size="icon" className="size-11">
                  <XIcon className="size-5" />
                  <span className="sr-only">
                    <CloseLabel />
                  </span>
                </Button>
              </DialogClose>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  )
}
