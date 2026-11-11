import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form"

import type { HTMLInputTypeAttribute } from "react"

import {
  Field,
  FieldLabel,
} from "@/components/ui/field"

import { Input } from "@/components/ui/input"


type CustomInput<T extends FieldValues> = {
  control: Control<T>
  name: FieldPath<T>
  label: string
  placeholder: string
  type?: HTMLInputTypeAttribute
  autoComplete?: string
  hint?: string
}

export default function CustomInput<T extends FieldValues>({
  control,
  name,
  label,
  placeholder,
  type = "text",
  autoComplete,
  hint,
}: CustomInput<T>) {
  const hintId = `${name}-hint`
  const errorId = `${name}-error`
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={name}>{label}</FieldLabel>

          <Input
          {...field}
          value={field.value ?? ""}
          id={name}
          type={type}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={fieldState.invalid}
          aria-describedby={
          fieldState.error
            ? errorId
            : hint
              ? hintId
              : undefined
}
          className={
            fieldState.invalid
              ? "border-red-500 focus-visible:ring-red-500"
              : ""
          }
        />
                  {hint && !fieldState.error && (
            <p id={hintId} className="text-sm text-gray-500">
              {hint}
            </p>
          )}

          {fieldState.error && (
            <p
              id={errorId}
              role="alert"
              className="text-sm font-medium text-red-600"
            >
              {fieldState.error.message}
            </p>
          )}
        </Field>
      )}
    />
  )
}

