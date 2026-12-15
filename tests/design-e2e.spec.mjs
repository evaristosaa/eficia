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
  const nativeDialogs = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('dialog', async dialog => { nativeDialogs.push(dialog.type()); await dialog.dismiss(); });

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

  check('La Guía del usuario está en el menú', await page.locator('#workspaceGuide').isVisible());
  await page.locator('#workspaceGuide').click();
  check('La guía se abre como sección propia', await page.locator('#userGuideView').isVisible()
    && await page.locator('#pageTitle').innerText() === 'Guía del usuario');
  const guideText = await page.locator('#userGuideView').innerText();
  check('Distingue claramente móvil y ordenador', guideText.includes('MÓVIL O TABLET')
    && guideText.includes('ORDENADOR WINDOWS') && guideText.includes('SOLO PC'));
  check('Explica el traspaso entre dispositivos', guideText.includes('misma cuenta')
    && guideText.includes('continúa el mismo expediente'));
  check('Incluye puesta en marcha y ayuda de incidencias', await page.locator('[data-guide-check]').count() === 4
    && await page.locator('.guide-faq-grid details').count() >= 6);
  await page.locator('[data-guide-check="ce3x"]').check();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.evaluate(() => { document.querySelector('#authGate').hidden = true; });
  check('La lista de puesta en marcha se conserva', await page.locator('[data-guide-check="ce3x"]').isChecked());
  await page.screenshot({ path: join(shotDir, '09-guia-usuario-escritorio.png'), fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(150);
  check('La guía detecta la vista móvil', await page.locator('#guideDeviceBadge').innerText() === 'MÓVIL O TABLET');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 5);
  check('Sin scroll horizontal en móvil', !overflow);
  await page.screenshot({ path: join(shotDir, '10-guia-usuario-movil.png'), fullPage: true });

  await page.locator('#workspaceHome').click();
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
  check('Se elimina la ruta textual que ocupaba espacio', !appSource.includes('Expediente → Revisión técnica → Cálculo CE³X → XML → PDF'));
  await page.locator('#newRecordDialog').evaluate(dialog => dialog.close());
  await page.evaluate(() => {
    const record = normalizeRecord({
      id: 'test-sticky-detail', estado: 'BORRADOR', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      data: {
        'admin.localizacion.nombreEdificio': 'Vivienda de prueba',
        'admin.localizacion.direccion': 'Calle Prueba 4',
        'admin.informe.fechaVisita': '2026-12-14',
        'admin.informe.observaciones': 'Inspección visual y mediciones in situ',
      },
    });
    state.records = [record];
    selectRecord(record, {openDetail: true});
  });
  check('La ayuda de emisión desaparece de la ficha', await page.locator('#ce3xProcessGuide').count() === 0);
  check('El nombre aparece antes de la botonera', await page.locator('#recordTitle').evaluate(title =>
    Boolean(title.compareDocumentPosition(document.querySelector('.detail-toolbar')) & Node.DOCUMENT_POSITION_FOLLOWING)));
  check('Todos los epígrafes muestran estado', await page.locator('#sectionTabs .tab[data-completion]').count() === 6
    && await page.locator('#sectionTabs .tab small').count() === 6);
  check('Configuración del informe queda completada', await page.locator('.tab[data-completion="done"]').filter({hasText: 'Configuración del informe'}).count() === 1);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(150);
  const stickyPosition = await page.locator('.detail-sticky-header').boundingBox();
  check('Cabecera, acciones y epígrafes permanecen fijos', stickyPosition.y >= 57 && stickyPosition.y <= 60, `y=${Math.round(stickyPosition.y)}px`);
  await page.screenshot({ path: join(shotDir, '11-ficha-sticky-movil.png'), fullPage: false });
  const xmlVersionValidation = await page.evaluate(() => {
    const parse = version => new DOMParser().parseFromString(`<DatosEnergeticosDelEdificio version="${version}"/>`, 'application/xml');
    let oldRejected = false;
    try { assertCurrentCertificateXml(parse('2.0')); } catch { oldRejected = true; }
    let currentAccepted = true;
    try { assertCurrentCertificateXml(parse('3.0')); } catch { currentAccepted = false; }
    return {oldRejected, currentAccepted};
  });
  check('La emisión rechaza XML 2.0 y admite XML 3.0', xmlVersionValidation.oldRejected && xmlVersionValidation.currentAccepted);
  check('La ficha fija no provoca scroll horizontal en móvil', !await page.evaluate(() =>
    document.documentElement.scrollWidth > document.documentElement.clientWidth + 5));
  await page.evaluate(() => { window.EficiaStore = {remove: async id => { window.__removedRecordId = id; }}; });
  await page.locator('#deleteRecordBtn').click();
  check('Eliminar usa un diálogo EficIA, no el del navegador', await page.locator('#confirmDialog').isVisible() && nativeDialogs.length === 0);
  check('La confirmación advierte que no se puede deshacer', await page.locator('#confirmDialogMessage').innerText().then(text =>
    text.includes('Vivienda de prueba') && text.includes('no se puede deshacer')));
  check('Cancelar conserva el expediente', await page.locator('#cancelConfirmBtn').click().then(() =>
    page.evaluate(() => !document.querySelector('#confirmDialog').open && state.records.length === 1)));
  await page.locator('#deleteRecordBtn').click();
  await page.screenshot({ path: join(shotDir, '12-confirmar-eliminacion-movil.png'), fullPage: false });
  await page.locator('#confirmActionBtn').click();
  await page.waitForTimeout(100);
  check('Confirmar elimina el expediente', await page.evaluate(() => window.__removedRecordId === 'test-sticky-detail' && state.records.length === 0));
  check('Sin errores JavaScript', pageErrors.length === 0, pageErrors.join(' | '));
} finally {
  await browser.close();
}

const passed = results.filter(result => result.ok).length;
console.log(`\nResultado diseño: ${passed}/${results.length} OK`);
process.exit(results.every(result => result.ok) ? 0 : 1);
