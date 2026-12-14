/* Workspace navigation stays independent of capture/export logic. */
function updateWorkspaceSummary(records) {
  const counts = {all:records.length,PENDIENTE_DATOS:0,COMPLETA:0,CERTIFICADO_GENERADO:0};
  records.forEach(record => { const status = displayRecordStatus(record); counts[status] = (counts[status] || 0) + 1; });
  for (const [id, key] of Object.entries({totalCount:'all',progressCount:'PENDIENTE_DATOS',completeCount:'COMPLETA',pdfCount:'CERTIFICADO_GENERADO'})) {
    const element = document.getElementById(id); if (element) element.textContent = counts[key];
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('captureToggle');
  const workspaceHome = document.getElementById('workspaceHome');
  const workspaceGuide = document.getElementById('workspaceGuide');
  const rightPanel = document.querySelector('.right-panel');
  const guideView = document.getElementById('userGuideView');
  const pageTitle = document.getElementById('pageTitle');
  const pageBreadcrumb = document.getElementById('pageBreadcrumb');
  const navigationItems = [...document.querySelectorAll('.workspace-nav .nav-item')];

  const setCurrentNavigation = current => navigationItems.forEach(item => item.classList.toggle('current', item === current));
  const closeCapture = () => {
    document.body.classList.remove('capture-open');
    toggle.setAttribute('aria-expanded', 'false');
  };
  const updateGuideDevice = () => {
    const compact = matchMedia('(max-width: 760px)').matches;
    document.getElementById('guideDeviceBadge').textContent = compact ? 'MÓVIL O TABLET' : 'ORDENADOR';
    document.getElementById('guideDeviceTitle').textContent = compact ? 'Estás en modo visita' : 'Estás en modo completo';
    document.getElementById('guideDeviceNote').textContent = compact
      ? 'Puedes recoger y revisar datos. El cálculo CE³X y la firma se terminan en Windows.'
      : 'Puedes gestionar datos y completar los pasos locales de CE³X, XML, PDF y registro.';
    guideView.dataset.currentDevice = compact ? 'mobile' : 'desktop';
  };
  const updateGuideHistory = showGuide => {
    const url = new URL(window.location.href);
    url.hash = showGuide ? 'guia' : '';
    history.pushState({view: showGuide ? 'guide' : 'workspace'}, '', url);
  };
  const showGuide = ({updateHistory = true} = {}) => {
    closeCapture();
    rightPanel.hidden = true;
    guideView.hidden = false;
    pageTitle.textContent = 'Guía del usuario';
    pageBreadcrumb.innerHTML = 'EFICIA <span>/</span> AYUDA';
    setCurrentNavigation(workspaceGuide);
    updateGuideDevice();
    if (updateHistory && window.location.hash !== '#guia') updateGuideHistory(true);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };
  const showWorkspace = ({updateHistory = true} = {}) => {
    guideView.hidden = true;
    rightPanel.hidden = false;
    pageTitle.textContent = 'Expedientes';
    pageBreadcrumb.innerHTML = 'EFICIA <span>/</span> MI ESCRITORIO';
    setCurrentNavigation(workspaceHome);
    if (updateHistory && window.location.hash === '#guia') updateGuideHistory(false);
  };

  toggle.addEventListener('click', () => {
    if (!guideView.hidden) showWorkspace();
    const open = document.body.classList.toggle('capture-open');
    toggle.setAttribute('aria-expanded', String(open));
    setCurrentNavigation(open ? toggle : workspaceHome);
    if (open) document.getElementById('activeRecordSelect').focus();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && document.body.classList.contains('capture-open')) {
      closeCapture(); setCurrentNavigation(workspaceHome); toggle.focus();
    }
  });
  workspaceHome.addEventListener('click', () => {
    showWorkspace();
    document.getElementById('backToListBtn').click();
  });
  workspaceGuide.addEventListener('click', () => showGuide());
  document.getElementById('workspaceSettings').addEventListener('click', () => document.getElementById('configBtn').click());
  window.addEventListener('popstate', () => window.location.hash === '#guia'
    ? showGuide({updateHistory: false})
    : showWorkspace({updateHistory: false}));

  const compactMedia = matchMedia('(max-width: 760px)');
  compactMedia.addEventListener?.('change', updateGuideDevice);
  if (window.location.hash === '#guia') showGuide({updateHistory: false});

  const checklistKey = 'eficia-user-guide-checklist';
  const guideChecks = [...document.querySelectorAll('[data-guide-check]')];
  let savedChecks = {};
  try { savedChecks = JSON.parse(localStorage.getItem(checklistKey) || '{}'); } catch (_) {}
  const renderGuideProgress = () => {
    const completed = guideChecks.filter(input => input.checked).length;
    document.getElementById('guideSetupProgress').textContent = `${completed} de ${guideChecks.length} preparados`;
    document.getElementById('guideSetupBar').value = completed;
  };
  guideChecks.forEach(input => {
    input.checked = Boolean(savedChecks[input.dataset.guideCheck]);
    input.addEventListener('change', () => {
      const values = Object.fromEntries(guideChecks.map(item => [item.dataset.guideCheck, item.checked]));
      try { localStorage.setItem(checklistKey, JSON.stringify(values)); } catch (_) {}
      renderGuideProgress();
    });
  });
  renderGuideProgress();

  guideView.querySelectorAll('[data-guide-action]').forEach(button => button.addEventListener('click', () => {
    const action = button.dataset.guideAction;
    showWorkspace();
    if (action === 'new') document.getElementById('newBtn').click();
    if (action === 'capture') toggle.click();
    if (action === 'settings') document.getElementById('workspaceSettings').click();
  }));
  document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
    const filter = document.getElementById('statusFilter'); filter.value = button.dataset.filter;
    filter.dispatchEvent(new Event('change', {bubbles:true}));
    document.getElementById('expedientList').scrollIntoView({behavior:'smooth',block:'nearest'});
  }));
});

function loadLocalWorkspace() {
  const raw = localStorage.getItem(LOCAL_KEY);
  if (!raw) return [];
  const records = JSON.parse(raw);
  if (!Array.isArray(records)) throw new Error('Los datos locales no tienen un formato reconocido. Se conservan sin modificar.');
  return records.map(normalizeRecord);
}

function saveLocalWorkspace(record) {
  const records = state.records.filter(item=>item.id !== record.id);
  records.unshift(record);
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(records)); }
  catch { throw new Error('El navegador no ha podido guardar el expediente. Libera espacio o exporta tus datos antes de continuar.'); }
  upsertRecord(record);
  state.selectedId = record.id; state.activeChatId = record.id; state.draft = null;
  renderAll();
  return record;
}
