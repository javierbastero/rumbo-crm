// ALMACÉN PROVISIONAL. Un archivo JSON en web/.data/db.json, para construir y
// probar pantallas sin base de datos real. replica-backend lo sustituye por
// Supabase (replica/schema.sql); las firmas de data.ts no cambian.
import { promises as fs } from "node:fs";
import path from "node:path";
import { connection } from "next/server";
import { seedDb } from "./seed";
import type { Db } from "./types";

// Las pruebas automáticas usan su propia carpeta (RUMBO_DATA_DIR) y no tocan la tuya.
const DIR = path.join(process.cwd(), process.env.RUMBO_DATA_DIR || ".data");
const FILE = path.join(DIR, "db.json");

async function writeDb(db: Db): Promise<void> {
  await fs.mkdir(DIR, { recursive: true });
  const tmp = `${FILE}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tmp, FILE);
}

async function load(): Promise<Db> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8")) as Db;
  } catch {
    const db = seedDb();
    await writeDb(db);
    return db;
  }
}

/** Lectura por petición (los datos cambian: nunca entran en la parte estática). */
export async function readDb(): Promise<Db> {
  await connection();
  return load();
}

// Una escritura cada vez, para que dos peticiones no se pisen.
let queue: Promise<unknown> = Promise.resolve();

export function mutate<T>(fn: (db: Db) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const db = await load();
    const result = await fn(db);
    await writeDb(db);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}
