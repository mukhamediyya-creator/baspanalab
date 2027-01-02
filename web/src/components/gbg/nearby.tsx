import { MapPinIcon } from "@/components/icons"
import { SectionTitle } from "@/components/shared/page"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"

type Text = [kk: string, ru: string, en: string]
type Kind = "stop" | "train" | "school" | "nursery" | "university" | "shop" | "park" | "clinic"
/** `metres` is measured along the streets. The page shows distance only: minutes without saying "on foot" or "by car" would mislead. */
type Place = { kind: Kind; name: Text; note?: Text; metres: number }

const STOP: Text = ["Автобус аялдамасы", "Автобусная остановка", "Bus stop"]
const PRIVATE: Text = ["Жеке мектеп", "Частная школа", "Private school"]

/** Checked on 30.12.2026. `point` is the pin GBG puts on its own page; places are confirmed on OpenStreetMap
 *  or Yandex Maps, routes are measured along OpenStreetMap streets. METRO by KÖKJIEK is left out: the chain is
 *  leaving Kazakhstan. Sources of the notes: school 100 astana.gov.kz, LRT inform.kz and airpress.kz,
 *  the park azattyq-ruhy.kz, school 135 kazpravda.kz. */
const NEARBY: Record<string, { point: [lat: number, lng: number]; lead: Text; places: Place[] }> = {
  ozat: {
    point: [51.148701, 71.34074],
    lead: [
      "Жаңа №100 мектеп 800 м жерде, екі университет 5 км ішінде.",
      "Новая школа №100 в 800 м, два университета в пределах 5 км.",
      "The new school No. 100 is 800 m away, with two universities within 5 km.",
    ],
    places: [
      { kind: "stop", name: STOP, metres: 450 },
      {
        kind: "school",
        name: ["№100 жалпы білім беретін мектеп", "Общеобразовательная школа №100", "School No. 100"],
        note: [
          "2025 жылы ашылған, 2000 орын, STEM-зертханалар, 4 спортзал",
          "Открыта в 2025 году, 2000 мест, STEM-лаборатории, 4 спортзала",
          "Opened in 2025, 2,000 places, STEM labs, 4 gyms",
        ],
        metres: 800,
      },
      { kind: "shop", name: ["Greenwich супермаркеті", "Супермаркет Greenwich", "Greenwich supermarket"], metres: 1060 },
      {
        kind: "school",
        name: ["Қ. Мұхамедханов атындағы №90 мектеп-гимназия", "Школа-гимназия №90 им. К. Мухамедханова", "School-gymnasium No. 90"],
        metres: 1580,
      },
      { kind: "nursery", name: ["«Кенгуренок» балабақшасы", "Детский сад «Кенгуренок»", "Kengurenok nursery"], metres: 2550 },
      { kind: "nursery", name: ["№70 «Құлыншақ» балабақшасы", "Ясли-сад №70 «Құлыншақ»", "Nursery No. 70"], metres: 3260 },
      {
        kind: "university",
        name: [
          "М. Нәрікбаев атындағы университет (MNU)",
          "Университет им. М. Нарикбаева (MNU, бывший КазГЮУ)",
          "Maqsut Narikbayev University",
        ],
        metres: 3810,
      },
      {
        kind: "university",
        name: [
          "Қ. Құлажанов атындағы Қазақ технология және бизнес университеті",
          "Казахский университет технологии и бизнеса им. К. Кулажанова",
          "Kazakh University of Technology and Business",
        ],
        metres: 4300,
      },
    ],
  },
  kokjiek: {
    point: [51.126896, 71.540195],
    lead: [
      "LRT станциясы мен «Нұрлы Жол» вокзалы 3 км ішінде: әуежайға кептеліссіз жетесіз.",
      "Станция LRT и вокзал «Нурлы Жол» в пределах 3 км: до аэропорта без пробок.",
      "The LRT and Nurly Zhol railway station are within 3 km, so you reach the airport without traffic.",
    ],
    places: [
      { kind: "stop", name: STOP, metres: 380 },
      {
        kind: "school",
        name: ["Zerdeli International School", "Zerdeli International School", "Zerdeli International School"],
        metres: 1820,
      },
      { kind: "school", name: ["№112 орта мектеп", "Средняя школа №112", "School No. 112"], metres: 2150 },
      { kind: "shop", name: ["Jibek Joly сауда орталығы", "ТРЦ Jibek Joly", "Jibek Joly mall"], metres: 2420 },
      {
        kind: "train",
        name: ["«Нұрлы Жол» вокзалы мен LRT станциясы", "Вокзал и станция LRT «Нурлы Жол»", "Nurly Zhol railway and LRT station"],
        note: [
          "Әуежайға LRT-мен шамамен 40 минут, жол жүру 200 ₸",
          "До аэропорта на LRT около 40 минут, проезд 200 ₸",
          "About 40 minutes to the airport by LRT, 200 ₸ a ride",
        ],
        metres: 2820,
      },
      {
        kind: "school",
        name: ["А. Байтұрсынұлы атындағы Binom School", "Binom School им. А. Байтурсынулы", "Binom School"],
        metres: 3340,
      },
      {
        kind: "clinic",
        name: [
          "№2 көпбейінді қалалық балалар ауруханасы",
          "Многопрофильная городская детская больница №2",
          "City Children’s Hospital No. 2",
        ],
        metres: 4650,
      },
      { kind: "nursery", name: ["«Дария» балабақшасы", "Детский сад «Дария»", "Dariya nursery"], metres: 4890 },
    ],
  },
  "shyrai-residence": {
    point: [42.395945, 69.61769],
    lead: [
      "Үлкен саябақ, екі мектеп пен дүкен 1 км ішінде.",
      "Большой парк, две школы и магазин в пределах 1 км.",
      "A large park, two schools and a shop are all within 1 km.",
    ],
    places: [
      { kind: "shop", name: ["«Жаңалық» супермаркеті", "Супермаркет «Жаңалық»", "Zhanalyk supermarket"], metres: 570 },
      { kind: "school", name: ["Seitzhan School", "Seitzhan School", "Seitzhan School"], note: PRIVATE, metres: 670 },
      { kind: "school", name: ["City School", "City School", "City School"], note: PRIVATE, metres: 790 },
      {
        kind: "park",
        name: ["Shymkent City саябағы", "Парк Shymkent City", "Shymkent City park"],
        note: ["4,2 гектар, 2026 жылы ашылған", "4,2 гектара, открыт в 2026 году", "4.2 hectares, opened in 2026"],
        metres: 990,
      },
      { kind: "nursery", name: ["№42 балабақша", "Детский сад №42", "Nursery No. 42"], metres: 1170 },
      {
        kind: "school",
        name: ["№135 жалпы орта білім беретін мектеп", "Общеобразовательная школа №135", "School No. 135"],
        note: ["1200 орын", "1200 мест", "1,200 places"],
        metres: 2050,
      },
      { kind: "school", name: ["№89 мектеп-лицей", "Школа-лицей №89", "School-lyceum No. 89"], metres: 2220 },
      { kind: "park", name: ["Шымкент хайуанаттар бағы", "Шымкентский зоопарк", "Shymkent Zoo"], metres: 3190 },
      {
        kind: "school",
        name: [
          "Назарбаев Зияткерлік мектебі (физика-математика)",
          "Назарбаев Интеллектуальная школа (физико-математическая)",
          "Nazarbayev Intellectual School (physics and maths)",
        ],
        metres: 3920,
      },
      { kind: "clinic", name: ["№10 қалалық емхана", "Городская поликлиника №10", "City Polyclinic No. 10"], metres: 4050 },
    ],
  },
}

