import { ButtonLink, EmptyState } from "./ui";

/** Ficha de un registro que no existe (borrado o enlace mal copiado).
 *  Se muestra en lugar de lanzar notFound() dentro de un <Suspense> ya enviado,
 *  que provocaba un error intermitente en el navegador (React #419). */
export function RecordMissing({ backHref, backLabel }: { backHref: string; backLabel: string }) {
  return (
    <EmptyState title="No encontramos ese registro">
      <p className="mb-4">Puede que se haya borrado o que el enlace esté mal.</p>
      <ButtonLink href={backHref}>{backLabel}</ButtonLink>
    </EmptyState>
  );
}
