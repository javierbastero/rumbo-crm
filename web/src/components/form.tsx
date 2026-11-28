"use client";

// Formularios con acciones de servidor: muestran errores por campo y
// conservan lo escrito si algo falla. Funcionan también sin JavaScript.
import { createContext, useActionState, useContext, useEffect, useId, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/lib/actions";
import { buttonClass, inputClass, Notice } from "./ui";

const Ctx = createContext<FormState>(null);

export function ActionForm({
  action,
  children,
  className = "space-y-4",
  onDone,
  resetOnDone = false,
  okMessage,
}: {
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  children: ReactNode;
  className?: string;
  onDone?: () => void;
  resetOnDone?: boolean;
  okMessage?: string;
}) {
  const [state, formAction] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) {
      if (resetOnDone) ref.current?.reset();
      onDone?.();
    }
  }, [state, onDone, resetOnDone]);
  return (
    <Ctx.Provider value={state}>
      <form ref={ref} action={formAction} className={className} noValidate>
        {state?.errors.form ? <Notice tone="danger">{state.errors.form}</Notice> : null}
        {state?.ok && (state.message || okMessage) ? (
          <Notice tone={state.tone ?? "success"}>{state.message ?? okMessage}</Notice>
        ) : null}
        {state && !state.ok && Object.keys(state.errors).length > 0 && !state.errors.form ? (
          <p role="alert" className="sr-only">
            Revisa los campos marcados.
          </p>
        ) : null}
        {children}
      </form>
    </Ctx.Provider>
  );
}

function useField(name: string, defaultValue?: string) {
  const state = useContext(Ctx);
  const error = state?.errors[name];
  // Si hubo error, se rellena con lo que se envió; si no, con el valor inicial.
  const value = state && !state.ok && name in state.values ? state.values[name] : defaultValue;
  return { error, value, state, key: `${name}-${state ? JSON.stringify(state.values[name] ?? "") : ""}` };
}

function Label({ id, label, required }: { id: string; label: string; required?: boolean }) {
  return (
    <label htmlFor={id} className="mb-1 block text-sm font-semibold">
      {label}
      {required ? (
        <span aria-hidden className="text-danger">
          {" "}*
        </span>
      ) : null}
    </label>
  );
}

function ErrorText({ id, error }: { id: string; error?: string }) {
  return error ? (
    <p id={id} className="mt-1 text-sm text-danger">
      {error}
    </p>
  ) : null;
}

export function TextField({
  name,
  label,
  type = "text",
  required,
  defaultValue,
  hint,
  errorKey,
  ...rest
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  defaultValue?: string;
  hint?: string;
  errorKey?: string;
  autoComplete?: string;
  inputMode?: "numeric" | "decimal" | "email" | "tel" | "text";
  placeholder?: string;
  autoFocus?: boolean;
}) {
  const id = useId();
  const f = useField(name, defaultValue);
  const error = f.error ?? (errorKey ? f.state?.errors[errorKey] : undefined);
  return (
    <div>
      <Label id={id} label={label} required={required} />
      <input
        key={f.key}
        id={id}
        name={name}
        type={type}
        required={required}
        defaultValue={f.value}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-e` : hint ? `${id}-h` : undefined}
        className={`${inputClass} h-[34px]`}
        {...rest}
      />
      {hint && !error ? (
        <p id={`${id}-h`} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      ) : null}
      <ErrorText id={`${id}-e`} error={error} />
    </div>
  );
}

export function SelectField({
  name,
  label,
  options,
  required,
  defaultValue,
  placeholder,
}: {
  name: string;
  label: string;
  options: [string, string][];
  required?: boolean;
  defaultValue?: string;
  placeholder?: string;
}) {
  const id = useId();
  const f = useField(name, defaultValue);
  return (
    <div>
      <Label id={id} label={label} required={required} />
      <select
        key={f.key}
        id={id}
        name={name}
        required={required}
        defaultValue={f.value ?? ""}
        aria-invalid={f.error ? true : undefined}
        aria-describedby={f.error ? `${id}-e` : undefined}
        className={`${inputClass} h-[34px]`}
      >
        {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
      <ErrorText id={`${id}-e`} error={f.error} />
    </div>
  );
}

export function TextAreaField({
  name,
  label,
  defaultValue,
  rows = 4,
  required,
  id: fixedId,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  rows?: number;
  required?: boolean;
  /** Id fijo, para poder enlazar al campo (por ejemplo «#nueva-nota»). */
  id?: string;
}) {
  const autoId = useId();
  const id = fixedId ?? autoId;
  const f = useField(name, defaultValue);
  return (
    <div>
      <Label id={id} label={label} required={required} />
      <textarea
        key={f.key}
        id={id}
        name={name}
        rows={rows}
        required={required}
        defaultValue={f.value}
        aria-invalid={f.error ? true : undefined}
        aria-describedby={f.error ? `${id}-e` : undefined}
        className={`${inputClass} py-2`}
      />
      <ErrorText id={`${id}-e`} error={f.error} />
    </div>
  );
}

export function Submit({
  children,
  pendingText = "Guardando…",
  variant = "primary",
}: {
  children: ReactNode;
  pendingText?: string;
  variant?: "primary" | "secondary" | "danger";
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={buttonClass(variant)}>
      {pending ? pendingText : children}
    </button>
  );
}
