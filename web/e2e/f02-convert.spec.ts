import { createLead, expect, test, unique } from "./fixtures";

test.describe("F02 Convertir lead", () => {
  test("F02-H1 convertir con oportunidad", async ({ page, checkA11y }) => {
    const id = unique();
    const leadPath = await createLead(page, {
      first: "Begoña",
      last: `Conv ${id}`,
      company: `Cerámicas Conv ${id}`,
      email: `b.${id}@ejemplo.test`,
    });
    await page.getByRole("link", { name: "Convertir" }).click();
    await expect(page.getByText(`se crea una nueva, «Cerámicas Conv ${id}»`)).toBeVisible();
    await checkA11y();
    await page.getByLabel("Importe (€)").fill("18500");
    await page.getByRole("button", { name: "Convertir" }).click();
    await expect(page.getByText(/Lead convertido/)).toBeVisible();
    await expect(page).toHaveURL(/\/oportunidades\/[\w-]+/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(`Cerámicas Conv ${id}`);
    await expect(page.getByText("18.500 €").first()).toBeVisible();
    // El lead queda convertido y sin botón de convertir.
    await page.goto(leadPath);
    await expect(page.getByText(/^Convertido el/)).toBeVisible();
    await expect(page.getByRole("link", { name: "Convertir" })).toHaveCount(0);
  });

  test("F02-E1 empresa existente: se reutiliza, sin duplicar", async ({ page }) => {
    const id = unique();
    await createLead(page, { last: `Reuso ${id}`, company: "talleres arrieta" });
    await page.getByRole("link", { name: "Convertir" }).click();
    await expect(page.getByText("se usará esa, sin duplicarla")).toBeVisible();
    await page.getByLabel("Crear también una oportunidad").uncheck();
    await page.getByRole("button", { name: "Convertir" }).click();
    await expect(page).toHaveURL(/\/contactos\//);
    await expect(page.getByRole("link", { name: "Talleres Arrieta" }).first()).toBeVisible();
    await page.goto("/cuentas?q=arrieta");
    await expect(page.getByText("1 cuenta", { exact: true })).toBeVisible();
  });

  test("F02-E2 las notas del lead pasan al contacto", async ({ page }) => {
    const id = unique();
    await createLead(page, { last: `Nota ${id}`, company: `Notas ${id}` });
    await page.getByLabel("Nueva nota").fill(`Recordatorio ${id}`);
    await page.getByRole("button", { name: "Añadir nota" }).click();
    await expect(page.getByText(`Recordatorio ${id}`)).toBeVisible();
    await page.getByRole("link", { name: "Convertir" }).click();
    await page.getByLabel("Crear también una oportunidad").uncheck();
    await page.getByRole("button", { name: "Convertir" }).click();
    await expect(page).toHaveURL(/\/contactos\//);
    await expect(page.getByText(`Recordatorio ${id}`).filter({ visible: true })).toBeVisible();
  });

  test("F02-N1 no se puede convertir dos veces", async ({ page }) => {
    const id = unique();
    const leadPath = await createLead(page, { last: `Dos ${id}`, company: `Dos veces ${id}` });
    await page.goto(`${leadPath}/convertir`);
    await page.getByLabel("Crear también una oportunidad").uncheck();
    await page.getByRole("button", { name: "Convertir" }).click();
    await expect(page).toHaveURL(/\/contactos\//);
    await page.goto(`${leadPath}/convertir`);
    await expect(page).toHaveURL(new RegExp(`${leadPath}$`));
  });

  test("F02-N2 oportunidad sin nombre no convierte", async ({ page }) => {
    const id = unique();
    const leadPath = await createLead(page, { last: `Sin ${id}`, company: `Sin nombre ${id}` });
    await page.goto(`${leadPath}/convertir`);
    await page.getByLabel("Nombre de la oportunidad").fill("");
    await page.getByRole("button", { name: "Convertir" }).click();
    await expect(page.getByText("Pon un nombre a la oportunidad.")).toBeVisible();
    await page.goto(leadPath);
    await expect(page.getByRole("link", { name: "Convertir" })).toBeVisible();
  });
});
