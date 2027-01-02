import { CompanyPage, ContactLink, type Company } from "@/components/company/company-page"
import { CONTACTS } from "@/components/company/contacts"
import { cityName, gbgPrograms, gbgProjects, gbgStore, projects } from "@/components/gbg/data"
import { Construction } from "@/components/gbg/construction"
import { LeadDialog } from "@/components/leads/lead-dialog"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"

export default function Gbg() {
  const { tr, lang } = useI18n()
  const total = projects.length
  const company: Company = {
    short: "GBG",
    title: "GBG, Grand Building Group",
    description: tr(
      "Астана, Алматы және Шымкенттегі тұрғын үй кешендері мен сатып алу мүмкіндіктері.",
      "Жилые комплексы и варианты покупки в Астане, Алматы и Шымкенте.",
      "Residential developments and purchase options in Astana, Almaty and Shymkent."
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
      [cityName("almaty", tr), tr("Нұркент ықшамауданы, 100, 6-блок", "Мкр. Нуркент, 100, блок 6", "Nurkent microdistrict, 100, block 6")],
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
        "Мәліметтер GBG сайтынан, 23.11.2026 күні тексерілген. MURAGER туралы дерек GBG берген жоба паспортынан, 2.1.2027. Баға, бос пәтер, банк мақұлдауы және нақты шарттарды GBG мен банктен растаңыз.",
        "Данные сайта GBG проверены 23.11.2026. Сведения о MURAGER взяты из паспорта проекта, который передал GBG, 2.1.2027. Цену, наличие квартиры, одобрение банка и окончательные условия уточняйте у GBG и банка.",
        "GBG website information checked on 23 Nov 2026. MURAGER details come from the project passport GBG provided, 2 Jan 2027. Confirm prices, availability, bank approval and final terms with GBG and the bank."
      ),
      tr(
        "БаспанаLab GBG-мен бірге жұмыс істейді, сондықтан GBG кешендері тізімдер мен картада бірінші тұрады. Қалған кешендер бәріне бірдей ережемен орналасады.",
        "БаспанаLab работает вместе с GBG, поэтому ЖК компании GBG стоят первыми в списках и на карте. Остальные ЖК идут по одному правилу для всех.",
        "BaspanaLab works with GBG, so GBG developments come first in the lists and on the map. All other developments follow one rule."
      ),
    ],
    action: (
      <LeadDialog kind="match">
        <Button size="lg" className="h-12 text-base">
          {tr("Өтінім қалдыру", "Оставить заявку", "Leave a request")}
        </Button>
      </LeadDialog>
    ),
    extra: <Construction />,
    programsIntro: tr(
      `Әр ұсынысты ашып, талаптарын оқыңыз. Бағдарламалардың барлық ${total} кешенде қолжетімділігі расталмаған.`,
      `Откройте предложение, чтобы прочитать условия. Доступность каждой программы во всех ${total} ЖК не подтверждена.`,
      `Expand an offer to read its terms. Availability of every programme across all ${total} developments has not been confirmed.`
    ),
    statusOptions: {
      planned: tr("Тапсыру мерзімі көрсетілген", "С указанным сроком сдачи", "Scheduled completion"),
      built: tr("Тапсырылған", "Сданные", "Commissioned"),
    },
  }
  return <CompanyPage company={company} projects={gbgProjects(tr)} programs={gbgPrograms(lang)} store={gbgStore} />
}