/** The one sentence about the location, for the card. */
export const nearbyLead = (slug: string) => NEARBY[slug]?.lead

/** What is around a development, nearest first. */
export function Nearby({ slug }: { slug: string }) {
  const { tr, lang } = useI18n()
  const nearby = NEARBY[slug]
  if (!nearby) return null
  const { point, lead, places } = nearby
  const distance = (metres: number) =>
    metres < 1000
      ? tr(`${metres} м`, `${metres} м`, `${metres} m`)
      : `${(metres / 1000).toLocaleString(lang === "en" ? "en" : "ru", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${tr("км", "км", "km")}`
  const rows = [...places].sort((a, b) => a.metres - b.metres)

  return (
    <section className="flex flex-col gap-5 pt-16">
      <SectionTitle title={tr("Айналасында не бар", "Что рядом", "What is nearby")} />
      <p className="max-w-2xl text-lg">{tr(...lead)}</p>
      <ul className="grid gap-x-16 border-t-2 border-foreground lg:grid-cols-2 lg:border-t-0">
        {rows.map(({ name, note, metres }) => (
          <li key={name[2]} className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-4 border-b py-4">
            <p className="text-xl font-bold tracking-tight tabular-nums">{distance(metres)}</p>
            <div>
              <p className="text-lg leading-snug font-semibold">{tr(...name)}</p>
              {note ? <p className="text-muted-foreground">{tr(...note)}</p> : null}
            </div>
          </li>
        ))}
      </ul>
      <Button asChild variant="outline" className="h-11 self-start">
        <a href={`https://www.google.com/maps/search/?api=1&query=${point.join(",")}`} target="_blank" rel="noopener noreferrer">
          <MapPinIcon data-icon="inline-start" />
          {tr("Картадан ашу", "Открыть на карте", "Open on the map")}
        </a>
      </Button>
      <p className="max-w-2xl text-sm text-muted-foreground">
        {tr(
          "Қашықтық көше бойымен шамамен берілген, 30.12.2026 есептелді. Балаңызды қай мектеп қабылдайтынын мектептің өзінен нақтылаңыз. Карта деректері: ",
          "Расстояния по улицам, примерные, посчитаны 30.12.2026. Какая школа примет ребёнка по адресу, уточняйте в самой школе. Данные карты: ",
          "Distances follow the streets and are approximate, measured on 30 Dec 2026. Ask the school itself whether it admits children from this address. Map data: "
        )}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-4 hover:text-foreground"
        >
          © OpenStreetMap
        </a>
      </p>
    </section>
  )
}
