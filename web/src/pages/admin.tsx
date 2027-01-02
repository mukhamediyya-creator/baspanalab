import { DownloadIcon, LogOutIcon } from "@/components/icons"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { adminExport, checkOwner, errorMessage, signOutOwner, useOwner } from "@/components/admin/api"
import { AdminLeads } from "@/components/admin/leads"
import { AdminListings } from "@/components/admin/listings"
import { AdminLogin } from "@/components/admin/login"
import { AdminPrices } from "@/components/admin/prices"
import { AdminProjects } from "@/components/admin/projects"
import { LoadError } from "@/components/shared/load-error"
import { Page, PageHeader } from "@/components/shared/page"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useContent } from "@/lib/content"

// Panels stay mounted, so unsaved prices survive a look at another tab.
const PANEL = "pt-6 text-base data-[state=inactive]:hidden"

function Dashboard() {
  const { data, failed, retry } = useContent()
  if (!data) return failed ? <LoadError onRetry={() => void retry()} /> : <Skeleton className="h-96 rounded-4xl" />
  return (
    <Tabs defaultValue="leads">
      <TabsList className="w-full max-w-xl group-data-horizontal/tabs:h-12">
        <TabsTrigger value="leads">Заявки</TabsTrigger>
        <TabsTrigger value="projects">Комплексы</TabsTrigger>
        <TabsTrigger value="prices">Цены</TabsTrigger>
        <TabsTrigger value="listings">Квартиры</TabsTrigger>
      </TabsList>
      <TabsContent value="leads" forceMount className={PANEL}>
        <AdminLeads />
      </TabsContent>
      <TabsContent value="projects" forceMount className={PANEL}>
        <AdminProjects projects={data.projects} onChanged={retry} />
      </TabsContent>
      <TabsContent value="prices" forceMount className={PANEL}>
        <AdminPrices
          key={JSON.stringify([data.pricesPeriod, data.prices])}
          prices={data.prices}
          period={data.pricesPeriod}
          onChanged={retry}
        />
      </TabsContent>
      <TabsContent value="listings" forceMount className={PANEL}>
        <AdminListings listings={data.listings ?? []} cities={data.prices.map((row) => row.city)} onChanged={retry} />
      </TabsContent>
    </Tabs>
  )
}

/** Owner's page. Its interface is in Russian only, as before. */
export default function Admin() {
  const { status, owner, notice } = useOwner()
  const [exporting, setExporting] = useState(false)
  useEffect(() => void checkOwner(), [])

  async function save() {
    setExporting(true)
    try {
      const url = URL.createObjectURL(await adminExport())
      const link = Object.assign(document.createElement("a"), { href: url, download: "baspana-data.json" })
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setExporting(false)
    }
  }

  return (
    <div lang="ru">
      <Page>
        <PageHeader
          title="Управление сайтом"
          description={
            status === "in"
              ? `${owner}. После сохранения посетители увидят изменения при открытии страницы.`
              : "Заявки, проекты, цены по городам и каталог квартир."
          }
        >
          {status === "in" ? (
            <>
              <Button variant="outline" className="h-11 px-4" disabled={exporting} onClick={() => void save()}>
                {exporting ? <Spinner data-icon="inline-start" aria-hidden /> : <DownloadIcon data-icon="inline-start" />}
                Экспорт данных
              </Button>
              <Button variant="ghost" className="h-11 px-4" onClick={signOutOwner}>
                <LogOutIcon data-icon="inline-start" />
                Выйти
              </Button>
            </>
          ) : null}
        </PageHeader>
        {status === "checking" ? (
          <Skeleton className="h-80 max-w-md rounded-4xl" />
        ) : status === "in" ? (
          <Dashboard />
        ) : (
          <AdminLogin notice={notice} />
        )}
      </Page>
    </div>
  )
}
