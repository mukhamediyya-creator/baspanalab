import { useId, useState, type ReactNode } from "react"
import { Field, FieldContent, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { Slider } from "@/components/ui/slider"
import { formatMoney, plain } from "@/core/money.js"

type Props = {
  label: string
  /** NaN or null means the field is empty or unfinished. */
  value: number | null
  onChange: (value: number) => void
  unit?: string
  /** Money shows 1,000,000 while typing. */
  money?: boolean
  description?: ReactNode
  error?: string
  /** Adds a slider under the input. Typed values may go past its ends. */
  slider?: { min: number; max: number; step: number }
  placeholder?: string
  required?: boolean
  id?: string
  className?: string
}

const toText = (value: number | null, money?: boolean) =>
  value === null || !Number.isFinite(value) ? "" : money ? formatMoney(String(Math.round(value))) : String(Number(value.toFixed(2)))
const toNumber = (text: string) => {
  const clean = plain(text).replace(",", ".").trim()
  return clean === "" ? NaN : Number(clean)
}

export function NumberField({
  label,
  value,
  onChange,
  unit,
  money,
  description,
  error,
  slider,
  placeholder,
  required,
  id,
  className,
}: Props) {
  const generated = useId()
  const inputId = id ?? generated
  // While the field is being edited its own text wins, so "15." or "" is not rewritten.
  const [draft, setDraft] = useState<string | null>(null)
  const shown = draft !== null && Object.is(toNumber(draft), value ?? NaN) ? draft : toText(value, money)
  return (
    <Field data-invalid={error ? true : undefined} className={className}>
      <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
      <FieldContent>
        <InputGroup className="h-12">
          <InputGroupInput
            id={inputId}
            inputMode={money ? "numeric" : "decimal"}
            autoComplete="off"
            className="text-lg! font-semibold tabular-nums"
            value={shown}
            placeholder={placeholder}
            required={required}
            aria-invalid={error ? true : undefined}
            aria-describedby={[error && `${inputId}-error`, description && `${inputId}-hint`].filter(Boolean).join(" ") || undefined}
            onChange={(event) => {
              const input = event.target
              if (!money) {
                const text = input.value.replace(/[^\d.,]/g, "")
                setDraft(text)
                onChange(toNumber(text.replace(",", ".")))
                return
              }
              // Keep the cursor after the same digit when separators move.
              const digits = plain(input.value.slice(0, input.selectionStart ?? input.value.length)).length
              const text = formatMoney(input.value)
              setDraft(text)
              onChange(toNumber(text))
              requestAnimationFrame(() => {
                let position = 0
                for (let seen = 0; position < text.length && seen < digits; position++) if (text[position] !== ",") seen++
                if (document.activeElement === input) input.setSelectionRange(position, position)
              })
            }}
            onBlur={() => setDraft(null)}
          />
          {unit ? (
            <InputGroupAddon align="inline-end">
              <InputGroupText>{unit}</InputGroupText>
            </InputGroupAddon>
          ) : null}
        </InputGroup>
        {slider ? (
          <Slider
            className="py-2"
            aria-label={label}
            min={slider.min}
            max={slider.max}
            step={slider.step}
            value={[Math.min(slider.max, Math.max(slider.min, Number.isFinite(value) ? (value as number) : slider.min))]}
            onValueChange={([next]) => {
              setDraft(null)
              onChange(next)
            }}
          />
        ) : null}
        {description ? <FieldDescription id={`${inputId}-hint`}>{description}</FieldDescription> : null}
        {error ? <FieldError id={`${inputId}-error`}>{error}</FieldError> : null}
      </FieldContent>
    </Field>
  )
}
