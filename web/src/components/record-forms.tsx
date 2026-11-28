"use client";

// Formularios de edición de contactos, empresas y oportunidades, el selector
// de propietario y el borrado con confirmación.
import { deleteRecordAction, updateAccountAction, updateContactAction, updateDealAction } from "@/lib/actions";
import { industries, relatedTypeLabels } from "@/lib/rules";
import type { Account, Contact, Deal, RelatedType } from "@/lib/types";
import { ActionForm, SelectField, Submit, TextAreaField, TextField } from "./form";
import { ButtonLink } from "./ui";

export type Option = [string, string];

export function OwnerField({ owners, value }: { owners: Option[]; value: string | null }) {
  return (
    <SelectField name="ownerId" label="Asignado a" placeholder="Sin asignar" defaultValue={value ?? ""} options={owners} />
  );
}

function Actions({ cancelHref }: { cancelHref: string }) {
  return (
    <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
      <ButtonLink href={cancelHref} variant="secondary">
        Cancelar
      </ButtonLink>
      <Submit>Guardar cambios</Submit>
    </div>
  );
}

export function ContactForm({ contact, accounts, owners }: { contact: Contact; accounts: Option[]; owners: Option[] }) {
  return (
    <ActionForm action={updateContactAction} className="space-y-4">
      <input type="hidden" name="id" value={contact.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="firstName" label="Nombre" defaultValue={contact.firstName} autoFocus />
        <TextField name="lastName" label="Apellidos" required defaultValue={contact.lastName} />
        <TextField name="title" label="Cargo" defaultValue={contact.title} />
        <SelectField name="accountId" label="Empresa" placeholder="Sin empresa" defaultValue={contact.accountId ?? ""} options={accounts} />
        <TextField name="email" label="Correo" type="email" inputMode="email" defaultValue={contact.email} />
        <TextField name="phone" label="Teléfono" type="tel" defaultValue={contact.phone} />
        <TextField name="mobile" label="Móvil" type="tel" defaultValue={contact.mobile} />
        <TextField name="city" label="Ciudad" defaultValue={contact.city} />
        <TextField name="country" label="País" defaultValue={contact.country} />
        <OwnerField owners={owners} value={contact.ownerId} />
      </div>
      <TextAreaField name="description" label="Descripción" defaultValue={contact.description} />
      <Actions cancelHref={`/contactos/${contact.id}`} />
    </ActionForm>
  );
}

export function AccountForm({ account, owners }: { account: Account; owners: Option[] }) {
  return (
    <ActionForm action={updateAccountAction} className="space-y-4">
      <input type="hidden" name="id" value={account.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField name="name" label="Nombre de la empresa" required defaultValue={account.name} autoFocus />
        <TextField name="website" label="Web" defaultValue={account.website} />
        <TextField name="phone" label="Teléfono" type="tel" defaultValue={account.phone} />
        <SelectField
          name="industry"
          label="Sector"
          placeholder="Sin indicar"
          defaultValue={account.industry}
          options={industries.map((i) => [i, i])}
        />
        <TextField
          name="employees"
          label="Empleados"
          type="number"
          inputMode="numeric"
          defaultValue={account.employees?.toString() ?? ""}
        />
        <TextField name="city" label="Ciudad" defaultValue={account.city} />
        <TextField name="country" label="País" defaultValue={account.country} />
        <OwnerField owners={owners} value={account.ownerId} />
      </div>
      <TextAreaField name="description" label="Descripción" defaultValue={account.description} />
      <Actions cancelHref={`/cuentas/${account.id}`} />
    </ActionForm>
  );
}

export function DealEditForm({
  deal,
  accounts,
  contacts,
  owners,
}: {
  deal: Deal;
  accounts: Option[];
  contacts: Option[];
  owners: Option[];
}) {
  return (
    <ActionForm action={updateDealAction} className="space-y-4">
      <input type="hidden" name="id" value={deal.id} />
      <TextField name="name" label="Nombre de la oportunidad" required defaultValue={deal.name} autoFocus />
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField
          name="amount"
          label="Importe (€)"
          inputMode="decimal"
          defaultValue={String(deal.amountCents / 100)}
          hint="Sin puntos de miles: 12500"
        />
        <TextField name="closingDate" label="Cierre previsto" type="date" required defaultValue={deal.closingDate} />
        <OwnerField owners={owners} value={deal.ownerId} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField name="accountId" label="Empresa" placeholder="Sin empresa" defaultValue={deal.accountId ?? ""} options={accounts} />
        <SelectField name="contactId" label="Contacto" placeholder="Sin contacto" defaultValue={deal.contactId ?? ""} options={contacts} />
      </div>
      <TextField name="nextStep" label="Siguiente paso" defaultValue={deal.nextStep} />
      <TextAreaField name="description" label="Descripción" defaultValue={deal.description} />
      <p className="text-sm text-muted">La etapa se cambia desde la ficha, con la barra de etapas, para que quede en el historial.</p>
      <Actions cancelHref={`/oportunidades/${deal.id}`} />
    </ActionForm>
  );
}

const consequences: Record<RelatedType, string> = {
  lead: "Se borran también sus actividades y notas.",
  contact: "Se borran sus actividades y notas. Sus oportunidades se conservan, sin contacto.",
  account: "Se borran sus actividades y notas. Sus contactos y oportunidades se conservan, sin empresa.",
  deal: "Se borran también sus actividades, notas e historial de etapas.",
};

/** "Eliminar…" se despliega y pide confirmar. Sin ventanas emergentes del navegador. */
export function DeleteRecord({ type, id, name }: { type: RelatedType; id: string; name: string }) {
  return (
    <details className="group relative">
      <summary className="inline-flex h-[34px] cursor-pointer list-none items-center rounded-md px-3.5 font-semibold text-danger hover:bg-danger-soft">
        Eliminar…
      </summary>
      <div className="absolute right-0 z-20 mt-1 w-80 rounded-md border border-border bg-surface p-4 shadow-pop">
        <ActionForm action={deleteRecordAction} className="space-y-3">
          <input type="hidden" name="type" value={type} />
          <input type="hidden" name="id" value={id} />
          <p className="font-semibold">
            ¿Eliminar {relatedTypeLabels[type].toLowerCase()} «{name}»?
          </p>
          <p className="text-sm text-muted">{consequences[type]} No se puede deshacer.</p>
          <Submit variant="danger" pendingText="Eliminando…">
            Sí, eliminar
          </Submit>
        </ActionForm>
      </div>
    </details>
  );
}
