import { createLead, expect, test, unique } from "./fixtures";

/** Crea un lead y lo convierte con oportunidad. Devuelve la ruta y el nombre de la oportunidad. */
async function newDeal(page: Parameters<typeof createLead>[0]) {
  const id = unique();
  await createLead(page, { last: `Embudo ${id}`, company: `Embudo ${id}` });
  await page.getByRole("link", { name: "Convertir" }).click();
  const name = `Oportunidad ${id}`;
  await page.getByLabel("Nombre de la oportunidad").fill(name);
  await page.getByLabel("Importe (€)").fill("1000");
  await page.getByRole("button", { name: "Convertir" }).click();
  await expect(page).toHaveURL(/\/oportunidades\//);
  return { path: new URL(page.url()).pathname, name };
}

test.describe("F03 Mover por el embudo", () => {
  test("F03-H1 barra de etapas hasta Ganada, con historial", async ({ page, checkA11y }) => {
    await newDeal(page);
    await checkA11y();
    await page.getByRole("button", { name: /^Propuesta/ }).click();
    await expect(page.getByRole("button", { name: /^Propuesta/ })).toHaveAttribute("aria-current", "step");
    await page.getByRole("button", { name: /^Ganada/ }).click();
    await expect(page.getByText(/^Ganada el/)).toBeVisible();
    await expect(page.getByText(/Calificación → Propuesta/)).toBeVisible();
    await expect(page.getByText(/Propuesta → Ganada/)).toBeVisible();
  });

  test("F03-H2 kanban sin ratón: selector Mover", async ({ page, checkA11y }) => {
    const deal = await newDeal(page);
    await page.goto("/oportunidades");
    await checkA11y();
    const select = page.getByLabel(`Mover «${deal.name}» a`);
    await select.selectOption({ label: "Negociación" });
    await select.locator("xpath=..").getByRole("button", { name: "Mover" }).click();
    await expect(page.getByRole("region", { name: "Negociación" }).getByRole("link", { name: deal.name })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("region", { name: "Negociación" }).getByRole("link", { name: deal.name })).toBeVisible();
  });

  test("F03-E1 arrastrar y soltar", async ({ page }) => {
    const deal = await newDeal(page);
    await page.goto("/oportunidades");
    const card = page.locator("[data-deal]").filter({ hasText: deal.name });
    // El arrastre solo funciona cuando la página ya es interactiva.
    await page.waitForLoadState("networkidle");
    await card.dragTo(page.getByRole("region", { name: "Análisis de necesidades" }));
    await expect(page.getByRole("region", { name: "Análisis de necesidades" }).getByRole("link", { name: deal.name })).toBeVisible();
    // F03-E3: recargar a mitad no pierde el cambio.
    await page.reload();
    await expect(page.getByRole("region", { name: "Análisis de necesidades" }).getByRole("link", { name: deal.name })).toBeVisible();
  });

  test("F03-E2 marcar como perdida con motivo", async ({ page }) => {
    await newDeal(page);
    await page.getByText("Marcar como perdida…").click();
    await page.getByLabel("Motivo").selectOption("Precio");
    await page.getByRole("button", { name: "Marcar como perdida", exact: true }).click();
    await expect(page.getByText("Perdida: Precio.", { exact: false })).toBeVisible();
  });

  test("F03-E4 perder desde el kanban pide motivo", async ({ page }) => {
    const deal = await newDeal(page);
    await page.goto("/oportunidades");
    const select = page.getByLabel(`Mover «${deal.name}» a`);
    await select.selectOption({ label: "Perdida" });
    await select.locator("xpath=..").getByRole("button", { name: "Mover" }).click();
    const dialog = page.getByRole("dialog", { name: "¿Por qué se perdió?" });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel("Motivo").selectOption("Sin respuesta");
    await dialog.getByRole("button", { name: "Marcar como perdida" }).click();
    await expect(page.getByRole("region", { name: "Perdida" }).getByRole("link", { name: deal.name })).toBeVisible();
    await page.getByRole("link", { name: deal.name }).click();
    await expect(page.getByText("Perdida: Sin respuesta.", { exact: false })).toBeVisible();
  });
});

