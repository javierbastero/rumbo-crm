"use client";

import type { FormState } from "@/lib/actions";
import { industries, leadSources, leadStatusLabels, ratingLabels } from "@/lib/rules";
import type { Lead } from "@/lib/types";
import { ActionForm, SelectField, Submit, TextAreaField, TextField } from "./form";
import { OwnerField, type Option } from "./record-forms";
import { ButtonLink } from "./ui";

export function LeadForm({
  action,
  lead,
  cancelHref,
  owners,
}: {
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  lead?: Lead;
  cancelHref: string;
  /** Solo al editar: el equipo, para reasignar. */
  owners?: Option[];
}) {
  const statuses = Object.entries(leadStatusLabels).filter(([k]) => k !== "converted") as [string, string][];
  return (
    <ActionForm action={action} className="space-y-6">
      {lead ? <input type="hidden" name="id" value={lead.id} /> : null}
      <fieldset className="space-y-4">
        <legend className="mb-2 text-md font-semibold">Persona</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField name="firstName" label="Nombre" defaultValue={lead?.firstName} autoComplete="off" autoFocus />
          <TextField name="lastName" label="Apellidos" required defaultValue={lead?.lastName} autoComplete="off" />
          <TextField name="title" label="Cargo" defaultValue={lead?.title} />
          <TextField name="email" label="Correo" type="email" inputMode="email" defaultValue={lead?.email} />
          <TextField name="phone" label="Teléfono" type="tel" defaultValue={lead?.phone} />
          <TextField name="mobile" label="Móvil" type="tel" defaultValue={lead?.mobile} />
        </div>
      </fieldset>
      <fieldset className="space-y-4">
        <legend className="mb-2 text-md font-semibold">Empresa</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            name="company"
            label="Empresa"
            required
            defaultValue={lead?.company}
            hint="Al convertir el lead, se usa para crear la cuenta o encontrar la que ya existe."
          />
          <TextField name="website" label="Web" defaultValue={lead?.website} />
          <SelectField
            name="industry"
            label="Sector"
            placeholder="Sin indicar"
            defaultValue={lead?.industry}
            options={industries.map((i) => [i, i])}
          />
          <TextField name="city" label="Ciudad" defaultValue={lead?.city} />
          <TextField name="country" label="País" defaultValue={lead?.country ?? "España"} />
        </div>
      </fieldset>
      <fieldset className="space-y-4">
        <legend className="mb-2 text-md font-semibold">Seguimiento</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <SelectField name="status" label="Estado" defaultValue={lead?.status ?? "new"} options={statuses} />
          <SelectField
            name="leadSource"
            label="Origen"
            placeholder="Sin indicar"
            defaultValue={lead?.leadSource}
            options={leadSources.map((s) => [s, s])}
          />
          <SelectField
            name="rating"
            label="Valoración"
            placeholder="Sin valorar"
            defaultValue={lead?.rating ?? ""}
            options={Object.entries(ratingLabels) as [string, string][]}
          />
        </div>
        {lead && owners ? <OwnerField owners={owners} value={lead.ownerId} /> : null}
        <TextAreaField name="description" label="Descripción" defaultValue={lead?.description} />
      </fieldset>
      <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
        <ButtonLink href={cancelHref} variant="secondary">
          Cancelar
        </ButtonLink>
        <Submit>{lead ? "Guardar cambios" : "Crear lead"}</Submit>
      </div>
    </ActionForm>
  );
}
