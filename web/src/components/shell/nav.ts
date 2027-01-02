import { OTHERS } from "@/core/compare.js"
import { developerPage, PROMOTED } from "@/core/hub.js"

export type NavItem = { to: string; label: [string, string, string]; hint: [string, string, string] }
export const TOOLS: NavItem[] = [
  {
    to: "/matcher",
    label: ["Ипотека іріктеу", "Подбор ипотеки", "Mortgage matcher"],
    hint: ["Қай бағдарлама сізге сәйкес және неге", "Какая программа подходит и почему", "Which programme fits you and why"],
  },
  {
    to: "/budget",
    label: ["Ипотека калькуляторы", "Ипотечный калькулятор", "Mortgage calculator"],
    hint: ["Айлық төлем және жалпы сома", "Платёж в месяц и общая сумма", "Monthly payment and total"],
  },
  {
    to: "/savings",
    label: ["Жинақ", "Накопления", "Savings"],
    hint: ["Банк депозитімен жарнаға жинау", "Накопить на взнос на депозите", "Save for a deposit at a bank"],
  },
  {
    to: "/rent",
    label: ["Жалдау ма, ипотека ма", "Аренда или ипотека", "Rent or mortgage"],
    hint: ["Соңында қайсысында көбірек қалады", "Где в итоге останется больше", "Which one leaves you with more"],
  },
]
export const MARKET: NavItem[] = [
  {
    to: "/homes",
    label: ["Төлемге сай үйлер", "Дома под ваш платёж", "Homes for your payment"],
    hint: ["Айлық төлеміңізге келетін кешендер", "Комплексы, которые вам по силам", "Developments within your reach"],
  },
  {
    to: "/astana-map",
    label: ["Астана картасы", "Карта Астаны", "Astana map"],
    hint: ["Сатылымдағы жаңа үйлер картада", "Новостройки в продаже на карте", "New homes on sale on a map"],
  },
  {
    to: "/listings",
    label: ["Баспана іздеу", "Поиск жилья", "Find a home"],
    hint: ["Жаңа кешендер мен пәтерлер", "Новые комплексы и квартиры", "New developments and flats"],
  },
  {
    to: "/prices",
    label: ["Қала бағалары", "Цены по городам", "City prices"],
    hint: ["20 қаладағы м² бағасы", "Цена м² в 20 городах", "Price per m² in 20 cities"],
  },
]
export const COMPANIES: NavItem[] = [
  {
    to: "/gbg",
    label: ["GBG компаниясы", "Компания GBG", "GBG company"],
    hint: ["Кешендері мен ұсыныстары", "Комплексы и предложения", "Developments and offers"],
  },
  {
    to: "/developers",
    label: ["Барлық компаниялар", "Все застройщики", "All developers"],
    hint: ["Астанадағы компаниялар мен үйлері", "Компании Астаны и их дома", "Astana companies and their homes"],
  },
  {
    to: "/nak",
    label: ["NAK компаниясы", "Компания NAK", "NAK company"],
    hint: ["Салынып жатқан және дайын үйлер", "Строящиеся и готовые дома", "Homes under construction and ready"],
  },
  {
    to: "/compare",
    label: ["Пәтерлерді салыстыру", "Сравнение квартир", "Compare flats"],
    hint: ["7 компанияның пәтерлері қатар", "Квартиры 7 компаний рядом", "Flats of 7 companies side by side"],
  },
]
/** The companies of the comparison, each with its own page: GBG first. The rest are behind "All developers". */
export const DEVELOPERS = [PROMOTED, ...OTHERS].map((name) => ({
  name,
  label: name === PROMOTED ? "GBG" : name,
  to: developerPage(name) as string,
}))
/** What the companies menu holds besides the companies themselves. */
export const COMPANY_TOOLS = COMPANIES.filter((item) => !DEVELOPERS.some((company) => company.to === item.to))
export const HOME: NavItem = { to: "/", label: ["Басты бет", "Главная", "Home"], hint: ["", "", ""] }
