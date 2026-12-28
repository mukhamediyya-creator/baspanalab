import {
  BarChart3Icon,
  Building2Icon,
  CalculatorIcon,
  HouseIcon,
  KeyRoundIcon,
  MapIcon,
  PiggyBankIcon,
  ScaleIcon,
  SearchIcon,
  SlidersHorizontalIcon,
  type LucideIcon,
} from "lucide-react"

export type NavItem = { to: string; icon: LucideIcon; label: [string, string, string]; hint: [string, string, string] }
export const TOOLS: NavItem[] = [
  {
    to: "/matcher",
    icon: SlidersHorizontalIcon,
    label: ["Ипотека іріктеу", "Подбор ипотеки", "Mortgage matcher"],
    hint: ["Қай бағдарлама сізге сәйкес және неге", "Какая программа подходит и почему", "Which programme fits you and why"],
  },
  {
    to: "/budget",
    icon: CalculatorIcon,
    label: ["Ипотека калькуляторы", "Ипотечный калькулятор", "Mortgage calculator"],
    hint: ["Айлық төлем және жалпы сома", "Платёж в месяц и общая сумма", "Monthly payment and total"],
  },
  {
    to: "/savings",
    icon: PiggyBankIcon,
    label: ["Жинақ", "Накопления", "Savings"],
    hint: ["Банк депозитімен жарнаға жинау", "Накопить на взнос на депозите", "Save for a deposit at a bank"],
  },
  {
    to: "/rent",
    icon: KeyRoundIcon,
    label: ["Жалдау ма, ипотека ма", "Аренда или ипотека", "Rent or mortgage"],
    hint: ["Екеуінің шығыны мен таза капиталы", "Расходы и чистый капитал", "Costs and net worth of both"],
  },
]
export const MARKET: NavItem[] = [
  {
    to: "/astana-map",
    icon: MapIcon,
    label: ["Астана картасы", "Карта Астаны", "Astana map"],
    hint: ["Сатылымдағы жаңа үйлер картада", "Новостройки в продаже на карте", "New homes on sale on a map"],
  },
  {
    to: "/listings",
    icon: SearchIcon,
    label: ["Баспана іздеу", "Поиск жилья", "Find a home"],
    hint: ["Жаңа кешендер мен пәтерлер", "Новые комплексы и квартиры", "New developments and flats"],
  },
  {
    to: "/prices",
    icon: BarChart3Icon,
    label: ["Қала бағалары", "Цены по городам", "City prices"],
    hint: ["20 қаладағы м² бағасы", "Цена м² в 20 городах", "Price per m² in 20 cities"],
  },
]
export const COMPANIES: NavItem[] = [
  {
    to: "/gbg",
    icon: Building2Icon,
    label: ["GBG компаниясы", "Компания GBG", "GBG company"],
    hint: ["Кешендері мен ұсыныстары", "Комплексы и предложения", "Developments and offers"],
  },
  {
    to: "/nak",
    icon: Building2Icon,
    label: ["NAK компаниясы", "Компания NAK", "NAK company"],
    hint: ["Салынып жатқан және дайын үйлер", "Строящиеся и готовые дома", "Homes under construction and ready"],
  },
  {
    to: "/compare",
    icon: ScaleIcon,
    label: ["Кешендерді салыстыру", "Сравнение комплексов", "Compare developments"],
    hint: ["GBG мен NAK кешендері қатар", "Комплексы GBG и NAK рядом", "GBG and NAK side by side"],
  },
]
export const HOME: NavItem = { to: "/", icon: HouseIcon, label: ["Басты бет", "Главная", "Home"], hint: ["", "", ""] }
