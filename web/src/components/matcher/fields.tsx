import type { ReactNode } from "react"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldDescription, FieldError, FieldLabel, FieldTitle } from "@/components/ui/field"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"

export type Option = { value: string; label: string }
type Shared = { id: string; label: string; error?: string }

/** One answer out of a few, all of them visible. */
export function ChoiceField({
  id,
  label,
  error,
  value,
  options,
  onChange,
}: Shared & { value: string; options: Option[]; onChange: (value: string) => void }) {
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldTitle id={`${id}-label`}>{label}</FieldTitle>
      <ToggleGroup
        id={id}
        type="single"
        variant="outline"
        value={value}
        onValueChange={(next) => next && onChange(next)}
        aria-labelledby={`${id}-label`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className="flex-wrap"
      >
        {options.map((option) => (
          <ToggleGroupItem key={option.value} value={option.value} className={cn("h-11", options.length < 4 && "grow")}>
            {option.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
    </Field>
  )
}

export function SelectField({
  id,
  label,
  error,
  value,
  options,
  onChange,
}: Shared & { value: string; options: Option[]; onChange: (value: string) => void }) {
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger
          id={id}
          className="h-12! w-full text-base"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
    </Field>
  )
}

/** A statement that is either true for the visitor or not. The whole tile is the target. */
export function CheckField({
  id,
  label,
  error,
  checked,
  description,
  onChange,
}: Shared & { checked: boolean; description?: ReactNode; onChange: (checked: boolean) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel htmlFor={id}>
        <Field orientation="horizontal" data-invalid={error ? true : undefined}>
          <Checkbox
            id={id}
            checked={checked}
            onCheckedChange={(next) => onChange(next === true)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
          />
          <FieldTitle>{label}</FieldTitle>
        </Field>
      </FieldLabel>
      {description ? <FieldDescription>{description}</FieldDescription> : null}
      {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
    </div>
  )
}
