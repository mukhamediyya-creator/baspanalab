import { useId, useState } from "react"
import { Field, FieldContent, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { Slider } from "@/components/ui/slider"

const parse = (text: string) => (/^-?\d+([.,]\d*)?$/.test(text) ? Number(text.replace(",", ".")) : NaN)

/** A yearly change that may be negative: prices can fall. The slider helps on phones, whose number keys have no minus. */
export function GrowthField({
  label,
  value,
  onChange,
  unit,
  description,
  error,
  range,
}: {
  label: string
  value: number
  onChange: (value: number) => void
  unit: string
  description?: string
  error?: string
  range: [min: number, max: number]
}) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const [min, max] = range
  const described = [description && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ")
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <FieldContent>
        <InputGroup className="h-12">
          <InputGroupInput
            id={id}
            inputMode="decimal"
            autoComplete="off"
            className="text-lg! font-semibold tabular-nums"
            value={draft ?? (Number.isFinite(value) ? String(value) : "")}
            aria-invalid={error ? true : undefined}
            aria-describedby={described || undefined}
            onChange={(event) => {
              const text = event.target.value.replace("−", "-").replace(/[^\d.,-]/g, "")
              setDraft(text)
              onChange(parse(text))
            }}
            onBlur={() => setDraft(null)}
          />
          <InputGroupAddon align="inline-end">
            <InputGroupText>{unit}</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
        <Slider
          className="py-2"
          aria-label={label}
          min={min}
          max={max}
          step={0.5}
          value={[Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : 0]}
          onValueChange={([next]) => onChange(next)}
        />
        {description ? <FieldDescription id={`${id}-hint`}>{description}</FieldDescription> : null}
        {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
      </FieldContent>
    </Field>
  )
}
