import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CreateOrgForm } from "@/components/auth-forms";
import { Skeleton } from "@/components/ui";
import { getAuthState } from "@/lib/data";

export const metadata: Metadata = { title: "Tu empresa" };

async function Gate() {
  const state = await getAuthState();
  if (!state.signedIn) redirect("/acceso");
  if (state.hasOrg) redirect("/");
  return (
    <>
      <p className="mb-4 text-muted">
        Has entrado como <strong className="text-text">{state.email}</strong>. Crea la empresa de tu equipo; serás su
        administradora y podrás invitar a tus compañeros.
      </p>
      <CreateOrgForm />
      <p className="mt-4 text-sm text-muted">
        ¿Te iban a invitar? Pide a quien administra la empresa que te invite con este mismo correo y vuelve a entrar.
      </p>
    </>
  );
}

export default function OrgPage() {
  return (
    <>
      <h1 className="mb-1 text-xl font-bold">Tu empresa</h1>
      <Suspense fallback={<Skeleton rows={3} />}>
        <Gate />
      </Suspense>
    </>
  );
}
