import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignInForm } from "@/components/auth-forms";
import { Notice, Skeleton } from "@/components/ui";
import { one, type SearchParams } from "@/lib/params";

export const metadata: Metadata = { title: "Entrar" };

async function Messages({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const volver = one(sp.volver);
  const safe = volver.startsWith("/") && !volver.startsWith("//") ? volver : "/";
  return (
    <>
      {one(sp.enviado) ? (
        <div className="mb-4">
          <Notice tone="success">
            Te hemos enviado un correo para confirmar tu cuenta. Abre el enlace y vuelve aquí para entrar.
          </Notice>
        </div>
      ) : null}
      {one(sp.error) ? (
        <div className="mb-4">
          <Notice tone="danger">Ese enlace no es válido o ha caducado. Pide otro.</Notice>
        </div>
      ) : null}
      <SignInForm volver={safe} />
    </>
  );
}

export default function SignInPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <h1 className="mb-4 text-xl font-bold">Entrar</h1>
      <Suspense fallback={<Skeleton rows={3} />}>
        <Messages searchParams={searchParams} />
      </Suspense>
      <div className="mt-6 space-y-2 border-t border-border pt-4 text-sm">
        <p>
          ¿Aún no tienes cuenta?{" "}
          <Link href="/registro" className="font-semibold text-accent hover:underline">
            Crear una
          </Link>
        </p>
        <p>
          <Link href="/recuperar" className="text-accent hover:underline">
            He olvidado mi contraseña
          </Link>
        </p>
      </div>
    </>
  );
}
