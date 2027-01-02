import { EyeIcon, EyeOffIcon } from "@/components/icons"
import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { useI18n } from "@/lib/i18n"

type Props = Omit<ComponentProps<"input">, "value" | "onChange"> & {
  label: string
  value: string
  onChange: (value: string) => void
  description?: ReactNode
  error?: string
  /** Marks the field as wrong when the message is shown elsewhere. */
  invalid?: boolean
}

export function TextField({ label, value, onChange, description, error, invalid, className, ...input }: Props) {
  const id = useId()
  const wrong = !!error || invalid || undefined
  return (
    <Field data-invalid={wrong} className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {/* The browser's own date icon follows color-scheme, not our colours. */}
      <Input
        id={id}
        type="text"
        className="h-12 md:text-base dark:scheme-dark"
        value={value}
        aria-invalid={wrong}
        aria-describedby={error || description ? `${id}-text` : undefined}
        onChange={(event) => onChange(event.target.value)}
        {...input}
      />
      {error ? (
        <FieldError id={`${id}-text`}>{error}</FieldError>
      ) : description ? (
        <FieldDescription id={`${id}-text`}>{description}</FieldDescription>
      ) : null}
    </Field>
  )
}

/** A forgotten password cannot be recovered, so the visitor can look at what they typed. */
export function PasswordField({ label, value, onChange, description, error, invalid, className, ...input }: Omit<Props, "type">) {
  const { tr } = useI18n()
  const id = useId()
  const [visible, setVisible] = useState(false)
  const wrong = !!error || invalid || undefined
  return (
    <Field data-invalid={wrong} className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <InputGroup className="h-12">
        <InputGroupInput
          id={id}
          type={visible ? "text" : "password"}
          className="md:text-base"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={128}
          value={value}
          aria-invalid={wrong}
          aria-describedby={error || description ? `${id}-text` : undefined}
          onChange={(event) => onChange(event.target.value)}
          {...input}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-sm"
            className="size-10"
            aria-pressed={visible}
            aria-label={tr("Парольді көрсету", "Показать пароль", "Show password")}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOffIcon /> : <EyeIcon />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      {error ? (
        <FieldError id={`${id}-text`}>{error}</FieldError>
      ) : description ? (
        <FieldDescription id={`${id}-text`}>{description}</FieldDescription>
      ) : null}
    </Field>
  )
}

/** After a refused submit, moves the cursor to the first field that needs fixing. */
export function useFocusInvalid(failures: number) {
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (failures) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [failures])
  return form
}
