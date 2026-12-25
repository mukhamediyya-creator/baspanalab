import { Building2Icon, PlusIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { TextField } from "@/components/account/fields"
import { adminRequest } from "@/components/admin/api"
import { ConfirmDelete, EditorSheet, RowActions } from "@/components/admin/shared"
import { SectionTitle } from "@/components/shared/page"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { Project } from "@/lib/content"

const CITIES: Record<string, string> = { almaty: "Алматы", astana: "Астана", kyzylorda: "Кызылорда" }
type Draft = Omit<Project, "id">
const EMPTY: Draft = { city: "almaty", name: "", developer: "", address: "", completion: "", price: "", details: "", source: "" }

function ProjectEditor({ project, onClose, onSaved }: { project: Project | null; onClose: () => void; onSaved: () => Promise<void> }) {
  const [draft, setDraft] = useState<Draft>(project ?? EMPTY)
  const text = (key: keyof Draft) => ({
    value: draft[key],
    onChange: (value: string) => setDraft((current) => ({ ...current, [key]: value })),
    required: true,
    maxLength: 500,
    autoComplete: "off",
  })
  return (
    <EditorSheet
      title={project ? "Редактирование проекта" : "Новый проект"}
      description="Тексты публикуются так, как вы их введёте. Сайт сам переводит только записи по образцам под полями."
      submitLabel="Сохранить проект"
      onClose={onClose}
      onSave={async () => {
        const data = Object.fromEntries((Object.keys(EMPTY) as (keyof Draft)[]).map((key) => [key, draft[key].trim()]))
        await adminRequest(project ? `/api/admin/projects/${project.id}` : "/api/admin/projects", project ? "PUT" : "POST", data)
        toast.success("Проект сохранён и опубликован на сайте.")
        await onSaved()
      }}
    >
      <Field>
        <FieldLabel htmlFor="project-city">Город</FieldLabel>
        <Select value={draft.city} onValueChange={(city) => setDraft((current) => ({ ...current, city }))}>
          <SelectTrigger id="project-city" className="h-12! w-full text-base">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {Object.entries(CITIES).map(([id, name]) => (
                <SelectItem key={id} value={id}>
                  {name}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </Field>
      <TextField label="Название ЖК" {...text("name")} />
      <TextField label="Компания или застройщик" {...text("developer")} />
      <TextField label="Адрес" {...text("address")} />
      <TextField label="Срок сдачи" {...text("completion")} description="Образец: 2027 ж. II тоқсан" />
      <TextField label="Стоимость" {...text("price")} description="Образец: 30,5 млн ₸ бастап" />
      <TextField label="Площадь и описание" {...text("details")} description="Образец: 1 бөлме, 43,65 м² бастап" />
      <TextField
        label="Ссылка на источник"
        {...text("source")}
        type="url"
        maxLength={2048}
        pattern="https://.+"
        title="Ссылка должна начинаться с https://"
        placeholder="https://"
      />
    </EditorSheet>
  )
}

export function AdminProjects({ projects, onChanged }: { projects: Project[]; onChanged: () => Promise<void> }) {
  const [editing, setEditing] = useState<Project | "new" | null>(null)
  const [removing, setRemoving] = useState<Project | null>(null)
  return (
    <section>
      <SectionTitle title="Жилые комплексы" description={`Проектов: ${projects.length}`}>
        <Button className="h-11 px-4" onClick={() => setEditing("new")}>
          <PlusIcon data-icon="inline-start" />
          Добавить проект
        </Button>
      </SectionTitle>
      {projects.length ? (
        <Table>
          <TableHeader className="max-md:hidden">
            <TableRow className="hover:bg-transparent">
              <TableHead>Проект</TableHead>
              <TableHead>Город</TableHead>
              <TableHead>Стоимость</TableHead>
              <TableHead>Срок сдачи</TableHead>
              <TableHead>
                <span className="sr-only">Действия</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {projects.map((project) => (
              <TableRow key={project.id}>
                <TableCell className="w-full whitespace-normal max-md:pl-0">
                  <span className="block text-base font-medium">{project.name}</span>
                  <span className="block text-muted-foreground">
                    <span className="md:hidden">{CITIES[project.city] ?? project.city}, </span>
                    {project.developer}
                  </span>
                </TableCell>
                <TableCell className="max-md:hidden">{CITIES[project.city] ?? project.city}</TableCell>
                <TableCell className="max-md:hidden">{project.price}</TableCell>
                <TableCell className="max-md:hidden">{project.completion}</TableCell>
                <TableCell className="px-0">
                  <RowActions name={project.name} onEdit={() => setEditing(project)} onDelete={() => setRemoving(project)} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Building2Icon />
            </EmptyMedia>
            <EmptyTitle>Проектов пока нет</EmptyTitle>
            <EmptyDescription>Добавьте первый, и он появится на странице новостроек.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      {editing ? <ProjectEditor project={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={onChanged} /> : null}
      {removing ? (
        <ConfirmDelete
          title={`Удалить «${removing.name}»?`}
          description="Проект исчезнет с сайта. Вернуть его можно будет, только введя данные заново."
          onClose={() => setRemoving(null)}
          onConfirm={async () => {
            await adminRequest(`/api/admin/projects/${removing.id}`, "DELETE")
            toast.success("Проект удалён.")
            await onChanged()
          }}
        />
      ) : null}
    </section>
  )
}
