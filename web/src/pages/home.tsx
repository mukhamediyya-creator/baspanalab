import { useEffect } from "react"
import { AffordableFlat } from "@/components/home/affordable-flat"
import { Features } from "@/components/home/features"
import { Figures } from "@/components/home/figures"
import { Hero } from "@/components/home/hero"
import { Logos } from "@/components/home/logos"
import { Path } from "@/components/home/path"
import { Start } from "@/components/home/start"
import { Page } from "@/components/shared/page"
import { useI18n } from "@/lib/i18n"

export default function Home() {
  const { tr } = useI18n()
  useEffect(() => {
    document.title = tr(
      "БаспанаLab: үй алуға арналған есептер",
      "БаспанаLab: расчёты для покупки жилья",
      "БаспанаLab: calculators for buying a home"
    )
  }, [tr])
  return (
    <>
      <Hero />
      <Page className="flex flex-col gap-20 pt-10 lg:gap-36 lg:pt-16 lg:pb-32">
        <Logos />
        <Features />
        <Path />
        <AffordableFlat />
        <Figures />
        <Start />
      </Page>
    </>
  )
}
