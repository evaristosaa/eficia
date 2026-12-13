(() => {
  const STORAGE_KEY = 'eficia-theme';
  const root = document.documentElement;
  const toggles = [...document.querySelectorAll('[data-theme-toggle]')];
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');

  function storedTheme() {
    try {
      const value = localStorage.getItem(STORAGE_KEY);
      return value === 'dark' || value === 'light' ? value : '';
    } catch (_) {
      return '';
    }
  }

  function applyTheme(theme, persist = false) {
    const active = theme === 'dark' ? 'dark' : 'light';
    root.dataset.theme = active;
    root.style.colorScheme = active;
    if (themeColor) themeColor.content = active === 'dark' ? '#0d1713' : '#174a3a';
    for (const toggle of toggles) {
      const dark = active === 'dark';
      toggle.setAttribute('aria-pressed', String(dark));
      toggle.setAttribute('aria-label', dark ? 'Activar modo claro' : 'Activar modo oscuro');
      toggle.querySelector('.theme-icon').textContent = dark ? '☀' : '☾';
      toggle.querySelector('.theme-label').textContent = dark ? 'Modo claro' : 'Modo oscuro';
    }
    if (persist) {
      try { localStorage.setItem(STORAGE_KEY, active); } catch (_) {}
    }
  }

  applyTheme(storedTheme() || (systemTheme.matches ? 'dark' : 'light'));
  toggles.forEach(toggle => toggle.addEventListener('click', () => {
    applyTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true);
  }));
  systemTheme.addEventListener?.('change', event => {
    if (!storedTheme()) applyTheme(event.matches ? 'dark' : 'light');
  });
})();
