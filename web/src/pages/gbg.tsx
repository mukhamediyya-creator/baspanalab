import { CompanyPage, ContactLink, type Company } from "@/components/company/company-page"
import { CONTACTS } from "@/components/company/contacts"
import { cityName, gbgPrograms, gbgProjects, gbgStore } from "@/components/gbg/data"
import { useI18n } from "@/lib/i18n"

export default function Gbg() {
  const { tr, lang } = useI18n()
  const company: Company = {
    short: "GBG",
    title: "GBG, Grand Building Group",
    description: tr(
      "Астана мен Шымкенттегі тұрғын үй кешендері және сатып алу мүмкіндіктері.",
      "Жилые комплексы и варианты покупки в Астане и Шымкенте.",
      "Residential developments and purchase options in Astana and Shymkent."
    ),
    logo: "/logos/gbg.png",
    logoAlt: "GBG, Grand Building Group",
    site: "https://gbg.kz/en",
    siteLabel: "GBG.kz",
    ...CONTACTS.GBG,
    contacts: [
      [
        tr("Сату бөлімі", "Отдел продаж", "Sales"),
        <ContactLink key="phone" href="tel:725">
          725
        </ContactLink>,
      ],
      [cityName("astana", tr), tr("А. Байтұрсынұлы 16", "Байтурсынова 16", "Baitursynov 16")],
      [cityName("shymkent", tr), tr("Бәйдібек би 116, к4", "Байдибек би 116, к4", "Baidibek Bi 116, block 4")],
      [
        tr("Маркетинг", "Маркетинг", "Marketing"),
        <ContactLink key="mail" href="mailto:marketing@gbg.kz">
          marketing@gbg.kz
        </ContactLink>,
      ],
    ],
    notes: [
      tr(
        "Мәліметтер GBG сайтынан, 23.11.2026 күні тексерілген. Баға, бос пәтер, банк мақұлдауы және нақты шарттарды GBG мен банктен растаңыз.",
        "Данные сайта GBG проверены 23.11.2026. Цену, наличие квартиры, одобрение банка и окончательные условия уточняйте у GBG и банка.",
        "GBG website information checked on 23 Nov 2026. Confirm prices, availability, bank approval and final terms with GBG and the bank."
      ),
      tr(
        "Бұл — компания туралы ақпараттық бөлім. GBG компаниясының БаспанаLab демеушісі екені расталмаған.",
        "Это информационный раздел о компании. Спонсорство GBG в отношении БаспанаLab не подтверждено.",
        "This is a company information page. A GBG sponsorship of BaspanaLab has not been confirmed."
      ),
    ],
    programsIntro: tr(
      "Әр ұсынысты ашып, талаптарын оқыңыз. Бағдарламалардың барлық 14 кешенде қолжетімділігі расталмаған.",
      "Откройте предложение, чтобы прочитать условия. Доступность каждой программы во всех 14 ЖК не подтверждена.",
      "Expand an offer to read its terms. Availability of every programme across all 14 developments has not been confirmed."
    ),
    statusOptions: {
      planned: tr("Тапсыру мерзімі көрсетілген", "С указанным сроком сдачи", "Scheduled completion"),
      built: tr("Тапсырылған", "Сданные", "Commissioned"),
    },
  }
  return <CompanyPage company={company} projects={gbgProjects(tr)} programs={gbgPrograms(lang)} store={gbgStore} />
}
