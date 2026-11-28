import { createLead, expect, test, unique } from "./fixtures";

test.describe("F04 Actividades", () => {
  test("F04-H1 tarea en un lead y completarla (F04-H2)", async ({ page, checkA11y }) => {
    const id = unique();
    await createLead(page, { last: `Act ${id}`, company: `Actividades ${id}` });
    await page.getByRole("button", { name: "+ Registrar actividad" }).click();
    const dialog = page.getByRole("dialog", { name: "Nueva actividad" });
    await expect(dialog).toBeVisible();
    await checkA11y();
    await dialog.getByLabel("Asunto").fill(`Enviar propuesta ${id}`);
    await dialog.getByRole("button", { name: "Guardar actividad" }).click();
    await expect(dialog).toBeHidden();
    const open = page.getByRole("region", { name: /Actividades abiertas/ });
    await expect(open.getByText(`Enviar propuesta ${id}`)).toBeVisible();
    await page.getByRole("button", { name: `Marcar como hecha: Enviar propuesta ${id}` }).click();
    const closed = page.getByRole("region", { name: /Actividades cerradas/ });
    await expect(closed.getByText(`Enviar propuesta ${id}`)).toBeVisible();
  });

  test("F04-E1 llamada ya hecha va a cerradas", async ({ page }) => {
    const id = unique();
    await createLead(page, { last: `Llamada ${id}`, company: `Llamadas ${id}` });
    await page.getByRole("button", { name: "+ Registrar actividad" }).click();
    const dialog = page.getByRole("dialog", { name: "Nueva actividad" });
    await dialog.getByText("Llamada", { exact: true }).click();
    await dialog.getByLabel("Asunto").fill(`Primera llamada ${id}`);
    await dialog.getByLabel("Minutos").fill("12");
    await expect(dialog.getByLabel("La llamada ya se hizo")).toBeChecked();
    await dialog.getByRole("button", { name: "Guardar actividad" }).click();
    const closed = page.getByRole("region", { name: /Actividades cerradas/ });
    await expect(closed.getByText(`Primera llamada ${id}`)).toBeVisible();
    await expect(closed.getByText("12 min", { exact: false })).toBeVisible();
  });

  test("F04-E2 reunión que acaba antes de empezar", async ({ page }) => {
    const id = unique();
    await createLead(page, { last: `Reunión ${id}`, company: `Reuniones ${id}` });
    await page.getByRole("button", { name: "+ Registrar actividad" }).click();
    const dialog = page.getByRole("dialog", { name: "Nueva actividad" });
    await dialog.getByText("Reunión", { exact: true }).click();
    await dialog.getByLabel("Asunto").fill(`Demo ${id}`);
    await dialog.getByLabel("Empieza").fill("2027-03-10T12:00");
    await dialog.getByLabel("Termina").fill("2027-03-10T11:00");
    await dialog.getByRole("button", { name: "Guardar actividad" }).click();
    await expect(dialog.getByText("El final tiene que ser después del inicio.")).toBeVisible();
  });
});

test.describe("F05 Notas", () => {
  test("F05-H1 añadir nota y F05-N1 nota vacía", async ({ page }) => {
    const id = unique();
    await createLead(page, { last: `Notas ${id}`, company: `Notas ${id}` });
    await page.getByRole("button", { name: "Añadir nota" }).click();
    await expect(page.getByText("La nota está vacía.")).toBeVisible();
    await page.getByLabel("Nueva nota").fill(`Quieren cambiar de proveedor ${id}`);
    await page.getByRole("button", { name: "Añadir nota" }).click();
    await expect(page.getByText(`Quieren cambiar de proveedor ${id}`)).toBeVisible();
    await expect(page.getByLabel("Nueva nota")).toHaveValue("");
  });
});

test.describe("F06 Búsqueda global", () => {
  test("F06-H1 sin tilde encuentra con tilde", async ({ page, checkA11y }) => {
    const id = unique();
    await createLead(page, { last: `Búsqueda ${id}`, company: `Cerámicas ${id}` });
    await page.getByLabel("Buscar en todo el CRM").fill(`ceramicas ${id}`);
    await page.getByLabel("Buscar en todo el CRM").press("Enter");
    await expect(page).toHaveURL(/\/buscar\?q=/);
    await expect(page.getByRole("region", { name: /Leads \(1\)/ })).toBeVisible();
    await checkA11y();
  });

  test("F06-E1 sin resultados", async ({ page }) => {
    await page.goto("/buscar?q=zzzzzzzz");
    await expect(page.getByText("No hay nada que coincida con «zzzzzzzz».")).toBeVisible();
  });
});
