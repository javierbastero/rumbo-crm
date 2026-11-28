import { defineConfig, devices } from "@playwright/test";

// Pruebas de punta a punta de Rumbo.
// Arrancan su propia copia en modo de pruebas (puerto 3200): capa local con datos
// inventados que se borran en cada ejecución. Nunca tocan Supabase ni envían correos.
const PORT = 3200;

export default defineConfig({
  testDir: "./e2e",
  // Todas las pruebas comparten la misma base local: una detrás de otra.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "es-ES",
    timezoneId: "Europe/Madrid",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } }],
  webServer: {
    command: `node -e "require('fs').rmSync('.data-test',{recursive:true,force:true})" && npx next build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 300_000,
    reuseExistingServer: false,
    env: {
      RUMBO_TEST_MODE: "1",
      RUMBO_DATA_DIR: ".data-test",
      NEXT_DIST_DIR: ".next-test",
    },
  },
});
