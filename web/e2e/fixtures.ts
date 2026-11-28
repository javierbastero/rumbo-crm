// Base común de las pruebas: cada prueba falla si la página muestra un error en
// la consola, lanza una excepción o recibe una respuesta 5xx. `checkA11y` pasa axe
// (WCAG 2.1 A y AA) sobre la pantalla actual.
import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Page } from "@playwright/test";

export const test = base.extend<{ checkA11y: () => Promise<void> }>({
  page: async ({ page }, use) => {
    const problems: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") problems.push(`consola: ${msg.text()}`);
    });
    page.on("pageerror", (err) => problems.push(`excepción: ${err.message}`));
    page.on("response", (res) => {
      if (res.status() >= 500) problems.push(`${res.status()} en ${res.url()}`);
    });
    await use(page);
    expect(problems, "errores en la página").toEqual([]);
  },
  checkA11y: async ({ page }, use) => {
    await use(async () => {
      // Next envía el <title> en streaming: se espera a que esté antes de revisar.
      await expect(page).toHaveTitle(/\S/);
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      const found = result.violations.map(
        (v) => `${v.id} (${v.impact}): ${v.help} → ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`,
      );
      expect(found, `accesibilidad en ${page.url()}`).toEqual([]);
    });
  },
});

export { expect };

/** Sufijo único para que cada prueba cree sus propios registros. */
export function unique(): string {
  return Math.random().toString(36).slice(2, 7);
}

export async function createLead(
  page: Page,
  lead: { first?: string; last: string; company: string; email?: string },
): Promise<string> {
  await page.goto("/leads/nuevo");
  if (lead.first) await page.getByLabel("Nombre", { exact: true }).fill(lead.first);
  await page.getByLabel("Apellidos").fill(lead.last);
  await page.getByRole("textbox", { name: "Empresa", exact: true }).fill(lead.company);
  if (lead.email) await page.getByLabel("Correo").fill(lead.email);
  await page.getByRole("button", { name: "Crear lead" }).click();
  await expect(page.getByText("Lead creado.")).toBeVisible();
  return new URL(page.url()).pathname;
}

/** Ancho de la página = ancho de la ventana (sin barra de desplazamiento horizontal). */
export async function expectNoHorizontalScroll(page: Page) {
  const { scroll, client } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(scroll, `desborde horizontal en ${page.url()}`).toBeLessThanOrEqual(client);
}
