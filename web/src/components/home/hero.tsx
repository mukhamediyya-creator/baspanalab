import { Link } from "react-router"
import { House, Snow } from "@/components/home/winter-house"
import { BrandCard } from "@/components/shared/brand-card"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"

/** The first screen: the promise, the two ways to start, and the house. */
export function Hero() {
  const { tr } = useI18n()
  return (
    <BrandCard className="sm:p-10 lg:p-12">
      <Snow />
      <div className="relative grid items-center gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-10">
        <div className="flex flex-col items-start gap-6">
          <h1 className="text-4xl leading-[1.08] font-semibold tracking-tight sm:text-5xl xl:text-6xl">
            {tr("Әрбір қазақ үй алуға лайықты", "Каждый казах достоин своего дома", "Every Kazakh deserves a home")}
          </h1>
          <p className="max-w-lg text-lg text-brand-muted">
            {tr(
              "Баспанаға жол түсінікті есептен басталады. Бюджетіңізді анықтап, ипотеканы салыстырыңыз және өз баспанаңызға жақындаңыз.",
              "Путь к своему дому начинается с понятного плана. Определите бюджет, рассчитайте ипотеку и двигайтесь к своей цели.",
              "A clear plan brings your home closer. Explore your budget, calculate a mortgage and take the next step."
            )}
          </p>
          <div className="flex flex-wrap gap-3 max-sm:w-full max-sm:flex-col">
            <Button asChild size="lg" className="h-12 bg-lime px-6 text-base text-lime-foreground hover:bg-lime/85">
              <Link to="/matcher">{tr("Ипотеканы іріктеу", "Подобрать ипотеку", "Match a mortgage")}</Link>
            </Button>
            <Button
              asChild
              size="lg"
              className="h-12 bg-brand-foreground/12 px-6 text-base text-brand-foreground hover:bg-brand-foreground/20"
            >
              <Link to="/budget">{tr("Ипотеканы есептеу", "Рассчитать ипотеку", "Calculate a mortgage")}</Link>
            </Button>
          </div>
        </div>
        <House />
      </div>
    </BrandCard>
  )
}
