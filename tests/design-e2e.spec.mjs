import { chromium } from 'playwright';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:8765/';
const shotDir = join(process.cwd(), 'tests', 'screenshots');
mkdirSync(shotDir, { recursive: true });

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ` — ${detail}` : ''}`);
};

const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
try {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, colorScheme: 'dark' });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  const response = await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForTimeout(1500);
  check('La aplicación carga', Boolean(response?.ok()), `HTTP ${response?.status()}`);
  check('Respeta el modo oscuro del sistema', await page.locator('html').getAttribute('data-theme') === 'dark');
  check('El botón de tema está disponible', await page.locator('#themeToggle').count() === 1);

  const toggleResult = await page.evaluate(() => {
    document.querySelector('#themeToggle').click();
    return {
      theme: document.documentElement.dataset.theme,
      stored: localStorage.getItem('eficia-theme'),
      label: document.querySelector('#themeToggle').getAttribute('aria-label'),
    };
  });
  check('El selector cambia y recuerda el tema', toggleResult.theme === 'light' && toggleResult.stored === 'light', toggleResult.label);
  await page.reload({ waitUntil: 'domcontentloaded' });
  check('El tema persiste al recargar', await page.locator('html').getAttribute('data-theme') === 'light');

  const estimate = await page.evaluate(() => catastroUsefulSurfaceEstimate({ superficieCatastral: '100' }));
  check('La superficie útil se estima al 80%', estimate === '80', `${estimate} m² de 100 m² construidos`);
  const proposal = await page.evaluate(() => certificateCatastroProposal({
    construcciones: [
      { destino: 'VIVIENDA', superficie: '60', planta: '0' },
      { destino: 'VIVIENDA', superficie: '40', planta: '1' },
    ],
  }, 'Vivienda individual'));
  check('Plantas y vivienda se deducen automáticamente', proposal.plantasSobreRasante === '2' && proposal.numeroViviendas === '1', JSON.stringify(proposal));
  const catastroPatch = await page.evaluate(() => catastroPatchFromData({
    referenciaCatastral: '12345678901234567890', direccion: 'Calle de prueba 1',
    provincia: 'Sevilla', localidad: 'Sevilla', codigoPostal: '41001', uso: 'Residencial',
    superficieCatastral: '100', anioConstruccion: '1995', construcciones: [],
  }));
  check('Catastro no inventa el domicilio del cliente', !Object.keys(catastroPatch).some(path => path.startsWith('admin.cliente.')));

  await page.evaluate(() => localStorage.setItem('eficia-theme', 'dark'));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.evaluate(() => { document.querySelector('#authGate').hidden = true; });
  await page.screenshot({ path: join(shotDir, '05-dashboard-oscuro.png'), fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 5);
  check('Sin scroll horizontal en móvil', !overflow);
  await page.screenshot({ path: join(shotDir, '06-dashboard-oscuro-movil.png'), fullPage: true });

  await page.locator('#newBtn').click();
  const choices = page.locator('.new-record-option');
  check('Selector de alta con dos opciones claras', await choices.count() === 2);
  check('Catastro aparece seleccionado por defecto', await page.locator('input[name="newRecordMode"]:checked').getAttribute('value') === 'catastro');
  const nativeRadioOpacity = await page.locator('input[name="newRecordMode"]').first().evaluate(element => getComputedStyle(element).opacity);
  check('Los radios nativos quedan ocultos visualmente', nativeRadioOpacity === '0');
  await page.screenshot({ path: join(shotDir, '07-nuevo-expediente-movil.png'), fullPage: true });

  const appSource = readFileSync(join(process.cwd(), 'app', 'app.js'), 'utf8');
  check('La gestión multirreferencia queda como opción avanzada', appSource.includes('Opciones avanzadas del inmueble'));
  check('Se elimina el enlace genérico de Urbanismo de Sevilla', !appSource.includes('InicioIDE.aspx'));
  check('Sin errores JavaScript', pageErrors.length === 0, pageErrors.join(' | '));
} finally {
  await browser.close();
}

const passed = results.filter(result => result.ok).length;
console.log(`\nResultado diseño: ${passed}/${results.length} OK`);
process.exit(results.every(result => result.ok) ? 0 : 1);
