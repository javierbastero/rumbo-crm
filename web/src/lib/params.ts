import type { ListFilters, ListView } from "./types";

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
export type IdParams = Promise<{ id: string }>;

export function one(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export function listFilters(sp: Record<string, string | string[] | undefined>): ListFilters {
  const view = one(sp.vista);
  return {
    view: (["all", "mine", "week"] as ListView[]).includes(view as ListView) ? (view as ListView) : "all",
    q: one(sp.q).slice(0, 100),
    status: one(sp.estado),
    source: one(sp.origen),
    stageId: one(sp.etapa),
  };
}

export const flashMessages: Record<string, string> = {
  creado: "Lead creado.",
  guardado: "Cambios guardados.",
  convertido: "Lead convertido. Ya tienes el contacto, la cuenta y, si lo pediste, la oportunidad.",
  creada: "Oportunidad creada.",
  empresa: "Empresa creada. Ya puedes invitar a tu equipo desde «Equipo».",
  clave: "Contraseña cambiada.",
  borrado: "Registro borrado, con sus actividades y notas.",
};
