import { expect, expectNoHorizontalScroll, test, unique } from "./fixtures";

// Recorre todas las pantallas: accesibilidad (axe), sin errores y sin desbordes en móvil.
const SCREENS = [
  "/",
  "/leads",
  "/leads/nuevo",
  "/contactos",
  "/cuentas",
  "/oportunidades",
  "/oportunidades?modo=lista",
  "/oportunidades/nueva",
  "/actividades",
  "/actividades?estado=cerradas",
  "/buscar?q=arrieta",
  "/equipo",
  "/acceso",
  "/registro",
  "/recuperar",
  "/presentacion",
  "/privacidad",
];

test.describe("Pantallas", () => {
  for (const path of SCREENS) {
    test(`A11Y ${path}`, async ({ page, checkA11y }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await checkA11y();
    });
  }

  test("A11Y fichas de contacto y empresa", async ({ page, checkA11y }) => {
    await page.goto("/contactos");
    await page.getByRole("link", { name: "Iker Arrieta Goñi" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await checkA11y();
    await page.getByRole("link", { name: "Talleres Arrieta" }).first().click();
    await expect(page.getByRole("heading", { level: 1, name: "Talleres Arrieta" })).toBeVisible();
    await checkA11y();
  });

  test("F09-H1 equipo en modo local", async ({ page }) => {
    await page.goto("/equipo");
    await expect(page.getByText(/Modo local: el equipo es de demostración/)).toBeVisible();
    await expect(page.getByRole("region", { name: /Personas \(3\)/ })).toBeVisible();
  });

  test("F10-H1 acceso en modo local", async ({ page }) => {
    await page.goto("/acceso");
    await expect(page.getByText(/Modo local: el inicio de sesión se activa/)).toBeVisible();
    await page.getByRole("link", { name: "Entrar como usuaria de demostración" }).click();
    await expect(page.getByRole("heading", { level: 1, name: /Hola/ })).toBeVisible();
  });
});

test.describe("X Transversal", () => {
  test("X-E1 móvil 390 px sin desbordes", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ["/", "/leads", "/oportunidades", "/contactos", "/equipo"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectNoHorizontalScroll(page);
    }
    await page.goto("/oportunidades?modo=lista");
    await page.getByRole("link", { name: "Renovación de maquinaria CNC" }).click();
    await expectNoHorizontalScroll(page);
  });

  test("X-E2 crear un lead solo con teclado", async ({ page }) => {
    const id = unique();
    await page.goto("/leads/nuevo");
    await expect(page.getByLabel("Nombre", { exact: true })).toBeFocused();
    await page.keyboard.type("Teclado");
    await page.keyboard.press("Tab");
    await page.keyboard.type(`Solo ${id}`);
    for (let i = 0; i < 5; i++) await page.keyboard.press("Tab");
    await expect(page.getByRole("textbox", { name: "Empresa", exact: true })).toBeFocused();
    await page.keyboard.type(`Teclas ${id}`);
    await page.keyboard.press("Enter");
    await expect(page.getByText("Lead creado.")).toBeVisible();
  });

  test("X-E5 saltar al contenido", async ({ page }) => {
    await page.goto("/leads");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Saltar al contenido" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
  });
});
