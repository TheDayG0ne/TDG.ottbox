/**
 * VIP1003G firmware web UI
 * Vanilla JS: navigation, animated section switching, mock interactions.
 */
(() => {
  'use strict';

  // ─── Page meta ───
  const PAGE_META = {
    dashboard: { kicker: 'Панель управления',  title: 'Обзор <span class="accent">устройства</span><span class="period">.</span>' },
    network:   { kicker: 'Сетевые настройки',   title: 'Настройки <span class="accent">сети</span><span class="period">.</span>' },
    media:     { kicker: 'IPTV / медиа',         title: 'Медиа <span class="accent">плеер</span><span class="period">.</span>' },
    system:    { kicker: 'Система',              title: 'Системные <span class="accent">настройки</span><span class="period">.</span>' },
    about:     { kicker: 'Информация',           title: 'Об <span class="accent">устройстве</span><span class="period">.</span>' }
  };

  // ─── State ───
  const state = {
    page: 'dashboard',
    playing: true,
    currentUrl: 'http://192.168.1.10:8080/stream.ts',
    uptimeSeconds: (2 * 3600) + (14 * 60) + 36,
    switching: false
  };

  // ─── Helpers ───
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = () => false;

  function pad(n) { return String(n).padStart(2, '0'); }

  function formatUptime(totalSeconds) {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
  }

  function nowTime() {
    const d = new Date();
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  function showToast(message, type) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.className = 'toast show' + (type ? ' ' + type : '');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => { el.classList.remove('show'); }, 2600);
  }

  function setStatus(el, message, type) {
    if (!el) return;
    el.textContent = message;
    el.className = 'form-status' + (type ? ' ' + type : '');
  }

  function detectProtocol(url) {
    const u = (url || '').trim().toLowerCase();
    if (u.startsWith('rtsp://')) return 'RTSP';
    if (u.startsWith('udp://') || u.startsWith('rtp://')) return 'UDP';
    if (u.includes('.m3u8')) return 'HLS';
    if (u.startsWith('https://')) return 'HTTPS';
    if (u.startsWith('http://')) return 'HTTP';
    return 'STREAM';
  }

  function guessContainer(url) {
    const u = (url || '').toLowerCase();
    if (u.includes('.m3u8')) return 'HLS (MPEG-TS)';
    if (u.startsWith('rtsp://')) return 'RTSP/RTP';
    if (u.startsWith('udp://')) return 'MPEG-TS (UDP)';
    if (u.endsWith('.ts')) return 'MPEG-TS';
    return 'Auto';
  }

  function scrollToTop() {
    if (reduceMotion()) {
      window.scrollTo(0, 0);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  // ─── Footer year ───
  const footerYear = $('#footerYear');
  if (footerYear) footerYear.textContent = String(new Date().getFullYear());

  // ─── Navigation ───
  const navItems = $$('.nav-item[data-page]');
  const pages = $$('.page[id^="page-"]');
  const sidebar = $('#sidebar');
  const mobileToggle = $('#mobileNavToggle');
  const navIndicator = $('#navIndicator');

  // Overlay for mobile nav
  const overlay = document.createElement('div');
  overlay.className = 'nav-overlay';
  document.body.appendChild(overlay);

  function openNav() {
    sidebar.classList.add('open');
    overlay.classList.add('show');
    mobileToggle.classList.add('open');
    mobileToggle.setAttribute('aria-expanded', 'true');
  }
  function closeNav() {
    sidebar.classList.remove('open');
    overlay.classList.remove('show');
    mobileToggle.classList.remove('open');
    mobileToggle.setAttribute('aria-expanded', 'false');
  }

  mobileToggle.addEventListener('click', () => {
    sidebar.classList.contains('open') ? closeNav() : openNav();
  });
  overlay.addEventListener('click', closeNav);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeNav();
  });

  function positionNavIndicator(animate) {
    const active = $('.nav-item.active', sidebar);
    if (!active || !navIndicator) return;
    const nav = active.parentElement;
    const navRect = nav.getBoundingClientRect();
    const itemRect = active.getBoundingClientRect();
    const top = itemRect.top - navRect.top + nav.scrollTop;
    if (!animate) navIndicator.style.transition = 'none';
    navIndicator.style.opacity = '1';
    navIndicator.style.transform = `translateY(${top}px)`;
    navIndicator.style.height = `${active.offsetHeight}px`;
    if (!animate) {
      // force reflow then restore transition
      navIndicator.offsetHeight; // eslint-disable-line no-unused-expressions
      navIndicator.style.transition = '';
    }
  }

  window.addEventListener('resize', () => positionNavIndicator(false));

  function revealPage(pageEl) {
    const items = $$('.reveal', pageEl);
    items.forEach((el, i) => {
      el.classList.remove('is-visible');
      el.style.setProperty('--reveal-delay', reduceMotion() ? '0ms' : `${Math.min(i * 60, 360)}ms`);
    });
    // Trigger reveal on next frame
    requestAnimationFrame(() => {
      items.forEach((el) => el.classList.add('is-visible'));
    });
  }

  function goToPage(name, opts) {
    const options = opts || {};
    if (!PAGE_META[name]) return;
    if (state.switching && !options.force) return;

    const current = $('.page.active');
    const next = $('#page-' + name);
    if (!next) return;

    if (current === next) {
      closeNav();
      return;
    }

    state.page = name;

    navItems.forEach(btn => {
      const active = btn.dataset.page === name;
      btn.classList.toggle('active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    positionNavIndicator(!reduceMotion());

    const meta = PAGE_META[name];
    $('#pageKicker').textContent = meta.kicker;
    $('#pageTitle').innerHTML = meta.title;
    const uni = document.querySelector('.universe');
    if (uni) uni.dataset.page = name;

    const finishSwitch = () => {
      pages.forEach(p => { p.classList.remove('active', 'leaving'); });
      next.classList.add('active');
      state.switching = false;
      revealPage(next);
      scrollToTop();
      try { history.replaceState(null, '', '#' + name); } catch (_) { /* ignore */ }
    };

    if (reduceMotion() || !current) {
      finishSwitch();
    } else {
      state.switching = true;
      // Crossfade: show next immediately while current leaves (stacked grid)
      current.classList.remove('active');
      current.classList.add('leaving');
      next.classList.add('active');
      revealPage(next);
      scrollToTop();
      try { history.replaceState(null, '', '#' + name); } catch (_) { /* ignore */ }

      const cleanup = () => {
        current.classList.remove('leaving');
        state.switching = false;
      };
      const onDone = (e) => {
        if (e.target !== current || e.animationName !== 'pageOut') return;
        current.removeEventListener('animationend', onDone);
        cleanup();
      };
      current.addEventListener('animationend', onDone);
      setTimeout(() => {
        if (current.classList.contains('leaving')) {
          current.removeEventListener('animationend', onDone);
          cleanup();
        }
      }, 480);
    }

    closeNav();
  }

  navItems.forEach(btn => {
    btn.addEventListener('click', () => goToPage(btn.dataset.page));
  });

  // data-goto buttons
  document.addEventListener('click', (e) => {
    const target = e.target.closest('[data-goto]');
    if (target) {
      e.preventDefault();
      goToPage(target.getAttribute('data-goto'));
    }
  });

  // Initial page from hash
  const initial = (location.hash || '').replace('#', '');
  const startPage = (initial && PAGE_META[initial]) ? initial : 'dashboard';
  // Set initial state without animation
  pages.forEach(p => p.classList.toggle('active', p.id === 'page-' + startPage));
  navItems.forEach(btn => {
    const active = btn.dataset.page === startPage;
    btn.classList.toggle('active', active);
    if (active) btn.setAttribute('aria-current', 'page');
  });
  state.page = startPage;
  $('#pageKicker').textContent = PAGE_META[startPage].kicker;
  $('#pageTitle').innerHTML = PAGE_META[startPage].title;
  const uniInit = document.querySelector('.universe');
  if (uniInit) uniInit.dataset.page = startPage;
  positionNavIndicator(false);
  requestAnimationFrame(() => {
    revealPage($('#page-' + startPage));
    // Animate meters in after reveal
    animateMeters();
  });

  // ─── Meters ───
  function animateMeters() {
    // Trigger CSS transition by setting width after paint
    $$('.meter-bar').forEach(bar => {
      const target = bar.getAttribute('style')?.match(/width:\s*([^;]+)/)?.[1] || bar.style.width;
      if (!target) return;
      bar.dataset.targetWidth = target;
      bar.style.width = '0%';
      requestAnimationFrame(() => {
        requestAnimationFrame(() => { bar.style.width = target; });
      });
    });
  }

  function setMeter(id, percent) {
    const bar = $('#' + id);
    if (!bar) return;
    const val = Math.max(0, Math.min(100, percent)) + '%';
    bar.style.width = val;
  }

  // ─── Uptime ───
  function tickUptime() {
    state.uptimeSeconds += 1;
    const t = formatUptime(state.uptimeSeconds);
    const top = $('#topUptime');
    const stat = $('#statUptime');
    if (top) top.textContent = t;
    if (stat) stat.textContent = t;
  }
  tickUptime();
  setInterval(tickUptime, 1000);

  // Fake bitrate jitter when playing
  function jitterBitrate() {
    if (!state.playing) return;
    const base = 4.2;
    const v = (base + (Math.random() * 0.6 - 0.3)).toFixed(1);
    const text = v + ' Мбит/с';
    const el1 = $('#npBitrate');
    const el2 = $('#pBitrate');
    if (el1) el1.textContent = text;
    if (el2) el2.textContent = text;
  }
  setInterval(jitterBitrate, 3000);

  // ─── Logs ───
  function updateLogCount() {
    const box = $('#sysLog');
    const count = $('#logCount');
    if (box && count) count.textContent = String(box.children.length);
  }

  function appendLog(level, message, targetId) {
    const targets = targetId ? [$('#' + targetId)] : [$('#dashLog'), $('#sysLog')];
    targets.forEach(box => {
      if (!box) return;
      const line = document.createElement('div');
      line.className = 'log-line';
      line.dataset.level = level;
      line.innerHTML =
        '<span class="log-time">' + nowTime() + '</span>' +
        '<span class="log-level ' + level + '">' + level.toUpperCase() + '</span>' +
        '<span class="log-msg"></span>';
      line.querySelector('.log-msg').textContent = message;
      box.appendChild(line);
      while (box.children.length > 200) box.removeChild(box.firstChild);
      box.scrollTop = box.scrollHeight;
    });
    updateLogCount();
    applyLogFilter();
  }

  updateLogCount();

  // ─── Quick actions (dashboard) ───
  function doReboot() {
    showToast('Перезагрузка запланирована (прототип).', 'warn');
    appendLog('warn', 'system: перезагрузка по запросу пользователя (webui)');
  }

  $('#quickRebootBtn').addEventListener('click', doReboot);

  $$('.action-tile[data-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;
      switch (action) {
        case 'reboot':
          doReboot();
          break;
        case 'stop-stream':
          stopStream();
          showToast('Поток остановлен.');
          break;
        case 'clear-cache':
          appendLog('info', 'system: очистка кэша и временных файлов');
          showToast('Кэш очищен.', 'success');
          break;
        case 'identify':
          appendLog('info', 'gpio: индикатор идентификации — мигание 5 сек');
          showToast('Индикатор на корпусе мигает.');
          break;
        default:
          showToast('Действие недоступно в прототипе.');
      }
    });
  });

  // ─── Network ───
  const netMode = $('#netMode');
  const staticBlocks = [$('#staticFields'), $('#staticFields2')];
  const netDefaults = {
    mode: 'dhcp',
    ip: '192.168.1.50',
    mask: '255.255.255.0',
    gw: '192.168.1.1',
    dns: '8.8.8.8',
    host: 'vip1003g'
  };

  function syncNetMode() {
    const isStatic = netMode.value === 'static';
    staticBlocks.forEach(block => {
      if (!block) return;
      block.querySelectorAll('input').forEach(inp => { inp.disabled = !isStatic; });
      block.style.opacity = isStatic ? '1' : '0.55';
    });
  }

  netMode.addEventListener('change', syncNetMode);
  syncNetMode();

  $('#netReset').addEventListener('click', () => {
    netMode.value = netDefaults.mode;
    $('#netIp').value = netDefaults.ip;
    $('#netMask').value = netDefaults.mask;
    $('#netGw').value = netDefaults.gw;
    $('#netDns').value = netDefaults.dns;
    $('#netHost').value = netDefaults.host;
    syncNetMode();
    setStatus($('#netStatus'), 'Настройки сброшены к значениям по умолчанию.');
  });

  $('#networkForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const mode = netMode.value;
    const ip = $('#netIp').value.trim() || netDefaults.ip;
    const host = $('#netHost').value.trim() || netDefaults.host;

    $('#kvIp').textContent = ip;
    $('#topIp').textContent = ip;
    $('#statIp').textContent = ip;
    $$('#page-network .kv').forEach(row => {
      const key = row.querySelector('.kv-key');
      const val = row.querySelector('.kv-val');
      if (!key || !val) return;
      const k = key.textContent.trim().toLowerCase();
      if (k === 'режим') val.textContent = mode === 'dhcp' ? 'DHCP' : 'Static';
      if (k === 'ip-адрес') val.textContent = ip;
      if (k === 'маска') val.textContent = $('#netMask').value.trim();
      if (k === 'шлюз') val.textContent = $('#netGw').value.trim();
      if (k === 'dns') val.textContent = $('#netDns').value.trim();
    });

    appendLog('info', `net: конфигурация применена (mode=${mode}, ip=${ip}, host=${host})`);
    setStatus($('#netStatus'), 'Настройки сохранены. Интерфейс перезапущен (прототип).', 'success');
    showToast('Сетевые настройки применены.', 'success');
  });

  // ─── Player / Media ───
  const streamUrlInput = $('#streamUrl');
  const playerStatus = $('#playerStatus');

  function setPlaying(playing, url) {
    state.playing = playing;
    if (url) state.currentUrl = url.trim();

    const urlText = state.currentUrl || '—';
    const proto = detectProtocol(urlText);
    const container = guessContainer(urlText);

    const badgeHtmlPlaying = '<span class="dot dot-ok inline"></span>PLAYING';
    const badgeHtmlStopped = '<span class="dot dot-off inline"></span>STOPPED';

    const playerBadge = $('#playerBadge');
    const mediaBadge = $('#mediaBadge');
    if (playerBadge) {
      playerBadge.innerHTML = playing ? badgeHtmlPlaying : badgeHtmlStopped;
      playerBadge.classList.toggle('badge-live', playing);
    }
    if (mediaBadge) {
      mediaBadge.innerHTML = playing ? badgeHtmlPlaying : badgeHtmlStopped;
      mediaBadge.classList.toggle('badge-live', playing);
    }

    const npUrl = $('#npUrl');
    const dashTogglePlay = $('#dashTogglePlay');
    const npBitrate = $('#npBitrate');
    if (npUrl) npUrl.textContent = urlText;
    if (dashTogglePlay) dashTogglePlay.textContent = playing ? 'Пауза' : 'Запустить';
    if (npBitrate) npBitrate.textContent = playing ? '4.2 Мбит/с' : '—';

    const pvState = $('#pvState');
    const pvUrl = $('#pvUrl');
    const pState = $('#pState');
    const pContainer = $('#pContainer');
    const pBitrate = $('#pBitrate');
    const pBuffer = $('#pBuffer');
    if (pvState) pvState.textContent = playing ? 'Воспроизведение' : 'Остановлено';
    if (pvUrl) pvUrl.textContent = urlText;
    if (pState) pState.textContent = playing ? 'Playing' : 'Stopped';
    if (pContainer) pContainer.textContent = container;
    if (pBitrate) pBitrate.textContent = playing ? '4.2 Мбит/с' : '0 Мбит/с';
    if (pBuffer) pBuffer.textContent = playing ? '72%' : '0%';
    setMeter('bufBar', playing ? 72 : 0);

    const pvIcon = $('#pvIcon');
    if (pvIcon) {
      if (playing) {
        pvIcon.classList.remove('stopped');
        pvIcon.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 6.5v11l9-5.5z"/></svg>';
      } else {
        pvIcon.classList.add('stopped');
        pvIcon.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.5"/></svg>';
      }
    }

    $$('.playlist-item').forEach(item => {
      item.classList.toggle('active', item.dataset.url === urlText);
    });

    // Update protocol label in dashboard meta
    const metaVals = $$('#page-dashboard .np-meta .meta-value');
    if (metaVals[0]) {
      const protoLabel = proto + (container.includes('MPEG-TS') && proto === 'HTTP' ? '/TS' : '');
      metaVals[0].textContent = protoLabel;
    }
  }

  function startStream(url) {
    const u = (url || (streamUrlInput ? streamUrlInput.value : '')).trim();
    if (!u) {
      setStatus(playerStatus, 'Укажите URL потока.', 'error');
      if (streamUrlInput) streamUrlInput.focus();
      return;
    }
    if (streamUrlInput) streamUrlInput.value = u;
    setPlaying(true, u);
    appendLog('ok', `player: запуск потока ${u}`);
    appendLog('info', `video: декодер инициализирован (${detectProtocol(u)})`);
    setStatus(playerStatus, 'Поток запущен (прототип).', 'success');
  }

  function stopStream() {
    setPlaying(false, state.currentUrl);
    appendLog('info', 'player: воспроизведение остановлено');
    setStatus(playerStatus, 'Поток остановлен.');
  }

  const playerForm = $('#playerForm');
  if (playerForm) {
    playerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      startStream();
    });
  }

  const stopBtn = $('#stopBtn');
  if (stopBtn) {
    stopBtn.addEventListener('click', () => {
      stopStream();
      showToast('Поток остановлен.');
    });
  }

  // Playlist clicks
  $$('.playlist-item').forEach(item => {
    item.addEventListener('click', () => {
      const url = item.dataset.url || '';
      if (streamUrlInput) streamUrlInput.value = url;
      startStream(url);
      const name = item.querySelector('.playlist-name')?.textContent || 'поток';
      showToast('Запуск потока: ' + name);
    });
  });

  // Dashboard toggle
  const dashTogglePlay = $('#dashTogglePlay');
  if (dashTogglePlay) {
    dashTogglePlay.addEventListener('click', () => {
      if (state.playing) {
        stopStream();
        showToast('Воспроизведение остановлено.');
      } else {
        startStream(state.currentUrl);
        showToast('Воспроизведение запущено.', 'success');
      }
    });
  }

  // Initialize player state
  setPlaying(true, state.currentUrl);

  // ─── System: update ───
  const updateForm = $('#updateForm');
  if (updateForm) {
    updateForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fileInput = $('#fwFile');
      const file = fileInput && fileInput.files && fileInput.files[0];
      if (!file) {
        setStatus($('#updateStatus'), 'Выберите файл прошивки.', 'error');
        return;
      }
      const name = file.name;
      appendLog('warn', `update: загружен файл ${name} (${Math.round(file.size / 1024)} КБ) — проверка (прототип)`);
      setStatus($('#updateStatus'), `Файл «${name}» принят. Установка в прототипе не выполняется.`, 'success');
      showToast('Обновление: файл принят (прототип).', 'warn');
    });
  }

  // ─── System: toggles ───
  function wireToggle(id, label, onMsg, offMsg) {
    const el = $('#' + id);
    if (!el) return;
    el.addEventListener('change', () => {
      const on = el.checked;
      appendLog(on ? 'ok' : 'warn', `service: ${label} — ${on ? onMsg : offMsg}`);
      showToast(`${label}: ${on ? 'включено' : 'выключено'}.`, on ? 'success' : undefined);
    });
  }

  wireToggle('toggleSsh', 'SSH', 'включён (порт 22)', 'отключён');
  wireToggle('toggleUart', 'UART-консоль', 'включена (ttyS0 115200)', 'отключена');
  wireToggle('toggleTelnet', 'Telnet', 'включён (порт 23)', 'отключён');
  wireToggle('toggleAutoplay', 'Автозапуск плеера', 'включён', 'отключён');

  // ─── System: reboot buttons ───
  const btnReboot = $('#btnReboot');
  if (btnReboot) btnReboot.addEventListener('click', doReboot);
  const btnRebootBootloader = $('#btnRebootBootloader');
  if (btnRebootBootloader) {
    btnRebootBootloader.addEventListener('click', () => {
      appendLog('warn', 'system: запрос перезагрузки в загрузчик (bootloader)');
      showToast('Перезагрузка в загрузчик (прототип).', 'warn');
    });
  }

  // ─── System: logs filter/clear/refresh ───
  const logFilter = $('#logFilter');
  let activeFilter = 'all';

  function applyLogFilter() {
    const lines = $$('#sysLog .log-line');
    lines.forEach(line => {
      const level = line.dataset.level || 'info';
      const show = activeFilter === 'all' || level === activeFilter;
      line.style.display = show ? '' : 'none';
    });
    updateLogCount();
  }

  if (logFilter) {
    logFilter.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip[data-filter]');
      if (!chip) return;
      activeFilter = chip.dataset.filter;
      $$('.chip', logFilter).forEach(c => c.classList.toggle('active', c === chip));
      applyLogFilter();
    });
  }

  const btnClearLog = $('#btnClearLog');
  if (btnClearLog) {
    btnClearLog.addEventListener('click', () => {
      const sysLog = $('#sysLog');
      if (sysLog) sysLog.innerHTML = '';
      updateLogCount();
      showToast('Журнал очищен.');
    });
  }

  const btnRefreshLog = $('#btnRefreshLog');
  if (btnRefreshLog) {
    btnRefreshLog.addEventListener('click', () => {
      appendLog('info', 'webui: журнал обновлён');
      applyLogFilter();
      showToast('Журнал обновлён.');
    });
  }

  // ─── Collapsibles ───
  $$('.collapse-toggle').forEach(btn => {
    const targetId = btn.getAttribute('aria-controls');
    const body = targetId ? document.getElementById(targetId) : null;
    const container = btn.closest('.collapse');
    if (!body || !container) return;

    btn.addEventListener('click', () => {
      const open = container.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

})();
