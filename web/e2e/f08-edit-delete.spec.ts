import { expect, test } from "./fixtures";

// Usa los datos de ejemplo (siempre los mismos al empezar cada ejecución).
test.describe.configure({ mode: "serial" });

test.describe("F08 Editar, reasignar y borrar", () => {
  test("F08-H1 editar y reasignar un contacto", async ({ page, checkA11y }) => {
    await page.goto("/contactos");
    await page.getByRole("link", { name: "Tomás Herrero" }).click();
    await page.getByRole("link", { name: "Editar" }).click();
    await checkA11y();
    await page.getByLabel("Cargo").fill("Director académico");
    await page.getByLabel("Asignado a").selectOption({ label: "Marcos Ibarra" });
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page.getByText("Cambios guardados.")).toBeVisible();
    await expect(page.getByText("Director académico", { exact: false }).first()).toBeVisible();
    const details = page.getByRole("region", { name: "Detalles" }).filter({ visible: true });
    await expect(details.getByText("Marcos Ibarra")).toBeVisible();
  });

  test("F08-H2 borrar una oportunidad y F08-N1 su URL ya no existe", async ({ page }) => {
    await page.goto("/oportunidades?modo=lista");
    await page.getByRole("link", { name: "Licencias de aula virtual" }).click();
    await page.waitForURL(/\/oportunidades\/[\w-]+$/);
    const url = page.url();
    await page.getByText("Eliminar…").click();
    await expect(page.getByText("¿Eliminar oportunidad «Licencias de aula virtual»?")).toBeVisible();
    await page.getByRole("button", { name: "Sí, eliminar" }).click();
    await expect(page.getByText("Registro borrado, con sus actividades y notas.")).toBeVisible();
    await page.goto("/oportunidades?modo=lista");
    await expect(page.getByRole("link", { name: "Licencias de aula virtual" })).toHaveCount(0);
    await page.goto(url);
    await expect(page.getByText("No encontramos ese registro")).toBeVisible();
  });

  test("F08-E1 borrar una empresa conserva sus contactos", async ({ page }) => {
    await page.goto("/cuentas");
    await page.getByRole("link", { name: "Academia Lumen" }).click();
    await page.getByText("Eliminar…").click();
    await page.getByRole("button", { name: "Sí, eliminar" }).click();
    await expect(page.getByText("Registro borrado", { exact: false })).toBeVisible();
    await page.goto("/contactos?q=herrero");
    const row = page.getByRole("row", { name: /Tomás Herrero/ });
    await expect(row).toBeVisible();
    await expect(row.getByRole("link", { name: "Academia Lumen" })).toHaveCount(0);
  });
});
