import { ChevronDownIcon } from "@/components/icons"
import { useId, useState } from "react"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useI18n } from "@/lib/i18n"

export type YearSeries = { key: string; label: string; color?: string }
export type YearRow = { year: number } & Record<string, number>

/** Money by year: chart plus the same numbers as a table. */
export function YearChart({
  title,
  description,
  rows,
  series,
  className,
}: {
  title: string
  description?: string
  rows: YearRow[]
  series: YearSeries[]
  className?: string
}) {
  const { tr, compact, money, years } = useI18n()
  const [open, setOpen] = useState(false)
  const gradient = useId().replace(/:/g, "")
  const config: ChartConfig = Object.fromEntries(
    series.map((item, index) => [item.key, { label: item.label, color: item.color ?? `var(--chart-${index + 1})` }])
  )
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent>
        <ChartContainer config={config} className="aspect-auto h-72 w-full">
          <AreaChart data={rows} margin={{ left: 0, right: 8, top: 8 }} accessibilityLayer>
            <defs>
              {series.map((item) => (
                <linearGradient key={item.key} id={`${gradient}-${item.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={`var(--color-${item.key})`} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={`var(--color-${item.key})`} stopOpacity={0.02} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="year"
              type="number"
              domain={[0, "dataMax"]}
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              allowDecimals={false}
            />
            <YAxis width={64} tickLine={false} axisLine={false} tickMargin={6} tickFormatter={(value: number) => compact(value)} />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(_, payload) => years(Number((payload?.[0]?.payload as YearRow | undefined)?.year ?? 0))}
                  formatter={(value, name) => (
                    <span className="flex w-full items-center justify-between gap-6">
                      <span className="flex items-center gap-2 text-muted-foreground">
                        <span className="size-2.5 rounded-full" style={{ background: `var(--color-${name})` }} />
                        {config[String(name)]?.label}
                      </span>
                      <span className="font-semibold tabular-nums">{money(Number(value))}</span>
                    </span>
                  )}
                />
              }
            />
            {series.map((item) => (
              <Area
                key={item.key}
                dataKey={item.key}
                type="monotone"
                stroke={`var(--color-${item.key})`}
                strokeWidth={2.5}
                fill={`url(#${gradient}-${item.key})`}
                animationDuration={500}
              />
            ))}
            <ChartLegend content={<ChartLegendContent />} />
          </AreaChart>
        </ChartContainer>
      </CardContent>
      <CardFooter>
        <Collapsible open={open} onOpenChange={setOpen} className="flex w-full flex-col gap-3">
          <CollapsibleTrigger asChild>
            <Button variant="secondary" className="h-11 self-start px-4">
              {open ? tr("Кестені жасыру", "Скрыть таблицу", "Hide table") : tr("Жылдық кесте", "Таблица по годам", "Yearly table")}
              <ChevronDownIcon data-icon="inline-end" className={open ? "rotate-180 transition-transform" : "transition-transform"} />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{tr("Жыл", "Год", "Year")}</TableHead>
                  {series.map((item) => (
                    <TableHead key={item.key} className="text-right">
                      {item.label}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.year}>
                    <TableCell className="tabular-nums">{row.year}</TableCell>
                    {series.map((item) => (
                      <TableCell key={item.key} className="text-right tabular-nums">
                        {money(row[item.key])}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CollapsibleContent>
        </Collapsible>
      </CardFooter>
    </Card>
  )
}
