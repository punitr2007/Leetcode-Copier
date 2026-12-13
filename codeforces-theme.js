(() => {
  'use strict';

  const STORAGE_KEY = 'cfDarkMode';
  const browserAPI = typeof browser !== 'undefined' ? browser : (typeof chrome !== 'undefined' ? chrome : null);

  function isCFProblemPage() {
    const p = window.location.pathname;
    return (
      /^\/problemset\/problem\/\d+\/[^/]+/.test(p) ||
      /^\/contest\/\d+\/problem\/[^/]+/.test(p) ||
      /^\/gym\/\d+\/problem\/[^/]+/.test(p) ||
      /^\/group\/[^/]+\/contest\/\d+\/problem\/[^/]+/.test(p)
    );
  }

  function applyTheme(enabled) {
    if (enabled) {
      document.documentElement.setAttribute('data-cf-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-cf-theme');
    }
    updateFabLabel(enabled);
  }

  function updateFabLabel(enabled) {
    const fab = document.getElementById('cf-theme-fab');
    if (!fab) return;
    fab.textContent = enabled ? '☀️ Light' : '🌙 Dark';
    fab.title = enabled ? 'Switch Codeforces to Light Mode' : 'Switch Codeforces to Dark Mode';
  }

  async function readDarkMode() {
    try {
      if (browserAPI && browserAPI.storage && browserAPI.storage.local) {
        const res = await browserAPI.storage.local.get({ [STORAGE_KEY]: true });
        return res[STORAGE_KEY] !== false;
      }
    } catch (e) {}
    return true;
  }

  async function writeDarkMode(enabled) {
    try {
      if (browserAPI && browserAPI.storage && browserAPI.storage.local) {
        await browserAPI.storage.local.set({ [STORAGE_KEY]: !!enabled });
      }
    } catch (e) {}
  }

  // Apply dark mode immediately at document_start to avoid white flash
  applyTheme(true);
  readDarkMode().then((enabled) => applyTheme(enabled));

  // Sync changes across tabs and from toolbar button
  if (browserAPI && browserAPI.storage && browserAPI.storage.onChanged) {
    browserAPI.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'local' && changes[STORAGE_KEY]) {
        applyTheme(changes[STORAGE_KEY].newValue !== false);
      }
    });
  }

  // On non-problem Codeforces pages, show a subtle corner toggle pill
  function mountFabIfNeeded() {
    if (isCFProblemPage()) {
      const existing = document.getElementById('cf-theme-fab');
      if (existing) existing.remove();
      return;
    }
    if (document.getElementById('cf-theme-fab') || !document.body) return;

    const fab = document.createElement('button');
    fab.id = 'cf-theme-fab';
    fab.type = 'button';
    const isDark = document.documentElement.getAttribute('data-cf-theme') === 'dark';
    fab.textContent = isDark ? '☀️ Light' : '🌙 Dark';
    fab.title = isDark ? 'Switch Codeforces to Light Mode' : 'Switch Codeforces to Dark Mode';

    fab.addEventListener('click', async () => {
      const currentlyDark = document.documentElement.getAttribute('data-cf-theme') === 'dark';
      const next = !currentlyDark;
      applyTheme(next);
      await writeDarkMode(next);
    });

    document.body.appendChild(fab);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountFabIfNeeded);
  } else {
    mountFabIfNeeded();
  }
})();
