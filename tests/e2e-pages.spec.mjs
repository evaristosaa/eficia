// Pruebas E2E de EficIA en producción (GitHub Pages) con Playwright.
// Ejecutar: node tests/e2e-pages.spec.mjs
// Genera informe en tests/e2e-report.md y capturas en tests/screenshots/

import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BASE_URL = 'https://evaristosaa.github.io/eficia/?v=20261208-supabase3';
const SHOT_DIR = join(process.cwd(), 'tests', 'screenshots');
mkdirSync(SHOT_DIR, { recursive: true });

const results = [];
function record(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ' — ' + detail : ''}`);
}

async function shot(page, name) {
  const path = join(SHOT_DIR, `${name}.png`);
  await page.screenshot({ path, fullPage: true, timeout: 60000 });
  return path;
}

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const consoleErrors = [];
  const pageErrors = [];
  const context = await browser.newContext({ viewport: { width: 1366, height: 850 } });
  const page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      if (txt.includes('xkssbchlnsgihsyviytz.supabase.co/auth/v1/token') || txt.includes('status of 400')) return; // 400 esperado en login inválido
      consoleErrors.push(txt);
    }
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));

  try {
    const resp = await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForTimeout(3000);
    record('Carga inicial (HTTP 200)', resp && resp.ok(), `status=${resp && resp.status()}`);
    await shot(page, '01-carga-inicial');

    const title = await page.title();
    record('Título de página presente', !!title && title.trim().length > 0, title);

    // Buscar pantalla de acceso (login)
    const authScope = page.locator('#authGate');
    const hasEmailField = await authScope.locator('input[type="email"]').first().isVisible().catch(() => false);
    const hasPasswordField = await authScope.locator('input[type="password"]').first().isVisible().catch(() => false);
    record('Pantalla de acceso visible (email+password)', hasEmailField && hasPasswordField);
    await shot(page, '02-pantalla-acceso');

    const hasGoogleBtn = await page.getByText(/continuar con google/i).first().isVisible().catch(() => false);
    record('Botón "Continuar con Google" visible', hasGoogleBtn);

    // Revisar que NO aparezcan restos de UI heredada (Apps Script / Sheets / APP_SECRET)
    const bodyText = await page.locator('body').innerText();
    const leftovers = ['Apps Script', 'APP_SECRET', 'Google Sheet', 'Clave de Render'].filter((t) =>
      bodyText.toLowerCase().includes(t.toLowerCase())
    );
    record('Sin restos de configuración heredada (Sheets/Apps Script/secrets)', leftovers.length === 0, leftovers.join(', '));

    // Probar intento de login inválido para ver manejo de errores (look&feel de validación)
    if (hasEmailField && hasPasswordField) {
      await authScope.locator('input[type="email"]').first().fill('prueba-no-existe@example.com');
      await authScope.locator('input[type="password"]').first().fill('clave-incorrecta-123');
      const loginBtn = authScope.getByRole('button', { name: /entrar en eficia/i }).first();
      const hasLoginBtn = await loginBtn.isVisible().catch(() => false);
      record('Botón de login localizado', hasLoginBtn);
      if (hasLoginBtn) {
        await loginBtn.click().catch(() => {});
        await page.waitForTimeout(3000);
        await shot(page, '03-login-fallido');
        const errorVisible = await page.locator('#authStatus').first().isVisible().catch(() => false);
        const errorText = await page.locator('#authStatus').first().innerText().catch(() => '');
        record('Mensaje de error visible tras login fallido', errorVisible && errorText.trim().length > 0, errorText);
      }
    }

    // Navegación responsive (móvil)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);
    await shot(page, '04-vista-movil');
    const mobileOverflowX = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 5);
    record('Sin scroll horizontal en móvil (390px)', !mobileOverflowX);
    await page.setViewportSize({ width: 1366, height: 850 });

    // Comprobar que los recursos clave cargan (supabase-store.js, config)
    const storeResp = await page.goto('https://evaristosaa.github.io/eficia/supabase-store.js', { timeout: 15000 }).catch(() => null);
    record('supabase-store.js accesible', storeResp && storeResp.ok(), `status=${storeResp && storeResp.status()}`);

    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForTimeout(2000);

    record('Sin errores de consola JS tras la carga', consoleErrors.length === 0, consoleErrors.slice(0, 5).join(' | '));
    record('Sin errores de runtime JS (pageerror)', pageErrors.length === 0, pageErrors.slice(0, 5).join(' | '));
  } catch (e) {
    record('Ejecución completa sin excepción fatal', false, e.message);
  } finally {
    await browser.close();
  }

  const passed = results.filter((r) => r.ok).length;
  const total = results.length;
  const lines = [
    `# Informe de pruebas E2E — EficIA`,
    ``,
    `Fecha: ${new Date().toISOString()}`,
    `URL probada: ${BASE_URL}`,
    `Resultado: ${passed}/${total} pruebas OK`,
    ``,
    `## Detalle`,
    ...results.map((r) => `- ${r.ok ? '✅' : '❌'} ${r.name}${r.detail ? ` — \`${r.detail}\`` : ''}`),
    ``,
    `## Capturas`,
    `Guardadas en tests/screenshots/`,
  ];
  writeFileSync(join(process.cwd(), 'tests', 'e2e-report.md'), lines.join('\n') + '\n');
  console.log(`\nResultado: ${passed}/${total} OK. Informe en tests/e2e-report.md`);
  process.exit(results.every((r) => r.ok) ? 0 : 1);
})();
