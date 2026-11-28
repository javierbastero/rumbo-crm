import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, expectNoHorizontalScroll, test } from "./fixtures";

test.describe("Página de presentación", () => {
  test("L-H1 se ve sin sesión, accesible, y lleva a registrarse", async ({ page, checkA11y }) => {
    await page.goto("/presentacion");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("equipos de ventas pequeños");
    await expect(page.getByRole("img", { name: /embudo de ventas/ })).toBeVisible();
    await checkA11y();
    await page.getByRole("link", { name: "Empezar gratis" }).first().click();
    await expect(page).toHaveURL(/\/registro$/);
  });

  test("L-E1 móvil sin desbordes y preguntas desplegables", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/presentacion");
    await expectNoHorizontalScroll(page);
    await page.getByText("¿Puedo cancelar cuando quiera?").click();
    await expect(page.getByText(/con un clic desde la pantalla de Equipo/)).toBeVisible();
  });

  test("L-N1 sin pruebas sociales inventadas ni nombre del original", async ({ page }) => {
    await page.goto("/presentacion");
    const text = (await page.locator("body").innerText()).toLowerCase();
    // Los nombres prohibidos vienen de replica/brand.json (así este archivo no los repite).
    const brand = JSON.parse(readFileSync(path.join(__dirname, "../../replica/brand.json"), "utf8")) as { avoid: string[] };
    const avoid = brand.avoid.map((n) => n.toLowerCase());
    for (const banned of [...avoid, "testimonio", "confían en nosotros", "clientes satisfechos", "★"]) {
      expect(text, `no debería aparecer «${banned}»`).not.toContain(banned);
    }
  });
});
