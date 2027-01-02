import { CompanyPage, ContactLink, type Company } from "@/components/company/company-page"
import { CONTACTS } from "@/components/company/contacts"
import { PromotedTop } from "@/components/hub/promoted"
import { nakPrograms, nakProjects, nakStore } from "@/components/nak/data"
import { useI18n } from "@/lib/i18n"

export default function Nak() {
  const i18n = useI18n()
  const { tr, lang } = i18n
  const company: Company = {
    short: "NAK",
    title: "NAK",
    description: tr(
      "Астанадағы салынып жатқан және дайын тұрғын үй кешендері.",
      "Строящиеся и готовые жилые комплексы в Астане.",
      "Residential developments in Astana, under construction and ready."
    ),
    logo: "/logos/nak.png",
    logoAlt: "NAK",
    site: "https://nak.kz/projects",
    siteLabel: "NAK.kz",
    ...CONTACTS.NAK,
    top: <PromotedTop />,
    contacts: [
      [
        tr("Телефон", "Телефон", "Phone"),
        <ContactLink key="phone" href="tel:+77066999500">
          +7 (706) 699 95 00
        </ContactLink>,
      ],
      [tr("Кеңсе", "Офис", "Office"), tr("Д. Қонаев көшесі, 2А", "ул. Д. Кунаева, 2А", "2A D. Kunaev Street")],
      [
        tr("Екінші кеңсе", "Второй офис", "Second office"),
        tr("Мәңгілік Ел даңғылы, 38", "просп. Мангилик Ел, 38", "38 Mangilik El Avenue"),
      ],
      [
        "Email",
        <ContactLink key="mail" href="mailto:info@nak-corp.kz">
          info@nak-corp.kz
        </ContactLink>,
      ],
    ],
    notes: [
      tr(
        "Мәліметтер мен суреттер NAK сайтынан (nak.kz), 28.12.2026 күні тексерілген. Баға, бос пәтер, жеңілдік және нақты шарттарды NAK-тан растаңыз.",
        "Сведения и изображения с сайта NAK (nak.kz), проверены 28.12.2026. Цену, наличие квартиры, скидки и окончательные условия уточняйте у NAK.",
        "Information and images from the NAK website (nak.kz), checked on 28 Dec 2026. Confirm prices, availability, discounts and final terms with NAK."
      ),
      tr(
        "Бұл — компания туралы ақпараттық бөлім. NAK компаниясының БаспанаLab демеушісі екені расталмаған.",
        "Это информационный раздел о компании. Спонсорство NAK в отношении БаспанаLab не подтверждено.",
        "This is a company information page. A NAK sponsorship of BaspanaLab has not been confirmed."
      ),
    ],
    programsIntro: tr(
      "Әр ұсынысты ашып, талаптарын оқыңыз. Мерзімі өткен акциялар көрсетілмеген.",
      "Откройте предложение, чтобы прочитать условия. Акции с истёкшим сроком не показаны.",
      "Expand an offer to read its terms. Offers past their end date are not shown."
    ),
    statusOptions: {
      planned: tr("Салынып жатыр", "Строящиеся", "Under construction"),
      built: tr("Дайын", "Готовые", "Ready"),
    },
  }
  return <CompanyPage company={company} projects={nakProjects(i18n)} programs={nakPrograms(lang)} store={nakStore} />
}
