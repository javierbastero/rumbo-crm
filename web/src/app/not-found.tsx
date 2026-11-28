import { ButtonLink, EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <EmptyState title="No encontramos ese registro">
      <p className="mb-4">Puede que se haya borrado o que el enlace esté mal.</p>
      <ButtonLink href="/">Volver al inicio</ButtonLink>
    </EmptyState>
  );
}
