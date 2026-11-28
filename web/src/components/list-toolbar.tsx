// Barra de filtros de las listas: formulario GET, funciona sin JavaScript.
import Link from "next/link";
import type { ListFilters } from "@/lib/types";
import { buttonClass, inputClass } from "./ui";

export function ListToolbar({
  action,
  filters,
  extra,
  hidden,
}: {
  action: string;
  filters: ListFilters;
  extra?: { name: string; label: string; value: string; options: [string, string][] }[];
  hidden?: Record<string, string>;
}) {
  const active = Boolean(filters.q || filters.status || filters.source || filters.stageId || filters.view !== "all");
  return (
    <form action={action} className="mb-4 flex flex-wrap items-end gap-3 rounded-lg border border-border bg-surface p-3">
      {hidden
        ? Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)
        : null}
      <div>
        <label htmlFor="f-vista" className="mb-1 block text-sm font-semibold">
          Vista
        </label>
        <select id="f-vista" name="vista" defaultValue={filters.view} className={`${inputClass} h-[34px] w-44`}>
          <option value="all">Todos</option>
          <option value="mine">Míos</option>
          <option value="week">Creados esta semana</option>
        </select>
      </div>
      {extra?.map((f) => (
        <div key={f.name}>
          <label htmlFor={`f-${f.name}`} className="mb-1 block text-sm font-semibold">
            {f.label}
          </label>
          <select id={`f-${f.name}`} name={f.name} defaultValue={f.value} className={`${inputClass} h-[34px] w-48`}>
            <option value="">Cualquiera</option>
            {f.options.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </div>
      ))}
      <div className="min-w-48 flex-1">
        <label htmlFor="f-q" className="mb-1 block text-sm font-semibold">
          Contiene
        </label>
        <input id="f-q" name="q" type="search" defaultValue={filters.q} className={`${inputClass} h-[34px]`} />
      </div>
      <button className={buttonClass("secondary")}>Aplicar</button>
      {active ? (
        <Link href={hidden ? `${action}?${new URLSearchParams(hidden)}` : action} className={buttonClass("ghost")}>
          Quitar filtros
        </Link>
      ) : null}
    </form>
  );
}

export function Count({ n, singular, plural }: { n: number; singular: string; plural: string }) {
  return (
    <p aria-live="polite" className="mb-2 text-sm text-muted">
      {n} {n === 1 ? singular : plural}
    </p>
  );
}
