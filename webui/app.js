/**
 * TDG.ottbox web UI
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
    switching: false,
    mode: 'player', // tv | player | kiosk
    channels: [],
    currentChannel: -1,
    kiosk: { type: 'stream', url: '', interval: 10, widgets: true, running: false }
  };

  const STORAGE_KEY = 'tdg.ottbox.config';
  function saveConfig() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        mode: state.mode,
        currentUrl: state.currentUrl,
        channels: state.channels,
        currentChannel: state.currentChannel,
        kiosk: state.kiosk
      }));
    } catch (_) { /* ignore */ }
  }
  function loadConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const cfg = JSON.parse(raw);
      if (cfg && typeof cfg === 'object') {
        if (['tv','player','kiosk'].includes(cfg.mode)) state.mode = cfg.mode;
        if (typeof cfg.currentUrl === 'string' && cfg.currentUrl) state.currentUrl = cfg.currentUrl;
        if (Array.isArray(cfg.channels)) state.channels = cfg.channels.filter(c => c && c.url).slice(0, 500);
        if (Number.isInteger(cfg.currentChannel)) state.currentChannel = cfg.currentChannel;
        if (cfg.kiosk && typeof cfg.kiosk === 'object') state.kiosk = Object.assign(state.kiosk, cfg.kiosk);
      }
    } catch (_) { /* ignore */ }
  }
  loadConfig();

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

  // ─── Confirm modal / reboot / boot ───
  const confirmModal = $('#confirmModal');
  const confirmTitle = $('#confirmTitle');
  const confirmText = $('#confirmText');
  const confirmOk = $('#confirmOk');
  const confirmCancel = $('#confirmCancel');
  let confirmAction = null;

  function openConfirm(opts) {
    confirmTitle.textContent = opts.title || 'Подтвердите действие';
    confirmText.textContent = opts.text || '';
    confirmOk.textContent = opts.okText || 'Подтвердить';
    confirmAction = opts.onOk || null;
    confirmModal.classList.add('show');
    confirmModal.setAttribute('aria-hidden', 'false');
  }
  function closeConfirm() {
    confirmModal.classList.remove('show');
    confirmModal.setAttribute('aria-hidden', 'true');
    confirmAction = null;
  }
  confirmCancel.addEventListener('click', closeConfirm);
  $('#confirmBackdrop').addEventListener('click', closeConfirm);
  confirmOk.addEventListener('click', () => {
    const fn = confirmAction;
    closeConfirm();
    if (fn) fn();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && confirmModal.classList.contains('show')) closeConfirm();
  });

  function syncOverlayBody() {
    const any = document.querySelectorAll('.overlay-screen.show').length > 0;
    document.body.classList.toggle('overlay-open', any);
  }

  function showOverlayProgress(overlayId, barId, textId, steps, doneText) {
    const overlay = document.getElementById(overlayId);
    const bar = document.getElementById(barId);
    const text = document.getElementById(textId);
    overlay.classList.add('show');
    overlay.setAttribute('aria-hidden', 'false');
    syncOverlayBody();
    bar.style.width = '0%';
    let i = 0;
    const timer = setInterval(() => {
      if (i >= steps.length) {
        clearInterval(timer);
        if (doneText) text.textContent = doneText;
        return;
      }
      bar.style.width = steps[i][0] + '%';
      text.textContent = steps[i][1];
      i++;
    }, 850);
    return { overlay, timer };
  }

  function hideOverlay(overlayId) {
    const overlay = document.getElementById(overlayId);
    overlay.classList.remove('show');
    overlay.setAttribute('aria-hidden', 'true');
    syncOverlayBody();
  }

  function runBootAnimation() {
    // Show boot animation while services "start" (or if UI started before services)
    showOverlayProgress('bootScreen', 'bootBar', 'bootText', [
      [12, 'Запуск интерфейса...'],
      [30, 'Проверка сети...'],
      [52, 'Запуск сервисов плеера...'],
      [76, 'Загрузка конфигурации...'],
      [100, 'Готово']
    ], 'Готово');
    setTimeout(() => hideOverlay('bootScreen'), 4300);
  }

  function doReboot() {
    openConfirm({
      title: 'Перезагрузить приставку?',
      text: 'Воспроизведение и сетевые соединения будут прерваны.',
      okText: 'Перезагрузить',
      onOk: () => {
        appendLog('warn', 'system: перезагрузка по запросу пользователя (webui)');
        showToast('Перезагрузка...', 'warn');
        fetch('/api/reboot', {method:'POST'}).catch(() => fetch('/cgi-bin/reboot', {method:'POST'}).catch(() => {}));
        showOverlayProgress('rebootScreen', 'rebootBar', 'rebootText', [
          [10, 'Остановка сервисов...'],
          [32, 'Сохранение настроек...'],
          [56, 'Перезапуск системы...'],
          [80, 'Запуск сервисов...'],
          [100, 'Почти готово...']
        ], 'Система перезапускается.');
      }
    });
  }

  function doRebootBootloader() {
    openConfirm({
      title: 'Перезагрузить в загрузчик?',
      text: 'Приставка перезагрузится в режим загрузчика. Воспроизведение будет остановлено.',
      okText: 'Перезагрузить в загрузчик',
      onOk: () => {
        appendLog('warn', 'system: запрос перезагрузки в загрузчик (bootloader)');
        showToast('Перезагрузка в загрузчик...', 'warn');
        showOverlayProgress('rebootScreen', 'rebootBar', 'rebootText', [
          [15, 'Остановка сервисов...'],
          [40, 'Подготовка загрузчика...'],
          [70, 'Перезапуск в bootloader...'],
          [100, 'Ожидание загрузчика...']
        ], 'Переход в режим загрузчика.');
      }
    });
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
    host: 'tdg-ottbox'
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

    renderScreenState();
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
    setStatus(playerStatus, 'Поток запущен.', 'success');
    saveConfig();
    renderScreenState();
  }

  function stopStream() {
    setPlaying(false, state.currentUrl);
    appendLog('info', 'player: воспроизведение остановлено');
    setStatus(playerStatus, 'Поток остановлен.');
    saveConfig();
    renderScreenState();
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

  // ─── Modes (TV / Player / Kiosk) ───
  function modeLabel(mode) {
    return mode === 'tv' ? 'ТВ' : mode === 'kiosk' ? 'Киоск' : 'Плеер';
  }

  function setMode(mode, opts) {
    const options = opts || {};
    if (!['tv','player','kiosk'].includes(mode)) return;
    state.mode = mode;
    $$('.mode-btn[data-mode]').forEach(btn => btn.classList.toggle('active', btn.dataset.mode === mode));
    $$('.mode-panel').forEach(panel => panel.classList.toggle('active', panel.id === 'modePanel-' + mode));
    const badge = $('#modeBadgeText');
    if (badge) badge.textContent = modeLabel(mode);
    const hint = $('#modeHint');
    if (hint) {
      hint.textContent = mode === 'tv'
        ? 'ТВ: плейлист M3U на экране приставки, переключение каналов с пульта или из веб-панели.'
        : mode === 'kiosk'
        ? 'Киоск: контент воспроизводится циклично, на экране показываются виджеты.'
        : 'Плеер: поток по ссылке, управление из веб-панели.';
    }
    // dashboard "Сейчас" badge label hint
    const playerKicker = $('#page-dashboard .panel .kicker');
    // update dashboard note
    const dashMode = $('#dashModeValue');
    if (dashMode) dashMode.textContent = modeLabel(mode);

    if (!options.silent) {
      appendLog('info', `mode: выбран режим ${modeLabel(mode)}`);
      showToast('Режим: ' + modeLabel(mode));
      fetch('/api/mode', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({mode})}).catch(()=>{});
    }
    saveConfig();
    renderScreenState();
  }

  function renderScreenState() {
    // Persist a small state object the on-screen UI can read (same origin).
    try {
      localStorage.setItem('tdg.ottbox.screen', JSON.stringify({
        mode: state.mode,
        playing: state.playing,
        url: state.currentUrl,
        channel: state.channels[state.currentChannel] || null,
        channelsCount: state.channels.length,
        kiosk: state.kiosk
      }));
    } catch (_) { /* ignore */ }
  }

  $$('.mode-btn[data-mode]').forEach(btn => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
  });

  // TV / M3U
  function parseM3U(text) {
    const lines = String(text || '').replace(/\r/g, '').split('\n');
    const out = [];
    let name = '';
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      if (line.startsWith('#EXTINF')) {
        const m = line.match(/,(.*)$/);
        name = (m ? m[1] : '').trim() || ('Канал ' + (out.length + 1));
      } else if (line.startsWith('#')) {
        continue;
      } else {
        out.push({ name: name || ('Канал ' + (out.length + 1)), url: line });
        name = '';
      }
    }
    return out;
  }

  function renderChannels() {
    const list = $('#channelList');
    if (!list) return;
    list.innerHTML = '';
    if (!state.channels.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-note';
      empty.id = 'channelEmpty';
      empty.textContent = 'Плейлист не загружен.';
      list.appendChild(empty);
      return;
    }
    state.channels.forEach((ch, i) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'channel-item' + (i === state.currentChannel ? ' active' : '');
      item.innerHTML = '<span class="channel-num">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<span class="channel-name"></span>';
      item.querySelector('.channel-name').textContent = ch.name || ch.url;
      item.title = ch.url;
      item.addEventListener('click', () => selectChannel(i, true));
      list.appendChild(item);
    });
  }

  function selectChannel(index, autoplay) {
    if (!state.channels.length) return;
    const max = state.channels.length - 1;
    const i = Math.max(0, Math.min(max, index));
    state.currentChannel = i;
    const ch = state.channels[i];
    renderChannels();
    if (autoplay && ch && ch.url) {
      startStream(ch.url);
      appendLog('info', `tv: канал ${i + 1}/${state.channels.length} — ${ch.name}`);
    }
    saveConfig();
    renderScreenState();
  }

  const m3uFile = $('#m3uFile');
  if (m3uFile) {
    m3uFile.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const channels = parseM3U(text);
        if (!channels.length) { showToast('В плейлисте не найдено каналов.', 'error'); return; }
        state.channels = channels;
        state.currentChannel = 0;
        renderChannels();
        saveConfig();
        renderScreenState();
        appendLog('ok', `tv: загружен плейлист (${channels.length} каналов)`);
        showToast('Плейлист загружен: ' + channels.length + ' каналов', 'success');
        if (state.mode === 'tv') selectChannel(0, true);
      } catch (_) {
        showToast('Не удалось прочитать плейлист.', 'error');
      }
    });
  }

  const loadM3uUrl = $('#loadM3uUrl');
  if (loadM3uUrl) {
    loadM3uUrl.addEventListener('click', async () => {
      const url = ($('#m3uUrl') ? $('#m3uUrl').value : '').trim();
      if (!url) { showToast('Укажите URL плейлиста.', 'error'); return; }
      setStatus($('#playerStatus'), 'Загрузка плейлиста...');
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error('http');
        const text = await res.text();
        const channels = parseM3U(text);
        if (!channels.length) { showToast('В плейлисте не найдено каналов.', 'error'); return; }
        state.channels = channels;
        state.currentChannel = 0;
        renderChannels();
        saveConfig();
        renderScreenState();
        appendLog('ok', `tv: плейлист загружен по URL (${channels.length} каналов)`);
        showToast('Плейлист загружен: ' + channels.length + ' каналов', 'success');
      } catch (_) {
        showToast('Не удалось загрузить плейлист по URL.', 'error');
        appendLog('warn', 'tv: ошибка загрузки плейлиста по URL');
      }
    });
  }

  const prevChannel = $('#prevChannel');
  if (prevChannel) prevChannel.addEventListener('click', () => {
    if (!state.channels.length) { showToast('Сначала загрузите плейлист.', 'warn'); return; }
    const next = state.currentChannel <= 0 ? state.channels.length - 1 : state.currentChannel - 1;
    selectChannel(next, true);
  });
  const nextChannel = $('#nextChannel');
  if (nextChannel) nextChannel.addEventListener('click', () => {
    if (!state.channels.length) { showToast('Сначала загрузите плейлист.', 'warn'); return; }
    const next = (state.currentChannel + 1) % state.channels.length;
    selectChannel(next, true);
  });

  // Kiosk
  const kioskForm = $('#kioskForm');
  if (kioskForm) {
    kioskForm.addEventListener('submit', (e) => {
      e.preventDefault();
      state.kiosk.type = ($('#kioskType') ? $('#kioskType').value : 'stream');
      state.kiosk.url = ($('#kioskUrl') ? $('#kioskUrl').value : '').trim();
      state.kiosk.interval = Math.max(3, parseInt($('#kioskInterval') ? $('#kioskInterval').value : '10', 10) || 10);
      state.kiosk.widgets = !!($('#kioskWidgets') ? $('#kioskWidgets').checked : true);
      state.kiosk.running = !!state.kiosk.url;
      const label = $('#kioskWidgetsLabel');
      if (label) label.textContent = state.kiosk.widgets ? 'Показаны' : 'Скрыты';
      if (!state.kiosk.url) { setStatus($('#kioskStatus'), 'Укажите URL контента.', 'error'); return; }
      setStatus($('#kioskStatus'), 'Настройки сохранены. Киоск запущен.', 'success');
      appendLog('ok', `kiosk: запуск (${state.kiosk.type}) ${state.kiosk.url}`);
      saveConfig();
      renderScreenState();
      showToast('Киоск запущен.', 'success');
    });
  }
  const kioskStop = $('#kioskStop');
  if (kioskStop) kioskStop.addEventListener('click', () => {
    state.kiosk.running = false;
    saveConfig();
    renderScreenState();
    setStatus($('#kioskStatus'), 'Киоск остановлен.');
    appendLog('info', 'kiosk: остановлен');
    showToast('Киоск остановлен.');
  });
  const kioskWidgets = $('#kioskWidgets');
  if (kioskWidgets) kioskWidgets.addEventListener('change', () => {
    state.kiosk.widgets = kioskWidgets.checked;
    const label = $('#kioskWidgetsLabel');
    if (label) label.textContent = state.kiosk.widgets ? 'Показаны' : 'Скрыты';
    saveConfig();
    renderScreenState();
  });

  // Restore mode + kiosk fields
  function restoreModeUI() {
    if ($('#kioskType')) $('#kioskType').value = state.kiosk.type || 'stream';
    if ($('#kioskUrl')) $('#kioskUrl').value = state.kiosk.url || '';
    if ($('#kioskInterval')) $('#kioskInterval').value = String(state.kiosk.interval || 10);
    if ($('#kioskWidgets')) $('#kioskWidgets').checked = !!state.kiosk.widgets;
    const label = $('#kioskWidgetsLabel');
    if (label) label.textContent = state.kiosk.widgets ? 'Показаны' : 'Скрыты';
    renderChannels();
    setMode(state.mode, { silent: true });
    if (streamUrlInput && state.currentUrl) streamUrlInput.value = state.currentUrl;
  }
  restoreModeUI();

  // Keep screen state in sync when player state changes
  const _origSetPlaying = setPlaying;
  // (setPlaying is already defined; we hook by wrapping via save in calls below)

  // ─── System: reboot buttons ───
  const btnReboot = $('#btnReboot');
  if (btnReboot) btnReboot.addEventListener('click', doReboot);
  const btnRebootBootloader = $('#btnRebootBootloader');
  if (btnRebootBootloader) btnRebootBootloader.addEventListener('click', doRebootBootloader);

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

  // ─── Boot animation ───
  runBootAnimation();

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
