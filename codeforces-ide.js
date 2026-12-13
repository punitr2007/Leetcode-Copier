(() => {
  'use strict';

  if (!/(^|\.)codeforces\.com$/i.test(window.location.hostname)) return;

  const browserAPI = typeof browser !== 'undefined' ? browser : (typeof chrome !== 'undefined' ? chrome : null);
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const IDE_ENABLED_KEY = 'cfIdeEnabled';
  const DARK_MODE_KEY = 'cfDarkMode';
  const SPLIT_WIDTH_KEY = 'cfIdeLeftPct';
  const SPLIT_HEIGHT_KEY = 'cfIdeEditorPct';
  const LANG_PREF_KEY = 'cfIdeLang';

  const STARTER_TEMPLATES = {
    cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n\n    int t = 1;\n    // cin >> t;\n    while (t--) {\n        \n    }\n    return 0;\n}\n`,
    python3: `import sys\ninput = sys.stdin.readline\n\ndef solve():\n    pass\n\nif __name__ == "__main__":\n    solve()\n`,
    pypy: `import sys\ninput = sys.stdin.readline\n\ndef solve():\n    pass\n\nif __name__ == "__main__":\n    solve()\n`,
    java: `import java.io.*;\nimport java.util.*;\n\npublic class Main {\n    public static void main(String[] args) throws Exception {\n        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));\n        \n    }\n}\n`,
    javascript: `const fs = require('fs');\nconst input = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);\n\nfunction solve() {\n    \n}\n\nsolve();\n`,
    kotlin: `import java.util.Scanner\n\nfun main() {\n    val sc = Scanner(System.\`in\`)\n    \n}\n`,
    rust: `use std::io::{self, Read};\n\nfn main() {\n    let mut input = String::new();\n    io::stdin().read_to_string(&mut input).unwrap();\n    \n}\n`,
    go: `package main\n\nimport (\n    "bufio"\n    "fmt"\n    "os"\n)\n\nfunc main() {\n    in := bufio.NewReader(os.Stdin)\n    _ = in\n    fmt.Println()\n}\n`,
    c: `#include <stdio.h>\n\nint main(void) {\n    \n    return 0;\n}\n`,
    ruby: `input = STDIN.read.split\n\n`,
  };

  const LANG_LABELS = {
    cpp: 'C++ 17/20',
    python3: 'Python 3',
    pypy: 'PyPy 3',
    java: 'Java',
    javascript: 'Node.js',
    kotlin: 'Kotlin',
    rust: 'Rust',
    go: 'Go',
    c: 'C',
    ruby: 'Ruby',
  };

  const CF_LANG_MATCHERS = {
    cpp: { preferred: '91', pattern: /g\+\+\s*\d+/i },
    python3: { preferred: '31', pattern: /^python 3/i },
    pypy: { preferred: '70', pattern: /^pypy 3/i },
    java: { preferred: '87', pattern: /^java \d+/i },
    javascript: { preferred: '34', pattern: /^(javascript|node\.js)/i },
    kotlin: { preferred: '88', pattern: /^kotlin/i },
    rust: { preferred: '75', pattern: /^rust/i },
    go: { preferred: '32', pattern: /^go /i },
    c: { preferred: '43', pattern: /^gnu gcc c11/i },
    ruby: { preferred: '67', pattern: /^ruby/i },
  };

  function svgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, v);
    return el;
  }

  function makeIcon(paths, size = 14) {
    const svg = svgEl('svg', {
      viewBox: '0 0 24 24',
      width: String(size),
      height: String(size),
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    });
    paths.forEach(([tag, attrs]) => svg.appendChild(svgEl(tag, attrs)));
    return svg;
  }

  function isCFProblemPage() {
    const p = window.location.pathname;
    return (
      /^\/problemset\/problem\/\d+\/[^/]+/.test(p) ||
      /^\/contest\/\d+\/problem\/[^/]+/.test(p) ||
      /^\/gym\/\d+\/problem\/[^/]+/.test(p) ||
      /^\/group\/[^/]+\/contest\/\d+\/problem\/[^/]+/.test(p)
    );
  }

  function parseProblemInfo() {
    const p = window.location.pathname;
    let m = p.match(/^\/problemset\/problem\/(\d+)\/([^/]+)/);
    if (m) return { contestId: m[1], index: m[2], slug: `${m[1]}_${m[2]}`, backUrl: '/problemset', backLabel: 'Problemset' };
    m = p.match(/^\/contest\/(\d+)\/problem\/([^/]+)/);
    if (m) return { contestId: m[1], index: m[2], slug: `${m[1]}_${m[2]}`, backUrl: `/contest/${m[1]}`, backLabel: `Contest ${m[1]}` };
    m = p.match(/^\/gym\/(\d+)\/problem\/([^/]+)/);
    if (m) return { contestId: m[1], index: m[2], slug: `gym_${m[1]}_${m[2]}`, backUrl: `/gym/${m[1]}`, backLabel: `Gym ${m[1]}` };
    m = p.match(/^\/group\/([^/]+)\/contest\/(\d+)\/problem\/([^/]+)/);
    if (m) return { contestId: m[2], index: m[3], slug: `grp_${m[1]}_${m[2]}_${m[3]}`, backUrl: `/group/${m[1]}/contest/${m[2]}`, backLabel: `Contest ${m[2]}` };
    return { contestId: '', index: '', slug: 'default', backUrl: '/problemset', backLabel: 'Problems' };
  }

  async function storageGet(defaults) {
    try {
      if (browserAPI?.storage?.local) {
        const res = await browserAPI.storage.local.get(defaults);
        return { ...defaults, ...res };
      }
    } catch (e) {}
    return defaults;
  }

  async function storageSet(items) {
    try {
      if (browserAPI?.storage?.local) {
        await browserAPI.storage.local.set(items);
      }
    } catch (e) {}
  }

  function detectUserHandle() {
    const links = document.querySelectorAll('#header a[href^="/profile/"]');
    for (const a of links) {
      const txt = a.textContent.trim();
      if (txt) return txt;
    }
    return '';
  }

  function extractProblemMeta() {
    const ps = document.querySelector('.problem-statement');
    const title = ps?.querySelector('.header .title')?.textContent?.trim() || 'Codeforces Problem';
    const timeRaw = ps?.querySelector('.header .time-limit')?.textContent?.replace(/time limit per test/i, '').trim() || '2 seconds';
    const memRaw = ps?.querySelector('.header .memory-limit')?.textContent?.replace(/memory limit per test/i, '').trim() || '256 megabytes';
    const timeNum = parseFloat(timeRaw) || 2;

    const tags = [];
    let rating = '';
    document.querySelectorAll('.tag-box').forEach((el) => {
      const t = el.textContent.trim();
      if (!t) return;
      if (/^\*\d+$/.test(t)) {
        rating = t.slice(1);
      } else {
        tags.push(t);
      }
    });

    const cases = [];
    document.querySelectorAll('.problem-statement .sample-test').forEach((st) => {
      const inputs = st.querySelectorAll('.input pre');
      const outputs = st.querySelectorAll('.output pre');
      inputs.forEach((inp, idx) => {
        const inText = (inp.innerText || inp.textContent || '').replace(/\r/g, '').trim();
        const outText = outputs[idx] ? (outputs[idx].innerText || outputs[idx].textContent || '').replace(/\r/g, '').trim() : '';
        cases.push({ input: inText, expected: outText, custom: false });
      });
    });
    if (cases.length === 0) {
      cases.push({ input: '', expected: '', custom: true });
    }

    return { title, timeRaw, memRaw, timeNum, rating, tags, cases };
  }

  // Lightweight local bracket & indentation formatter (no external server!)
  function formatCodeLocally(code, language) {
    const lines = code.replace(/\r/g, '').split('\n');
    const indentUnit = '    ';
    if (['python3', 'pypy', 'ruby'].includes(language)) {
      return lines.map((l) => l.replace(/\t/g, indentUnit).replace(/\s+$/, '')).join('\n');
    }
    let depth = 0;
    const out = [];
    for (const raw of lines) {
      const trimmed = raw.trim();
      if (!trimmed) {
        out.push('');
        continue;
      }
      if (/^[}\])]/.test(trimmed)) {
        depth = Math.max(0, depth - 1);
      }
      out.push(indentUnit.repeat(depth) + trimmed);
      const opens = (trimmed.match(/[{]/g) || []).length;
      const closes = (trimmed.match(/[}]/g) || []).length;
      const net = opens - closes;
      if (net > 0) depth += net;
      else if (net < 0 && !/^[}\])]/.test(trimmed)) depth = Math.max(0, depth + net);
    }
    return out.join('\n');
  }

  let ideRoot = null;
  let classicHost = null;
  let psPlaceholder = null;
  let statementEl = null;
  let editorTextarea = null;
  let gutterEl = null;
  let statusSavedEl = null;
  let statusCursorEl = null;
  let currentLang = 'cpp';
  let currentFontSize = 14;
  let casesState = [];
  let activeCaseIdx = 0;
  let testResultsState = null;
  let activeBottomTab = 'samples'; // 'samples' | 'results'
  let saveTimer = null;

  function updateLineNumbers() {
    if (!editorTextarea || !gutterEl) return;
    const lineCount = Math.max(1, editorTextarea.value.split('\n').length);
    let nums = '';
    for (let i = 1; i <= lineCount; i++) nums += i + '\n';
    gutterEl.textContent = nums;
    gutterEl.scrollTop = editorTextarea.scrollTop;
  }

  function updateCursorStatus() {
    if (!editorTextarea || !statusCursorEl) return;
    const pos = editorTextarea.selectionStart || 0;
    const before = editorTextarea.value.slice(0, pos).split('\n');
    statusCursorEl.textContent = `Ln ${before.length}, Col ${before[before.length - 1].length + 1}`;
  }

  function toastNotify(msg, type = 'success') {
    window.dispatchEvent(new CustomEvent('lc-copier:toast', { detail: { message: msg, type } }));
  }

  function exposeIdeEditorBridge() {
    window.__cfIdeEditor = {
      isActive: () => document.documentElement.getAttribute('data-cf-ide') === 'active',
      getCode: () => (editorTextarea ? editorTextarea.value : ''),
      getLanguage: () => currentLang,
    };
  }

  function restoreClassicView() {
    if (statementEl && psPlaceholder && psPlaceholder.parentNode) {
      psPlaceholder.parentNode.insertBefore(statementEl, psPlaceholder);
      psPlaceholder.remove();
      psPlaceholder = null;
    }
    if (ideRoot) {
      ideRoot.remove();
      ideRoot = null;
    }
    document.documentElement.removeAttribute('data-cf-ide');
    document.documentElement.removeAttribute('data-cf-ide-light');
    storageSet({ [IDE_ENABLED_KEY]: false });
    mountClassicRestoreButton();
  }

  function mountClassicRestoreButton() {
    const existing = document.getElementById('cf-ide-enter-btn');
    if (existing) existing.remove();
    const toolbar = document.getElementById('lc-copier-toolbar');
    if (toolbar) {
      const btn = document.createElement('button');
      btn.id = 'cf-ide-enter-btn';
      btn.className = 'lc-toolbar-btn lc-btn-secondary';
      btn.textContent = 'Split IDE';
      btn.title = 'Switch to LeetCode-style Split IDE';
      btn.addEventListener('click', () => {
        btn.remove();
        storageSet({ [IDE_ENABLED_KEY]: true });
        buildIde();
      });
      toolbar.insertBefore(btn, toolbar.firstChild);
    }
  }

  async function buildIde() {
    if (ideRoot || !isCFProblemPage()) return;

    const info = parseProblemInfo();
    const meta = extractProblemMeta();
    casesState = meta.cases.map((c) => ({ ...c }));

    const prefs = await storageGet({
      [IDE_ENABLED_KEY]: true,
      [DARK_MODE_KEY]: true,
      [SPLIT_WIDTH_KEY]: 46,
      [SPLIT_HEIGHT_KEY]: 64,
      [LANG_PREF_KEY]: 'cpp',
    });

    if (prefs[IDE_ENABLED_KEY] === false) {
      setTimeout(mountClassicRestoreButton, 400);
      return;
    }

    currentLang = prefs[LANG_PREF_KEY] || 'cpp';
    const isLight = prefs[DARK_MODE_KEY] === false;

    // Wrap classic Codeforces page non-destructively
    if (!classicHost) {
      classicHost = document.createElement('div');
      classicHost.id = 'cf-classic-host';
      const keepIds = new Set(['lc-copier-toolbar', 'lc-copier-toast', 'lc-complexity-card', 'lc-settings-modal', 'lc-history-modal', 'lc-paste-modal']);
      Array.from(document.body.children).forEach((child) => {
        if (!keepIds.has(child.id)) classicHost.appendChild(child);
      });
      document.body.appendChild(classicHost);
    }

    document.documentElement.setAttribute('data-cf-ide', 'active');
    if (isLight) {
      document.documentElement.setAttribute('data-cf-ide-light', 'true');
    }

    ideRoot = document.createElement('div');
    ideRoot.id = 'cf-ide-root';
    if (isLight) ideRoot.setAttribute('data-light', 'true');

    // ── Top Bar ──────────────────────────────────────────────────────────
    const topbar = document.createElement('div');
    topbar.className = 'cf-ide-topbar';

    const topLeft = document.createElement('div');
    topLeft.className = 'cf-ide-top-left';

    const logo = document.createElement('a');
    logo.className = 'cf-ide-logo';
    logo.href = '/problemset';
    logo.textContent = 'CF';
    logo.title = 'Codeforces Problemset';

    const backLink = document.createElement('a');
    backLink.className = 'cf-ide-back-btn';
    backLink.href = info.backUrl;
    backLink.appendChild(makeIcon([['polyline', { points: '15 18 9 12 15 6' }]], 14));
    backLink.appendChild(document.createTextNode(info.backLabel));

    const topTitle = document.createElement('span');
    topTitle.className = 'cf-ide-top-title';
    topTitle.textContent = meta.title;

    topLeft.appendChild(logo);
    topLeft.appendChild(backLink);
    topLeft.appendChild(topTitle);

    // Top Center: Run, Submit, Copy Problem, Complexity
    const topCenter = document.createElement('div');
    topCenter.className = 'cf-ide-top-center';

    const runBtn = document.createElement('button');
    runBtn.className = 'cf-ide-btn cf-ide-btn-run';
    runBtn.appendChild(makeIcon([['polygon', { points: '5 3 19 12 5 21 5 3' }]], 13));
    runBtn.appendChild(document.createTextNode('Run'));
    runBtn.title = 'Run sample test cases using Judge0 CE';

    const submitBtn = document.createElement('button');
    submitBtn.className = 'cf-ide-btn cf-ide-btn-submit';
    submitBtn.appendChild(makeIcon([['path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }], ['polyline', { points: '17 8 12 3 7 8' }], ['line', { x1: '12', y1: '3', x2: '12', y2: '15' }]], 13));
    submitBtn.appendChild(document.createTextNode('Submit'));
    submitBtn.title = 'Submit directly to Codeforces';

    const copyBtn = document.createElement('button');
    copyBtn.className = 'cf-ide-btn cf-ide-btn-amber';
    copyBtn.appendChild(makeIcon([['rect', { x: '9', y: '9', width: '13', height: '13', rx: '2' }], ['path', { d: 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' }]], 13));
    copyBtn.appendChild(document.createTextNode('Copy Problem'));

    const complexityBtn = document.createElement('button');
    complexityBtn.className = 'cf-ide-btn';
    complexityBtn.appendChild(makeIcon([['polygon', { points: '13 2 3 14 12 14 11 22 21 10 12 10 13 2' }]], 13));
    complexityBtn.appendChild(document.createTextNode('Complexity'));

    topCenter.appendChild(runBtn);
    topCenter.appendChild(submitBtn);
    topCenter.appendChild(copyBtn);
    topCenter.appendChild(complexityBtn);

    // Top Right: Classic View, Theme, History, Settings
    const topRight = document.createElement('div');
    topRight.className = 'cf-ide-top-right';

    const classicBtn = document.createElement('button');
    classicBtn.className = 'cf-ide-btn cf-ide-btn-sm';
    classicBtn.textContent = 'Classic CF';
    classicBtn.title = 'Switch back to classic Codeforces layout';
    classicBtn.addEventListener('click', restoreClassicView);

    const themeBtn = document.createElement('button');
    themeBtn.className = 'cf-ide-btn cf-ide-btn-icon';
    const renderThemeIcon = (light) => {
      themeBtn.textContent = '';
      themeBtn.appendChild(light
        ? makeIcon([['path', { d: 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z' }]], 15)
        : makeIcon([['circle', { cx: '12', cy: '12', r: '5' }], ['line', { x1: '12', y1: '1', x2: '12', y2: '3' }], ['line', { x1: '12', y1: '21', x2: '12', y2: '23' }], ['line', { x1: '4.22', y1: '4.22', x2: '5.64', y2: '5.64' }], ['line', { x1: '18.36', y1: '18.36', x2: '19.78', y2: '19.78' }], ['line', { x1: '1', y1: '12', x2: '3', y2: '12' }], ['line', { x1: '21', y1: '12', x2: '23', y2: '12' }], ['line', { x1: '4.22', y1: '19.78', x2: '5.64', y2: '18.36' }], ['line', { x1: '18.36', y1: '5.64', x2: '19.78', y2: '4.22' }]], 15)
      );
      themeBtn.title = light ? 'Switch to Dark Theme' : 'Switch to Light Theme';
    };
    renderThemeIcon(isLight);
    themeBtn.addEventListener('click', async () => {
      const currentlyLight = ideRoot.getAttribute('data-light') === 'true';
      const nextLight = !currentlyLight;
      if (nextLight) {
        ideRoot.setAttribute('data-light', 'true');
        document.documentElement.setAttribute('data-cf-ide-light', 'true');
        document.documentElement.removeAttribute('data-cf-theme');
      } else {
        ideRoot.removeAttribute('data-light');
        document.documentElement.removeAttribute('data-cf-ide-light');
        document.documentElement.setAttribute('data-cf-theme', 'dark');
      }
      renderThemeIcon(nextLight);
      await storageSet({ [DARK_MODE_KEY]: !nextLight });
    });

    const histBtn = document.createElement('button');
    histBtn.className = 'cf-ide-btn cf-ide-btn-icon';
    histBtn.title = 'Complexity History';
    histBtn.appendChild(makeIcon([['circle', { cx: '12', cy: '12', r: '10' }], ['polyline', { points: '12 6 12 12 16 14' }]], 15));
    histBtn.addEventListener('click', () => window.dispatchEvent(new CustomEvent('lc-copier:trigger-history')));

    const settingsBtn = document.createElement('button');
    settingsBtn.className = 'cf-ide-btn cf-ide-btn-icon';
    settingsBtn.title = 'AI Settings';
    settingsBtn.appendChild(makeIcon([
      ['circle', { cx: '12', cy: '12', r: '3' }],
      ['path', { d: 'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z' }],
    ], 15));
    settingsBtn.addEventListener('click', () => window.dispatchEvent(new CustomEvent('lc-copier:trigger-settings')));

    topRight.appendChild(classicBtn);
    topRight.appendChild(themeBtn);
    topRight.appendChild(histBtn);
    topRight.appendChild(settingsBtn);

    topbar.appendChild(topLeft);
    topbar.appendChild(topCenter);
    topbar.appendChild(topRight);

    // ── Main Workspace ───────────────────────────────────────────────────
    const workspace = document.createElement('div');
    workspace.className = 'cf-ide-workspace';

    // Left Pane: Problem + Submissions
    const leftPane = document.createElement('div');
    leftPane.className = 'cf-ide-pane cf-ide-left-pane';
    leftPane.style.width = `${Math.min(72, Math.max(25, prefs[SPLIT_WIDTH_KEY]))}%`;

    const leftTabBar = document.createElement('div');
    leftTabBar.className = 'cf-ide-tabbar';
    const leftTabs = document.createElement('div');
    leftTabs.className = 'cf-ide-tabs';

    const tabProb = document.createElement('button');
    tabProb.className = 'cf-ide-tab active';
    tabProb.textContent = 'Problem';

    const tabSubs = document.createElement('button');
    tabSubs.className = 'cf-ide-tab';
    tabSubs.textContent = 'My Submissions';

    leftTabs.appendChild(tabProb);
    leftTabs.appendChild(tabSubs);
    leftTabBar.appendChild(leftTabs);

    const leftScroll = document.createElement('div');
    leftScroll.className = 'cf-ide-problem-scroll';

    const probView = document.createElement('div');
    const subsView = document.createElement('div');
    subsView.className = 'cf-ide-submissions-wrap';
    subsView.style.display = 'none';

    // Problem Title & Meta Badges
    const h1 = document.createElement('h1');
    h1.className = 'cf-ide-problem-title';
    h1.textContent = meta.title;
    probView.appendChild(h1);

    const metaRow = document.createElement('div');
    metaRow.className = 'cf-ide-meta-row';

    if (meta.rating) {
      const pRating = document.createElement('span');
      pRating.className = 'cf-ide-pill cf-ide-pill-accent';
      pRating.textContent = `Rating: ${meta.rating}`;
      metaRow.appendChild(pRating);
    }

    const pTime = document.createElement('span');
    pTime.className = 'cf-ide-pill';
    pTime.textContent = `Time: ${meta.timeRaw}`;
    metaRow.appendChild(pTime);

    const pMem = document.createElement('span');
    pMem.className = 'cf-ide-pill';
    pMem.textContent = `Memory: ${meta.memRaw}`;
    metaRow.appendChild(pMem);

    let tagsContainer = null;
    if (meta.tags.length > 0) {
      const tagsToggle = document.createElement('button');
      tagsToggle.className = 'cf-ide-pill';
      tagsToggle.style.cursor = 'pointer';
      tagsToggle.textContent = `Topics (${meta.tags.length}) ▾`;
      tagsContainer = document.createElement('div');
      tagsContainer.className = 'cf-ide-tags-wrap';
      tagsContainer.style.display = 'none';
      meta.tags.forEach((t) => {
        const chip = document.createElement('span');
        chip.className = 'cf-ide-tag-chip';
        chip.textContent = t;
        tagsContainer.appendChild(chip);
      });
      tagsToggle.addEventListener('click', () => {
        const hidden = tagsContainer.style.display === 'none';
        tagsContainer.style.display = hidden ? 'flex' : 'none';
      });
      metaRow.appendChild(tagsToggle);
    }

    probView.appendChild(metaRow);
    if (tagsContainer) probView.appendChild(tagsContainer);

    // Move live .problem-statement cleanly (preserving MathJax & images)
    const statementContainer = document.createElement('div');
    statementContainer.className = 'cf-ide-statement';
    statementEl = document.querySelector('.problem-statement');
    if (statementEl && statementEl.parentNode) {
      psPlaceholder = document.createElement('div');
      psPlaceholder.id = 'cf-ide-ps-placeholder';
      statementEl.parentNode.insertBefore(psPlaceholder, statementEl);
      statementContainer.appendChild(statementEl);
    }
    probView.appendChild(statementContainer);

    leftScroll.appendChild(probView);
    leftScroll.appendChild(subsView);
    leftPane.appendChild(leftTabBar);
    leftPane.appendChild(leftScroll);

    // Load user submissions on tab click (same-origin Codeforces API)
    const loadSubmissions = async () => {
      subsView.textContent = '';
      const handle = detectUserHandle();
      if (!handle) {
        const msg = document.createElement('div');
        msg.className = 'cf-ide-sub-card';
        msg.textContent = 'Log in to Codeforces to view your submissions for this problem.';
        subsView.appendChild(msg);
        return;
      }
      const loadingMsg = document.createElement('div');
      loadingMsg.className = 'cf-ide-sub-card';
      loadingMsg.textContent = `Loading submissions for ${handle}...`;
      subsView.appendChild(loadingMsg);

      try {
        const res = await fetch(`https://codeforces.com/api/user.status?handle=${encodeURIComponent(handle)}&from=1&count=40`);
        const json = await res.json();
        subsView.textContent = '';
        if (json.status !== 'OK' || !Array.isArray(json.result)) {
          throw new Error('Could not fetch submissions');
        }
        const matched = json.result.filter(
          (s) => String(s.problem?.contestId || '') === String(info.contestId) && String(s.problem?.index || '') === String(info.index)
        );
        if (matched.length === 0) {
          const empty = document.createElement('div');
          empty.className = 'cf-ide-sub-card';
          empty.textContent = 'No recent submissions found for this problem.';
          subsView.appendChild(empty);
          return;
        }
        matched.forEach((s) => {
          const card = document.createElement('div');
          card.className = 'cf-ide-sub-card';
          const leftInfo = document.createElement('div');
          const verdictSpan = document.createElement('div');
          verdictSpan.style.fontWeight = '700';
          verdictSpan.style.color = s.verdict === 'OK' ? 'var(--ide-green)' : 'var(--ide-red)';
          verdictSpan.textContent = s.verdict === 'OK' ? 'Accepted' : (s.verdict || 'Pending').replace(/_/g, ' ');
          const subMeta = document.createElement('div');
          subMeta.style.fontSize = '12px';
          subMeta.style.color = 'var(--ide-text-sec)';
          subMeta.textContent = `${s.programmingLanguage} • ${s.timeConsumedMillis} ms • ${Math.round((s.memoryConsumedBytes || 0) / 1024)} KB`;
          leftInfo.appendChild(verdictSpan);
          leftInfo.appendChild(subMeta);

          const openLink = document.createElement('a');
          openLink.className = 'cf-ide-btn cf-ide-btn-sm';
          openLink.href = `/contest/${s.contestId}/submission/${s.id}`;
          openLink.target = '_blank';
          openLink.textContent = `#${s.id}`;
          openLink.style.textDecoration = 'none';

          card.appendChild(leftInfo);
          card.appendChild(openLink);
          subsView.appendChild(card);
        });
      } catch (e) {
        subsView.textContent = '';
        const err = document.createElement('div');
        err.className = 'cf-ide-sub-card';
        err.textContent = 'Could not load submissions right now.';
        subsView.appendChild(err);
      }
    };

    tabProb.addEventListener('click', () => {
      tabProb.classList.add('active');
      tabSubs.classList.remove('active');
      probView.style.display = 'block';
      subsView.style.display = 'none';
    });
    tabSubs.addEventListener('click', () => {
      tabSubs.classList.add('active');
      tabProb.classList.remove('active');
      probView.style.display = 'none';
      subsView.style.display = 'flex';
      loadSubmissions();
    });

    // Vertical Splitter
    const vSplitter = document.createElement('div');
    vSplitter.className = 'cf-ide-v-splitter';

    // Right Column: Editor + Sample Tests
    const rightCol = document.createElement('div');
    rightCol.className = 'cf-ide-right-col';

    // Top-Right: Editor Pane
    const editorPane = document.createElement('div');
    editorPane.className = 'cf-ide-pane cf-ide-editor-pane';
    editorPane.style.height = `${Math.min(82, Math.max(28, prefs[SPLIT_HEIGHT_KEY]))}%`;

    const edTabBar = document.createElement('div');
    edTabBar.className = 'cf-ide-tabbar';

    const edLeftControls = document.createElement('div');
    edLeftControls.className = 'cf-ide-editor-controls';

    const langSelect = document.createElement('select');
    langSelect.className = 'cf-ide-select';
    Object.entries(LANG_LABELS).forEach(([val, lbl]) => {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = lbl;
      if (val === currentLang) opt.selected = true;
      langSelect.appendChild(opt);
    });

    const formatBtn = document.createElement('button');
    formatBtn.className = 'cf-ide-btn cf-ide-btn-sm';
    formatBtn.textContent = 'Format';
    formatBtn.title = 'Format indentation locally';

    edLeftControls.appendChild(langSelect);
    edLeftControls.appendChild(formatBtn);

    const edRightControls = document.createElement('div');
    edRightControls.className = 'cf-ide-editor-controls';

    const fontDownBtn = document.createElement('button');
    fontDownBtn.className = 'cf-ide-btn cf-ide-btn-sm';
    fontDownBtn.textContent = 'A-';
    fontDownBtn.title = 'Decrease font size';

    const fontUpBtn = document.createElement('button');
    fontUpBtn.className = 'cf-ide-btn cf-ide-btn-sm';
    fontUpBtn.textContent = 'A+';
    fontUpBtn.title = 'Increase font size';

    const copyCodeBtn = document.createElement('button');
    copyCodeBtn.className = 'cf-ide-btn cf-ide-btn-sm';
    copyCodeBtn.textContent = 'Copy Code';

    const resetBtn = document.createElement('button');
    resetBtn.className = 'cf-ide-btn cf-ide-btn-sm';
    resetBtn.textContent = 'Reset';
    resetBtn.title = 'Reset to starter template';

    edRightControls.appendChild(fontDownBtn);
    edRightControls.appendChild(fontUpBtn);
    edRightControls.appendChild(copyCodeBtn);
    edRightControls.appendChild(resetBtn);

    edTabBar.appendChild(edLeftControls);
    edTabBar.appendChild(edRightControls);

    const editorWrap = document.createElement('div');
    editorWrap.className = 'cf-ide-editor-wrap';

    gutterEl = document.createElement('div');
    gutterEl.className = 'cf-ide-gutter';
    gutterEl.textContent = '1\n';

    editorTextarea = document.createElement('textarea');
    editorTextarea.className = 'cf-ide-textarea';
    editorTextarea.spellcheck = false;
    editorTextarea.autocomplete = 'off';
    editorTextarea.autocapitalize = 'off';

    editorWrap.appendChild(gutterEl);
    editorWrap.appendChild(editorTextarea);

    const statusbar = document.createElement('div');
    statusbar.className = 'cf-ide-statusbar';
    statusSavedEl = document.createElement('span');
    statusSavedEl.textContent = 'Saved locally';
    statusCursorEl = document.createElement('span');
    statusCursorEl.textContent = 'Ln 1, Col 1';
    statusbar.appendChild(statusSavedEl);
    statusbar.appendChild(statusCursorEl);

    editorPane.appendChild(edTabBar);
    editorPane.appendChild(editorWrap);
    editorPane.appendChild(statusbar);

    const loadCodeForLang = async (langKey) => {
      const storageKey = `cf_code_${info.slug}_${langKey}`;
      const res = await storageGet({ [storageKey]: '' });
      const saved = res[storageKey];
      editorTextarea.value = saved && saved.length > 0 ? saved : (STARTER_TEMPLATES[langKey] || '');
      updateLineNumbers();
      updateCursorStatus();
    };

    const scheduleSaveCode = () => {
      if (statusSavedEl) statusSavedEl.textContent = 'Saving...';
      clearTimeout(saveTimer);
      saveTimer = setTimeout(async () => {
        const storageKey = `cf_code_${info.slug}_${currentLang}`;
        await storageSet({ [storageKey]: editorTextarea.value });
        if (statusSavedEl) statusSavedEl.textContent = 'Saved locally';
      }, 450);
    };

    await loadCodeForLang(currentLang);
    exposeIdeEditorBridge();

    editorTextarea.addEventListener('scroll', () => {
      gutterEl.scrollTop = editorTextarea.scrollTop;
    });

    editorTextarea.addEventListener('input', () => {
      updateLineNumbers();
      updateCursorStatus();
      scheduleSaveCode();
    });

    editorTextarea.addEventListener('click', updateCursorStatus);
    editorTextarea.addEventListener('keyup', updateCursorStatus);

    // IDE keybindings: Tab indent, Shift+Tab unindent, Enter auto-indent, auto-pair
    editorTextarea.addEventListener('keydown', (e) => {
      const start = editorTextarea.selectionStart;
      const end = editorTextarea.selectionEnd;
      const val = editorTextarea.value;

      if (e.key === 'Tab') {
        e.preventDefault();
        if (e.shiftKey) {
          const lineStart = val.lastIndexOf('\n', start - 1) + 1;
          const line = val.slice(lineStart, end);
          if (line.startsWith('    ')) {
            editorTextarea.value = val.slice(0, lineStart) + line.slice(4) + val.slice(end);
            editorTextarea.selectionStart = editorTextarea.selectionEnd = Math.max(lineStart, start - 4);
          }
        } else {
          editorTextarea.value = val.slice(0, start) + '    ' + val.slice(end);
          editorTextarea.selectionStart = editorTextarea.selectionEnd = start + 4;
        }
        updateLineNumbers();
        updateCursorStatus();
        scheduleSaveCode();
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        const lineStart = val.lastIndexOf('\n', start - 1) + 1;
        const currentLine = val.slice(lineStart, start);
        const indentMatch = currentLine.match(/^(\s*)/);
        let indent = indentMatch ? indentMatch[1] : '';
        if (/[{:]$/.test(currentLine.trim())) indent += '    ';
        editorTextarea.value = val.slice(0, start) + '\n' + indent + val.slice(end);
        editorTextarea.selectionStart = editorTextarea.selectionEnd = start + 1 + indent.length;
        updateLineNumbers();
        updateCursorStatus();
        scheduleSaveCode();
        return;
      }

      const pairs = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'" };
      if (pairs[e.key] && start === end) {
        const nextChar = val[start];
        if ((e.key === '"' || e.key === "'") && nextChar === e.key) return;
        e.preventDefault();
        editorTextarea.value = val.slice(0, start) + e.key + pairs[e.key] + val.slice(end);
        editorTextarea.selectionStart = editorTextarea.selectionEnd = start + 1;
        updateLineNumbers();
        updateCursorStatus();
        scheduleSaveCode();
      }
    });

    langSelect.addEventListener('change', async () => {
      currentLang = langSelect.value;
      await storageSet({ [LANG_PREF_KEY]: currentLang });
      await loadCodeForLang(currentLang);
    });

    formatBtn.addEventListener('click', () => {
      editorTextarea.value = formatCodeLocally(editorTextarea.value, currentLang);
      updateLineNumbers();
      scheduleSaveCode();
      toastNotify('Code formatted', 'success');
    });

    copyCodeBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(editorTextarea.value);
        toastNotify('Code copied!', 'success');
      } catch (e) {}
    });

    resetBtn.addEventListener('click', () => {
      editorTextarea.value = STARTER_TEMPLATES[currentLang] || '';
      updateLineNumbers();
      updateCursorStatus();
      scheduleSaveCode();
      toastNotify('Reset to template', 'success');
    });

    const applyFontSize = () => {
      editorTextarea.style.fontSize = `${currentFontSize}px`;
      gutterEl.style.fontSize = `${currentFontSize}px`;
    };
    fontDownBtn.addEventListener('click', () => {
      currentFontSize = Math.max(11, currentFontSize - 1);
      applyFontSize();
    });
    fontUpBtn.addEventListener('click', () => {
      currentFontSize = Math.min(22, currentFontSize + 1);
      applyFontSize();
    });

    // Horizontal Splitter
    const hSplitter = document.createElement('div');
    hSplitter.className = 'cf-ide-h-splitter';

    // Bottom-Right: Sample Tests & Test Result
    const testsPane = document.createElement('div');
    testsPane.className = 'cf-ide-pane cf-ide-tests-pane';

    const testsTabBar = document.createElement('div');
    testsTabBar.className = 'cf-ide-tabbar';
    const testsTabs = document.createElement('div');
    testsTabs.className = 'cf-ide-tabs';

    const tabSamples = document.createElement('button');
    tabSamples.className = 'cf-ide-tab active';
    tabSamples.textContent = 'Sample Tests';

    const tabResults = document.createElement('button');
    tabResults.className = 'cf-ide-tab';
    tabResults.textContent = 'Test Result';

    testsTabs.appendChild(tabSamples);
    testsTabs.appendChild(tabResults);
    testsTabBar.appendChild(testsTabs);

    const testsBody = document.createElement('div');
    testsBody.className = 'cf-ide-tests-body';

    const renderTestsBody = () => {
      testsBody.textContent = '';

      if (activeBottomTab === 'results') {
        if (!testResultsState) {
          const empty = document.createElement('div');
          empty.style.color = 'var(--ide-text-muted)';
          empty.style.fontSize = '13px';
          empty.textContent = 'Click "Run" above to execute your code against the sample test cases.';
          testsBody.appendChild(empty);
          return;
        }
        if (testResultsState.loading) {
          const loading = document.createElement('div');
          loading.style.color = 'var(--ide-amber)';
          loading.style.fontSize = '13px';
          loading.style.fontWeight = '600';
          loading.textContent = 'Running test cases on Judge0 CE...';
          testsBody.appendChild(loading);
          return;
        }
        if (testResultsState.error) {
          const banner = document.createElement('div');
          banner.className = 'cf-ide-verdict-banner cf-ide-verdict-err';
          banner.textContent = testResultsState.error;
          testsBody.appendChild(banner);
          return;
        }

        const results = testResultsState.results || [];
        const allPassed = results.length > 0 && results.every((r) => r.passed);
        const firstBad = results.find((r) => !r.passed);
        const summaryBanner = document.createElement('div');
        summaryBanner.className = `cf-ide-verdict-banner ${allPassed ? 'cf-ide-verdict-ok' : 'cf-ide-verdict-err'}`;
        const vText = document.createElement('span');
        vText.textContent = allPassed
          ? `Accepted (${results.length}/${results.length} cases passed)`
          : (firstBad ? firstBad.verdict : 'Failed');
        const activeRes = results[activeCaseIdx] || results[0];
        const vMeta = document.createElement('span');
        vMeta.style.fontSize = '12px';
        vMeta.style.fontWeight = '500';
        vMeta.textContent = activeRes ? `Time: ${activeRes.time}  •  Memory: ${activeRes.memory}` : '';
        summaryBanner.appendChild(vText);
        summaryBanner.appendChild(vMeta);
        testsBody.appendChild(summaryBanner);

        const pills = document.createElement('div');
        pills.className = 'cf-ide-case-pills';
        results.forEach((r, idx) => {
          const pill = document.createElement('button');
          pill.className = `cf-ide-case-pill ${r.passed ? 'passed' : 'failed'}${idx === activeCaseIdx ? ' active' : ''}`;
          pill.textContent = `Case ${idx + 1}`;
          pill.addEventListener('click', () => {
            activeCaseIdx = idx;
            renderTestsBody();
          });
          pills.appendChild(pill);
        });
        testsBody.appendChild(pills);

        if (activeRes) {
          if (activeRes.compileOutput) {
            const lbl = document.createElement('div');
            lbl.className = 'cf-ide-io-label';
            lbl.textContent = 'Compiler Output';
            const pre = document.createElement('pre');
            pre.className = 'cf-ide-io-pre';
            pre.style.color = 'var(--ide-red)';
            pre.textContent = activeRes.compileOutput;
            testsBody.appendChild(lbl);
            testsBody.appendChild(pre);
          }

          const tc = casesState[activeCaseIdx];
          if (tc) {
            const lblIn = document.createElement('div');
            lblIn.className = 'cf-ide-io-label';
            lblIn.textContent = 'Input';
            const preIn = document.createElement('pre');
            preIn.className = 'cf-ide-io-pre';
            preIn.textContent = tc.input || '(empty)';
            testsBody.appendChild(lblIn);
            testsBody.appendChild(preIn);
          }

          const lblOut = document.createElement('div');
          lblOut.className = 'cf-ide-io-label';
          lblOut.textContent = 'Your Output';
          const preOut = document.createElement('pre');
          preOut.className = 'cf-ide-io-pre';
          preOut.textContent = activeRes.stdout || activeRes.stderr || '(no output)';
          testsBody.appendChild(lblOut);
          testsBody.appendChild(preOut);

          if (tc && tc.expected !== '') {
            const lblExp = document.createElement('div');
            lblExp.className = 'cf-ide-io-label';
            lblExp.textContent = 'Expected Output';
            const preExp = document.createElement('pre');
            preExp.className = 'cf-ide-io-pre';
            preExp.textContent = tc.expected;
            testsBody.appendChild(lblExp);
            testsBody.appendChild(preExp);
          }
        }
        return;
      }

      // Sample Tests tab
      const pills = document.createElement('div');
      pills.className = 'cf-ide-case-pills';
      casesState.forEach((tc, idx) => {
        const pill = document.createElement('button');
        pill.className = `cf-ide-case-pill${idx === activeCaseIdx ? ' active' : ''}`;
        pill.textContent = `Case ${idx + 1}`;
        pill.addEventListener('click', () => {
          activeCaseIdx = idx;
          renderTestsBody();
        });
        pills.appendChild(pill);
      });

      if (casesState.length < 5) {
        const addBtn = document.createElement('button');
        addBtn.className = 'cf-ide-case-pill';
        addBtn.textContent = '+';
        addBtn.title = 'Add custom test case';
        addBtn.addEventListener('click', () => {
          casesState.push({ input: '', expected: '', custom: true });
          activeCaseIdx = casesState.length - 1;
          renderTestsBody();
        });
        pills.appendChild(addBtn);
      }
      testsBody.appendChild(pills);

      const cur = casesState[activeCaseIdx] || casesState[0];
      if (cur) {
        const lblIn = document.createElement('div');
        lblIn.className = 'cf-ide-io-label';
        lblIn.textContent = 'Input';
        const taIn = document.createElement('textarea');
        taIn.className = 'cf-ide-io-box';
        taIn.value = cur.input;
        taIn.addEventListener('input', () => { cur.input = taIn.value; });

        const lblOut = document.createElement('div');
        lblOut.className = 'cf-ide-io-label';
        lblOut.textContent = 'Expected Output';
        const taOut = document.createElement('textarea');
        taOut.className = 'cf-ide-io-box';
        taOut.value = cur.expected;
        taOut.addEventListener('input', () => { cur.expected = taOut.value; });

        testsBody.appendChild(lblIn);
        testsBody.appendChild(taIn);
        testsBody.appendChild(lblOut);
        testsBody.appendChild(taOut);
      }
    };

    tabSamples.addEventListener('click', () => {
      activeBottomTab = 'samples';
      tabSamples.classList.add('active');
      tabResults.classList.remove('active');
      renderTestsBody();
    });
    tabResults.addEventListener('click', () => {
      activeBottomTab = 'results';
      tabResults.classList.add('active');
      tabSamples.classList.remove('active');
      renderTestsBody();
    });

    renderTestsBody();

    testsPane.appendChild(testsTabBar);
    testsPane.appendChild(testsBody);

    rightCol.appendChild(editorPane);
    rightCol.appendChild(hSplitter);
    rightCol.appendChild(testsPane);

    workspace.appendChild(leftPane);
    workspace.appendChild(vSplitter);
    workspace.appendChild(rightCol);

    ideRoot.appendChild(topbar);
    ideRoot.appendChild(workspace);
    document.body.appendChild(ideRoot);

    // ── Drag Resize Handlers ─────────────────────────────────────────────
    vSplitter.addEventListener('mousedown', (e) => {
      e.preventDefault();
      vSplitter.classList.add('dragging');
      const onMove = (mv) => {
        const rect = workspace.getBoundingClientRect();
        const pct = ((mv.clientX - rect.left) / rect.width) * 100;
        const clamped = Math.min(72, Math.max(25, pct));
        leftPane.style.width = `${clamped}%`;
      };
      const onUp = () => {
        vSplitter.classList.remove('dragging');
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        const pct = parseFloat(leftPane.style.width) || 46;
        storageSet({ [SPLIT_WIDTH_KEY]: pct });
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });

    hSplitter.addEventListener('mousedown', (e) => {
      e.preventDefault();
      hSplitter.classList.add('dragging');
      const onMove = (mv) => {
        const rect = rightCol.getBoundingClientRect();
        const pct = ((mv.clientY - rect.top) / rect.height) * 100;
        const clamped = Math.min(82, Math.max(28, pct));
        editorPane.style.height = `${clamped}%`;
      };
      const onUp = () => {
        hSplitter.classList.remove('dragging');
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        const pct = parseFloat(editorPane.style.height) || 64;
        storageSet({ [SPLIT_HEIGHT_KEY]: pct });
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });

    // ── Top Bar Button Handlers ──────────────────────────────────────────
    copyBtn.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('lc-copier:trigger-copy', {
        detail: { code: editorTextarea.value, language: currentLang },
      }));
    });

    complexityBtn.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('lc-copier:trigger-complexity', {
        detail: { code: editorTextarea.value, language: currentLang },
      }));
    });

    runBtn.addEventListener('click', async () => {
      if (!browserAPI?.runtime?.sendMessage) {
        toastNotify('Extension runtime unavailable', 'error');
        return;
      }
      runBtn.disabled = true;
      activeBottomTab = 'results';
      tabResults.classList.add('active');
      tabSamples.classList.remove('active');
      testResultsState = { loading: true };
      renderTestsBody();

      try {
        const res = await browserAPI.runtime.sendMessage({
          action: 'runJudge0',
          payload: {
            code: editorTextarea.value,
            language: currentLang,
            cases: casesState,
            timeLimit: meta.timeNum,
          },
        });
        testResultsState = res || { success: false, error: 'No response from runner.' };
      } catch (err) {
        testResultsState = { success: false, error: err.message || 'Runner failed.' };
      }

      runBtn.disabled = false;
      renderTestsBody();
    });

    submitBtn.addEventListener('click', () => {
      const handle = detectUserHandle();
      if (!handle) {
        toastNotify('Please login to Codeforces first to submit', 'error');
        return;
      }
      const code = editorTextarea.value;
      if (!code || !code.trim()) {
        toastNotify('Write your solution before submitting', 'error');
        return;
      }

      // Select language in Codeforces sidebar dropdown if available
      const cfSelect = document.querySelector('select[name="programTypeId"]');
      const fileInput = document.querySelector('input[type="file"][name="sourceFile"]');
      const cfSubmitBtn = document.querySelector('#sidebarSubmitButton');

      if (cfSelect && fileInput && cfSubmitBtn) {
        const matcher = CF_LANG_MATCHERS[currentLang];
        if (matcher) {
          const opts = Array.from(cfSelect.options);
          const picked = opts.find((o) => o.value === matcher.preferred)
            || opts.find((o) => matcher.pattern.test(o.textContent.trim()));
          if (picked && cfSelect.value !== picked.value) {
            cfSelect.value = picked.value;
            cfSelect.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }

        const blob = new Blob([code], { type: 'text/plain' });
        const file = new File([blob], 'solution.txt', { type: 'text/plain' });
        const dt = new DataTransfer();
        dt.items.add(file);
        fileInput.files = dt.files;
        fileInput.dispatchEvent(new Event('change', { bubbles: true }));

        submitBtn.disabled = true;
        toastNotify('Submitting to Codeforces...', 'success');
        setTimeout(() => {
          cfSubmitBtn.click();
          submitBtn.disabled = false;
        }, 200);
      } else {
        // Problemset pages sometimes omit the inline submit sidebar; copy & redirect to submit page
        navigator.clipboard.writeText(code).catch(() => {});
        const submitUrl = info.contestId
          ? `/contest/${info.contestId}/submit?submittedProblemIndex=${encodeURIComponent(info.index)}`
          : '/problemset/submit';
        toastNotify('Code copied — opening Codeforces submit page', 'success');
        setTimeout(() => {
          window.location.href = submitUrl;
        }, 500);
      }
    });
  }

  if (isCFProblemPage()) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', buildIde);
    } else {
      buildIde();
    }
  }
})();
