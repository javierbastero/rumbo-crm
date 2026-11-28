"use client";

import { useCallback, useId, useRef, useState } from "react";
import { createActivityAction } from "@/lib/actions";
import { activityTypeLabels, callDirectionLabels, priorityLabels } from "@/lib/rules";
import type { ActivityType, RelatedType } from "@/lib/types";
import { ActionForm, SelectField, Submit, TextAreaField, TextField } from "./form";
import { buttonClass } from "./ui";

function localNow(plusMinutes = 0) {
  const d = new Date(Date.now() + plusMinutes * 60_000);
  d.setSeconds(0, 0);
  const off = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - off).toISOString().slice(0, 16);
}

/** Botón "Registrar actividad" + diálogo con el formulario (tarea, llamada o reunión). */
export function ActivityDialog({
  relatedType,
  relatedId,
  relatedName,
  initialType = "task",
  label = "+ Registrar actividad",
  primary = false,
}: {
  relatedType: RelatedType;
  relatedId: string;
  relatedName: string;
  initialType?: ActivityType;
  /** Texto del botón que abre el diálogo. */
  label?: string;
  primary?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [type, setType] = useState<ActivityType>(initialType);
  const [formKey, setFormKey] = useState(0);
  const close = useCallback(() => {
    ref.current?.close();
    setFormKey((k) => k + 1);
  }, []);

  return (
    <>
      <button
        type="button"
        className={buttonClass(primary ? "primary" : "secondary", "sm")}
        onClick={() => {
          setType(initialType);
          ref.current?.showModal();
        }}
      >
        {label}
      </button>
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        className="m-auto w-[min(560px,calc(100vw-2rem))] rounded-lg border border-border bg-surface p-0 text-text shadow-pop"
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-3">
          <h2 id={titleId} className="text-md font-semibold">
            Nueva actividad
          </h2>
          <button type="button" onClick={close} className={buttonClass("ghost", "sm")} aria-label="Cerrar">
            ✕
          </button>
        </div>
        <div className="max-h-[75vh] overflow-y-auto px-5 py-4">
          <p className="mb-4 text-sm text-muted">
            Ligada a: <strong className="text-text">{relatedName}</strong>
          </p>
          <fieldset className="mb-4">
            <legend className="mb-1 text-sm font-semibold">Tipo</legend>
            <div className="flex gap-2" role="radiogroup">
              {(Object.keys(activityTypeLabels) as ActivityType[]).map((t) => (
                <label
                  key={t}
                  className={`cursor-pointer rounded-md border px-3 py-1.5 font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus ${
                    type === t ? "border-accent bg-accent-soft text-accent-strong" : "border-border-input"
                  }`}
                >
                  <input
                    type="radio"
                    name="activity-type-ui"
                    value={t}
                    checked={type === t}
                    onChange={() => setType(t)}
                    className="sr-only"
                  />
                  {activityTypeLabels[t]}
                </label>
              ))}
            </div>
          </fieldset>
          <ActionForm key={`${formKey}-${type}`} action={createActivityAction} onDone={close}>
            <input type="hidden" name="type" value={type} />
            <input type="hidden" name="relatedType" value={relatedType} />
            <input type="hidden" name="relatedId" value={relatedId} />
            <TextField
              name="subject"
              label="Asunto"
              required
              autoFocus
              placeholder={type === "call" ? "Llamada de seguimiento" : type === "meeting" ? "Demo del producto" : "Enviar propuesta"}
            />
            {type === "task" ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField name="dueAt" label="Vence" type="datetime-local" defaultValue={localNow(24 * 60)} />
                <SelectField
                  name="priority"
                  label="Prioridad"
                  defaultValue="normal"
                  options={Object.entries(priorityLabels) as [string, string][]}
                />
              </div>
            ) : null}
            {type === "meeting" ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField name="startAt" label="Empieza" type="datetime-local" required defaultValue={localNow(60)} />
                  <TextField name="endAt" label="Termina" type="datetime-local" required defaultValue={localNow(120)} />
                </div>
                <TextField name="location" label="Lugar" placeholder="Oficina del cliente, videollamada…" />
              </>
            ) : null}
            {type === "call" ? (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <SelectField
                    name="callDirection"
                    label="Sentido"
                    defaultValue="outbound"
                    options={Object.entries(callDirectionLabels) as [string, string][]}
                  />
                  <TextField name="startAt" label="Cuándo" type="datetime-local" defaultValue={localNow()} />
                  <TextField name="callDurationMin" label="Minutos" type="number" inputMode="numeric" />
                </div>
                <TextField name="callResult" label="Resultado" placeholder="Interesado, volver a llamar…" />
              </>
            ) : null}
            <TextAreaField name="description" label="Detalles" rows={3} />
            <label className="flex items-center gap-2">
              <input type="checkbox" name="done" defaultChecked={type === "call"} className="size-4 accent-accent" />
              {type === "call" ? "La llamada ya se hizo" : "Ya está hecha"}
            </label>
            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <button type="button" onClick={close} className={buttonClass("secondary")}>
                Cancelar
              </button>
              <Submit>Guardar actividad</Submit>
            </div>
          </ActionForm>
        </div>
      </dialog>
    </>
  );
}
