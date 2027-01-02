import { Link } from "react-router"
import { ProjectList } from "@/components/hub/project-list"
import { Promoted } from "@/components/hub/promoted"
import { PICK_STEP, pickStore, usePicks } from "@/components/home/picks"
import { Picker } from "@/components/home/picker"
import { LeadDialog } from "@/components/leads/lead-dialog"
import { useMapText } from "@/components/map/text"
import { LoadError } from "@/components/shared/load-error"
import { Page, PageBand, PageTitle, SectionTitle } from "@/components/shared/page"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

/** The answer to the first screen on its own page: real developments for these rooms and this payment, GBG on top. */
export default function Homes() {
  const text = useMapText()
  const { tr, money, number, years } = text
  const { data, failed, retry, terms, rooms, shown, budget, fits, promoted, own, ownFits, rest, unpriced, paymentOf } = usePicks()
  const { unpriced: open } = pickStore.use()
  const limit = money(Math.floor(budget / 1e5) * 1e5)
  return (
    <Page className="flex flex-col gap-10">
      {data ? (
        <>
          <PageBand className="flex flex-col gap-8">
            <div role="status">
              <PageTitle tab={tr("Төлемге сай үйлер", "Дома под ваш платёж", "Homes for your payment")}>
                {fits.length
                  ? tr(
                      `${limit} дейінгі ${rooms}\u00a0бөлмелі пәтер ${number(fits.length)}\u00a0кешенде бар`,
                      `${rooms}-комнатные до ${limit} есть в ${number(fits.length)} ЖК`,
                      `${number(fits.length)} developments have ${rooms}-room flats up to ${limit}`
                    )
                  : tr(
                      "Мұндай кешен табылмады. Төлемді көбейтіңіз немесе сүзгіні өзгертіңіз",
                      "Таких ЖК не нашлось. Увеличьте платёж или измените фильтры",
                      "Nothing fits. Raise the payment or change the filters"
                    )}
              </PageTitle>
            </div>
            <Picker />
          </PageBand>
          {promoted ? (
            <Promoted
              project={promoted}
              picked={own ? rooms : undefined}
              reason={ownFits ? tr("төлеміңізге келеді", "подходит под ваш платёж", "fits your payment") : undefined}
            />
          ) : null}
          {rest.length ? (
            <ProjectList rows={rest.slice(0, shown).map(({ project, price }) => ({ project, price, monthly: money(paymentOf(price)) }))} />
          ) : null}
          <div className="flex flex-wrap gap-3">
            {rest.length > shown ? (
              <Button variant="secondary" size="lg" className="h-12" onClick={() => pickStore.set({ shown: shown + PICK_STEP })}>
                {tr("Тағы көрсету", "Показать ещё", "Show more")} ({rest.length - shown})
              </Button>
            ) : null}
            {unpriced.length && !open ? (
              <Button variant="secondary" size="lg" className="h-12" onClick={() => pickStore.set({ unpriced: true })}>
                {tr("Бағасы жарияланбағандар", "Без опубликованной цены", "Without a published price")} ({unpriced.length})
              </Button>
            ) : null}
            <LeadDialog kind="match">
              <Button variant="outline" size="lg" className="h-12">
                {tr("GBG-ден пәтер сұрау", "Спросить квартиру у GBG", "Ask GBG for a flat")}
              </Button>
            </LeadDialog>
            <Button asChild variant="link" size="lg" className="h-12 px-2">
              <Link to="/developers">{tr("Барлық компаниялар", "Все застройщики", "All developers")}</Link>
            </Button>
          </div>
          {unpriced.length && open ? (
            <section>
              <SectionTitle
                title={tr("Бағасы жарияланбаған кешендер", "ЖК без опубликованной цены", "Developments without a published price")}
                description={tr(
                  "Сіз таңдаған бөлмелі пәтері бар, бірақ компания бағасын жазбаған. Сол үйдің бетінен компания сайтына өтіп, сұрай аласыз.",
                  "В них есть квартиры с таким числом комнат, но цену компания не указала. Со страницы дома можно перейти на её сайт и спросить.",
                  "They have flats of this size, but the company has not stated a price. Open a home to reach the company’s site and ask."
                )}
              >
                <Button variant="ghost" className="h-11" onClick={() => pickStore.set({ unpriced: false })}>
                  {tr("Жасыру", "Скрыть", "Hide")}
                </Button>
              </SectionTitle>
              <ProjectList rows={unpriced.map((project) => ({ project, price: undefined }))} />
            </section>
          ) : null}
          <p className="max-w-3xl text-sm text-muted-foreground">
            {tr(
              `Есеп шарты: ${number(terms.rate, 2)}% жылдық, ${years(terms.years)}, ${number(terms.down, 1)}% жарна. Баға ең кіші пәтердікі, ${text.date(data.collectedAt)} күнгі дерек. Бұл бөлмелі пәтері бар тағы ${unpriced.length} кешен бағасын жарияламаған.`,
              `Условия расчёта: ${number(terms.rate, 2)}% годовых, ${years(terms.years)}, взнос ${number(terms.down, 1)}%. Цена за самую маленькую квартиру, данные на ${text.date(data.collectedAt)}. Ещё у ${unpriced.length} ЖК с такими квартирами цена не опубликована.`,
              `Assumes ${number(terms.rate, 2)}% a year, ${years(terms.years)} and a ${number(terms.down, 1)}% deposit. Prices are for the smallest flat, as of ${text.date(data.collectedAt)}. Another ${unpriced.length} developments with such flats have not published a price.`
            )}
          </p>
        </>
      ) : failed ? (
        <LoadError onRetry={() => void retry()} />
      ) : (
        <>
          <Skeleton className="h-14 max-w-2xl" />
          <Skeleton className="h-96" />
        </>
      )}
    </Page>
  )
}
