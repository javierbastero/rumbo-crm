"use client";

import { createDealAction } from "@/lib/actions";
import type { Stage } from "@/lib/types";
import { ActionForm, SelectField, Submit, TextAreaField, TextField } from "./form";
import { ButtonLink } from "./ui";

export function DealForm({
  stages,
  accounts,
  contacts,
  defaults,
  cancelHref,
}: {
  stages: Stage[];
  accounts: [string, string][];
  contacts: [string, string][];
  defaults: { accountId?: string; contactId?: string; closingDate: string };
  cancelHref: string;
}) {
  return (
    <ActionForm action={createDealAction} className="space-y-4">
      <TextField name="name" label="Nombre de la oportunidad" required autoFocus />
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField name="amount" label="Importe (€)" inputMode="decimal" placeholder="0" hint="Sin puntos de miles: 12500" />
        <TextField name="closingDate" label="Cierre previsto" type="date" required defaultValue={defaults.closingDate} />
        <SelectField
          name="stageId"
          label="Etapa"
          required
          defaultValue={stages[0]?.id}
          options={stages.map((s) => [s.id, `${s.name} (${s.probability} %)`])}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField name="accountId" label="Cuenta" placeholder="Sin cuenta" defaultValue={defaults.accountId} options={accounts} />
        <SelectField name="contactId" label="Contacto" placeholder="Sin contacto" defaultValue={defaults.contactId} options={contacts} />
      </div>
      <TextField name="nextStep" label="Siguiente paso" />
      <TextAreaField name="description" label="Descripción" />
      <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
        <ButtonLink href={cancelHref} variant="secondary">
          Cancelar
        </ButtonLink>
        <Submit>Crear oportunidad</Submit>
      </div>
    </ActionForm>
  );
}
