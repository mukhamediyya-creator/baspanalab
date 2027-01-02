import { calculate, easiest, LOANS } from "@/core/gbg-loans.js"
import { createStore } from "@/lib/store"

type Text = [kk: string, ru: string, en: string]
export type City = "astana" | "shymkent"
export type Kind = keyof typeof LOANS
/** A size of flat GBG sells here, with its lowest published price per m². */
export type Flat = { rooms: number; least: number; most: number; perMetre: number }
export type Loan = {
  rate: number
  share: number
  limit: Record<City, number>
  years: [least: number, most: number]
  usual: number
  open?: boolean
}
export type Result = {
  first: number
  firstYears: number
  second: number
  laterYears: number
  own: number
  needed: number
  credit: number
  years: number
  overpaid: number | null
  total: number | null
}
export const loanOf = (kind: Kind) => LOANS[kind] as unknown as Loan
export const work = (input: { price: number; own: number; years: number; kind: Kind; city: City }) => calculate(input) as Result
export const suggest = (price: number, kinds: Kind[], city: City) => easiest(price, kinds, city) as Kind

/** What the visitor typed stays while they compare the developments. null means "not touched yet": the page fills it in. */
export const loanStore = createStore<{ price: number | null; own: number | null; years: number | null; kind: Kind | null }>({
  price: null,
  own: null,
  years: null,
  kind: null,
})

export const PROGRAMMES: { kind: Kind; program: string; name: Text; who: Text }[] = [
  {
    kind: "standard",
    program: "nauryz",
    name: ["Наурыз", "Наурыз", "Nauryz"],
    who: [
      "Соңғы 5 жылда үйі болмаған Қазақстан азаматтары мен қандастарға.",
      "Для граждан Казахстана и кандасов без жилья за последние 5 лет.",
      "For citizens and kandas who have owned no home in the last 5 years.",
    ],
  },
  {
    kind: "social",
    program: "nauryz",
    name: ["Наурыз, әлеуметтік санат", "Наурыз, соцкатегория", "Nauryz, social category"],
    who: [
      "Тұрғын үй кезегінде тұрған, әлеуметтік осал санаттағы адамдарға.",
      "Для тех, кто стоит в очереди на жильё как социально уязвимая категория.",
      "For people on the housing register in a socially vulnerable category.",
    ],
  },
  {
    kind: "svoi30",
    program: "svoi-dom-3070",
    name: ["Свой дом 30/70", "Свой дом 30/70", "Svoi dom 30/70"],
    who: [
      "Кез келген адамға, үйі болса да. 30% өзіңіз саласыз, банк пен GBG 10%-дан қосады.",
      "Для всех, даже если жильё уже есть. 30% вносите вы, ещё по 10% добавляют банк и GBG.",
      "For anyone, even those who already own a home. You pay 30%; the bank and GBG add 10% each.",
    ],
  },
  {
    kind: "svoi50",
    program: "svoi-dom-5050",
    name: ["Свой дом 50/50", "Свой дом 50/50", "Svoi dom 50/50"],
    who: [
      "Кез келген адамға, үйі болса да. Бағаның жартысын бірден саласыз.",
      "Для всех, даже если жильё уже есть. Половину цены вносите сразу.",
      "For anyone, even those who already own a home. Half of the price is paid up front.",
    ],
  },
  {
    kind: "askeri",
    program: "nauryz-askeri",
    name: ["Наурыз Әскери", "Наурыз Әскери", "Nauryz Askeri"],
    who: [
      "Тұрғын үй төлемін алатын әскери қызметшілерге. Мұнда 20% жарнамен есептелген.",
      "Для военнослужащих, которые получают жилищные выплаты. Здесь посчитано со взносом от 20%.",
      "For military personnel who receive housing payments. Worked out here with a deposit from 20%.",
    ],
  },
]
