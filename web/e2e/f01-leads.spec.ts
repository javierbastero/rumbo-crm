import { createLead, expect, test, unique } from "./fixtures";

test.describe("F01 Alta de lead", () => {
  test("F01-H1 crear un lead y verlo en la lista", async ({ page, checkA11y }) => {
    const id = unique();
    await page.goto("/leads/nuevo");
    await checkA11y();
    const path = await createLead(page, {
      first: "Marta",
      last: `Prueba ${id}`,
      company: `Empresa ${id}`,
      email: `marta.${id}@ejemplo.test`,
    });
    expect(path).toMatch(/^\/leads\/[\w-]+$/);
    await expect(page.getByRole("heading", { level: 1, name: `Marta Prueba ${id}` })).toBeVisible();
    await checkA11y();
    await page.goto(`/leads?q=${id}`);
    await expect(page.getByRole("link", { name: `Marta Prueba ${id}` })).toBeVisible();
  });

  test("F01-E1 sin apellidos ni empresa no se crea", async ({ page }) => {
    await page.goto("/leads/nuevo");
    await page.getByRole("button", { name: "Crear lead" }).click();
    await expect(page.getByText("Escribe el apellido.")).toBeVisible();
    await expect(page.getByText("Escribe la empresa.")).toBeVisible();
    await expect(page).toHaveURL(/\/leads\/nuevo$/);
    await expect(page.getByLabel("Apellidos")).toHaveAttribute("aria-invalid", "true");
  });

  test("F01-E2 acentos y emoji se guardan tal cual", async ({ page }) => {
    const id = unique();
    await createLead(page, { first: "Íñigo 😀", last: `Ñúñez ${id}`, company: `Cerámicas Ñandú ${id}` });
    await expect(page.getByRole("heading", { level: 1, name: `Íñigo 😀 Ñúñez ${id}` })).toBeVisible();
    await expect(page.getByText(`Cerámicas Ñandú ${id}`).first()).toBeVisible();
  });

  test("F01-E3 un texto muy largo se recorta y la ficha no se rompe", async ({ page }) => {
    const id = unique();
    const long = `${id}${"x".repeat(300)}`;
    await createLead(page, { last: `Largo ${id}`, company: long });
    await expect(page.getByText(long.slice(0, 120), { exact: false }).first()).toBeVisible();
    await expect(page.getByText(long.slice(0, 121))).toHaveCount(0);
  });

  test("F01-E4 doble clic en guardar crea un solo lead", async ({ page }) => {
    const id = unique();
    await page.goto("/leads/nuevo");
    await page.getByLabel("Apellidos").fill(`Doble ${id}`);
    await page.getByRole("textbox", { name: "Empresa", exact: true }).fill(`Doble SL ${id}`);
    await page.getByRole("button", { name: "Crear lead" }).dblclick();
    await expect(page.getByText("Lead creado.")).toBeVisible();
    await page.goto(`/leads?q=${id}`);
    await expect(page.getByText("1 lead", { exact: true })).toBeVisible();
  });

  test("F01-N1 correo mal escrito", async ({ page }) => {
    await page.goto("/leads/nuevo");
    await page.getByLabel("Apellidos").fill("Correo");
    await page.getByRole("textbox", { name: "Empresa", exact: true }).fill("Correo SL");
    await page.getByLabel("Correo").fill("hola@");
    await page.getByRole("button", { name: "Crear lead" }).click();
    await expect(page.getByText("Ese correo no parece válido.")).toBeVisible();
    // Lo escrito se conserva.
    await expect(page.getByLabel("Apellidos")).toHaveValue("Correo");
  });
});

test.describe("F07 Filtros de lista", () => {
  test("F07-H1 filtrar leads por estado", async ({ page, checkA11y }) => {
    await page.goto("/leads");
    await checkA11y();
    await page.getByLabel("Estado").selectOption({ label: "Nuevo" });
    await page.getByRole("button", { name: "Aplicar" }).click();
    await expect(page).toHaveURL(/estado=new/);
    const rows = page.getByRole("row");
    await expect(rows.nth(1)).toBeVisible();
    await expect(page.getByRole("cell", { name: "Contactado" })).toHaveCount(0);
  });

  test("F07-E1 filtro sin resultados ofrece quitar filtros", async ({ page }) => {
    await page.goto("/leads?q=zzzzzz");
    await expect(page.getByText("Ningún lead cumple esos filtros")).toBeVisible();
    await page.getByRole("link", { name: "Quitar filtros" }).click();
    await expect(page).toHaveURL(/\/leads$/);
  });
});
