import type { Metadata } from "next";
import { Suspense } from "react";
import { InviteForm, ResendInvitation, TestEmailButton } from "@/components/auth-forms";
import { Avatar, Badge, Button, EmptyState, Notice, PageHeader, Panel, Skeleton } from "@/components/ui";
import { cancelInvitationAction, loadDemoAction, removeMemberAction } from "@/lib/actions";
import { PRODUCT_NAME, formatDate, getSession, isEmpty, listInvitations, listMembers, usingSupabase } from "@/lib/data";
import { emailConfigured } from "@/lib/email";

export const metadata: Metadata = { title: "Equipo" };

async function Team() {
  const [session, members, invitations, empty] = await Promise.all([
    getSession(),
    listMembers(),
    listInvitations(),
    isEmpty(),
  ]);
  const admin = session.role === "admin";

  return (
    <div className="space-y-4">
      {usingSupabase ? null : (
        <Notice tone="warning">
          Modo local: el equipo es de demostración. Al conectar Supabase podrás invitar a personas reales.
        </Notice>
      )}
      <Panel id="members" title={`Personas (${members.length})`}>
        <ul className="divide-y divide-border">
          {members.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-3 py-3">
              <Avatar name={m.name} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  {m.name}
                  {m.id === session.user.id ? <span className="font-normal text-muted"> (tú)</span> : null}
                </p>
                <p className="truncate text-sm text-muted">{m.email}</p>
              </div>
              <Badge tone={m.role === "admin" ? "accent" : "neutral"}>
                {m.role === "admin" ? "Administrador" : "Comercial"}
              </Badge>
              {admin && usingSupabase && m.id !== session.user.id ? (
                <form action={removeMemberAction}>
                  <input type="hidden" name="userId" value={m.id} />
                  <Button variant="ghost" size="sm" aria-label={`Quitar a ${m.name} del equipo`}>
                    Quitar
                  </Button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      </Panel>

      {admin && usingSupabase ? (
        <Panel id="invite" title="Invitar a alguien">
          <p className="mb-3 text-muted">
            {emailConfigured
              ? "Le llegará un correo con el enlace para crear su cuenta."
              : `Guarda su correo y pásale el enlace de registro de ${PRODUCT_NAME}.`}{" "}
            Al crear su cuenta con ese mismo correo entrará directamente en {session.orgName}.
          </p>
          {emailConfigured ? (
            <div className="mb-4">
              <TestEmailButton />
            </div>
          ) : (
            <div className="mb-3">
              <Notice tone="warning">
                El envío de correos aún no está configurado: las invitaciones se guardan, pero no se envían.
              </Notice>
            </div>
          )}
          <InviteForm />
          {invitations.length ? (
            <>
              <h3 className="mt-6 mb-2 font-semibold">Invitaciones pendientes</h3>
              <ul className="divide-y divide-border">
                {invitations.map((i) => (
                  <li key={i.id} className="flex flex-wrap items-start gap-3 py-2">
                    <span className="min-w-0 flex-1 truncate pt-1.5">{i.email}</span>
                    <span className="pt-1.5 text-sm text-muted">desde {formatDate(i.createdAt)}</span>
                    {emailConfigured ? <ResendInvitation email={i.email} /> : null}
                    <form action={cancelInvitationAction}>
                      <input type="hidden" name="id" value={i.id} />
                      <Button variant="ghost" size="sm" aria-label={`Anular la invitación de ${i.email}`}>
                        Anular
                      </Button>
                    </form>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </Panel>
      ) : null}

      {usingSupabase && empty ? (
        <Panel id="demo" title="Datos de ejemplo">
          <EmptyState title="Tu empresa aún no tiene datos">
            <p className="mb-4">
              Puedes cargar empresas, contactos y oportunidades inventados para probar {PRODUCT_NAME}. Quedan a tu nombre y
              se pueden borrar después.
            </p>
            <form action={loadDemoAction}>
              <Button>Cargar datos de ejemplo</Button>
            </form>
          </EmptyState>
        </Panel>
      ) : null}
    </div>
  );
}

export default function TeamPage() {
  return (
    <>
      <PageHeader title="Equipo" subtitle="Quién trabaja en este CRM y con qué permisos." />
      <Suspense fallback={<Skeleton rows={4} />}>
        <Team />
      </Suspense>
    </>
  );
}
