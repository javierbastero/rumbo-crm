import { expect, test, unique } from "./fixtures";

// Mejoras M1 y M2 de replica/fixes.md (salidas de las reseñas de usuarios del original).
// Datos de ejemplo: Iker Arrieta Goñi, teléfono 944 000 101.

test.describe("M1 Buscar por teléfono", () => {
  for (const q of ["944 000 101", "+34 944000101", "944-00-01-01", "0034944000101"]) {
    test(`M1-H1 búsqueda global «${q}»`, async ({ page }) => {
      await page.goto(`/buscar?q=${encodeURIComponent(q)}`);
      const contacts = page.getByRole("region", { name: /Contactos/ });
      await expect(contacts.getByRole("link", { name: "Iker Arrieta Goñi" })).toBeVisible();
    });
  }

  test("M1-H2 filtro de la lista de contactos por número", async ({ page }) => {
    await page.goto("/contactos?q=944%20000%20101");
    await expect(page.getByText("1 contacto", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Iker Arrieta Goñi" })).toBeVisible();
  });

  test("M1-N1 un número que no existe no encuentra nada", async ({ page }) => {
    await page.goto("/buscar?q=611%20222%20333");
    await expect(page.getByText(/No hay nada que coincida/)).toBeVisible();
  });
});

test.describe("M2 Acciones rápidas en la ficha", () => {
  test("M2-H1 llamar, registrar llamada, tarea y nota desde la ficha", async ({ page, checkA11y }) => {
    const id = unique();
    await page.goto("/contactos");
    await page.getByRole("link", { name: "Iker Arrieta Goñi" }).click();
    const bar = page.getByRole("group", { name: "Acciones rápidas" });
    await expect(bar).toBeVisible();
    await checkA11y();

    // Llamar abre el teléfono con el número del contacto.
    await expect(bar.getByRole("link", { name: /Llamar/ })).toHaveAttribute("href", "tel:944000101");

    // Registrar llamada: el diálogo ya viene como llamada hecha.
    await bar.getByRole("button", { name: "Registrar llamada" }).click();
    const dialog = page.getByRole("dialog", { name: "Nueva actividad" });
    await expect(dialog.getByLabel("La llamada ya se hizo")).toBeChecked();
    await dialog.getByLabel("Asunto").fill(`Llamada rápida ${id}`);
    await dialog.getByRole("button", { name: "Guardar actividad" }).click();
    await expect(
      page.getByRole("region", { name: /Actividades cerradas/ }).getByText(`Llamada rápida ${id}`),
    ).toBeVisible();

    // + Tarea: el diálogo viene como tarea.
    await bar.getByRole("button", { name: "+ Tarea" }).click();
    const taskDialog = page.getByRole("dialog", { name: "Nueva actividad" });
    await expect(taskDialog.getByLabel("Vence")).toBeVisible();
    await taskDialog.getByLabel("Asunto").fill(`Tarea rápida ${id}`);
    await taskDialog.getByRole("button", { name: "Guardar actividad" }).click();
    await expect(
      page.getByRole("region", { name: /Actividades abiertas/ }).getByText(`Tarea rápida ${id}`),
    ).toBeVisible();

    // + Nota: lleva el cursor a la caja de notas.
    await bar.getByRole("link", { name: "+ Nota" }).click();
    await expect(page.getByLabel("Nueva nota")).toBeFocused();
  });

  test("M2-E1 sin teléfono no hay botón de llamar, y en móvil cabe la barra", async ({ page }) => {
    const id = unique();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/leads/nuevo");
    await page.getByLabel("Apellidos").fill(`Sin teléfono ${id}`);
    await page.getByRole("textbox", { name: "Empresa", exact: true }).fill(`Sin tel ${id}`);
    await page.getByRole("button", { name: "Crear lead" }).click();
    const bar = page.getByRole("group", { name: "Acciones rápidas" });
    await expect(bar.getByRole("button", { name: "Registrar llamada" })).toBeVisible();
    await expect(bar.getByRole("link", { name: /Llamar/ })).toHaveCount(0);
    const { scroll, client } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(scroll).toBeLessThanOrEqual(client);
  });
});
