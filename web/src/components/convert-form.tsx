"use client";

import { useState } from "react";
import { convertLeadAction } from "@/lib/actions";
import type { Stage } from "@/lib/types";
import { ActionForm, SelectField, Submit, TextField } from "./form";
import { ButtonLink } from "./ui";

export function ConvertForm({
  leadId,
  defaultDealName,
  defaultClosingDate,
  stages,
}: {
  leadId: string;
  defaultDealName: string;
  defaultClosingDate: string;
  stages: Stage[];
}) {
  const [createDeal, setCreateDeal] = useState(true);
  const openStages = stages.filter((s) => s.category === "open");
  return (
    <ActionForm action={convertLeadAction} className="space-y-4">
      <input type="hidden" name="leadId" value={leadId} />
      <label className="flex items-center gap-2 font-semibold">
        <input
          type="checkbox"
          name="createDeal"
          checked={createDeal}
          onChange={(e) => setCreateDeal(e.target.checked)}
          className="size-4 accent-accent"
        />
        Crear también una oportunidad
      </label>
      {createDeal ? (
        <fieldset className="space-y-4 rounded-md border border-border p-4">
          <legend className="px-1 text-sm font-semibold">Oportunidad</legend>
          <TextField name="name" label="Nombre de la oportunidad" required defaultValue={defaultDealName} />
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField
              name="amount"
              label="Importe (€)"
              inputMode="decimal"
              placeholder="0"
              hint="Sin puntos de miles: 12500"
            />
            <TextField name="closingDate" label="Cierre previsto" type="date" required defaultValue={defaultClosingDate} />
            <SelectField
              name="stageId"
              label="Etapa"
              required
              defaultValue={openStages[0]?.id}
              options={openStages.map((s) => [s.id, `${s.name} (${s.probability} %)`])}
            />
          </div>
        </fieldset>
      ) : null}
      <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
        <ButtonLink href={`/leads/${leadId}`} variant="secondary">
          Cancelar
        </ButtonLink>
        <Submit pendingText="Convirtiendo…">Convertir</Submit>
      </div>
    </ActionForm>
  );
}
