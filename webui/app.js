/**
 * VIP1003G Custom Firmware Web UI
 * Lightweight vanilla JS for navigation and mock interactions.
 * No build step, no dependencies.
 */
(() => {
  'use strict';

  // ─── Page meta ───
  const PAGE_META = {
    dashboard: { kicker: 'ПАНЕЛЬ УПРАВЛЕНИЯ', title: 'Обзор <span class="accent">устройства</span><span class="period">.</span>' },
    network:   { kicker: 'СЕТЕВЫЕ НАСТРОЙКИ', title: 'Настройки <span class="accent">сети</span><span class="period">.</span>' },
    media:     { kicker: 'IPTV / МЕДИА',       title: 'Медиа <span class="accent">плеер</span><span class="period">.</span>' },
    system:    { kicker: 'СИСТЕМА',            title: 'Системные <span class="accent">настройки</span><span class="period">.</span>' },
    about:     { kicker: 'ИНФОРМАЦИЯ',         title: 'Об <span class="accent">устройстве</span><span class="period">.</span>' }
  };

  // ─── State ───
  const state = {
    page: 'dashboard',
    playing: true,
    currentUrl: 'http://192.168.1.10:8080/stream.ts',
    uptimeSeconds: (2 * 3600) + (14 * 60) + 36,
    logs: []
  };

  // ─── Helpers ───
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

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
    const u = url.trim().toLowerCase();
    if (u.startsWith('rtsp://')) return 'RTSP';
    if (u.startsWith('udp://') || u.startsWith('rtp://')) return 'UDP';
    if (u.includes('.m3u8')) return 'HLS';
    if (u.startsWith('https://')) return 'HTTPS';
    if (u.startsWith('http://')) return 'HTTP';
    return 'STREAM';
  }

  function guessContainer(url) {
    const u = url.toLowerCase();
    if (u.includes('.m3u8')) return 'HLS (MPEG-TS)';
    if (u.startsWith('rtsp://')) return 'RTSP/RTP';
    if (u.startsWith('udp://')) return 'MPEG-TS (UDP)';
    if (u.endsWith('.ts')) return 'MPEG-TS';
    return 'Auto';
  }

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ─── Navigation ───
  const navItems = $$('.nav-item[data-page]');
  const pages = $$('.page[id^="page-"]');
  const sidebar = $('.sidebar');
  const mobileToggle = $('#mobileNavToggle');

  // Overlay for mobile nav
  const overlay = document.createElement('div');
  overlay.className = 'nav-overlay';
  document.body.appendChild(overlay);

  function openNav() {
    sidebar.classList.add('open');
    overlay.classList.add('show');
    mobileToggle.setAttribute('aria-expanded', 'true');
  }
  function closeNav() {
    sidebar.classList.remove('open');
    overlay.classList.remove('show');
    mobileToggle.setAttribute('aria-expanded', 'false');
  }

  mobileToggle.addEventListener('click', () => {
    sidebar.classList.contains('open') ? closeNav() : openNav();
  });
  overlay.addEventListener('click', closeNav);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeNav();
  });

  function goToPage(name) {
    if (!PAGE_META[name]) return;
    state.page = name;

    navItems.forEach(btn => {
      const active = btn.dataset.page === name;
      btn.classList.toggle('active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });

    pages.forEach(p => {
      p.classList.toggle('active', p.id === 'page-' + name);
    });

    const meta = PAGE_META[name];
    $('#pageKicker').textContent = meta.kicker;
    $('#pageTitle').innerHTML = meta.title;

    closeNav();
    scrollToTop();
    // Update hash (nice to have, harmless for file://)
    try { history.replaceState(null, '', '#' + name); } catch (_) { /* ignore */ }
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
  if (initial && PAGE_META[initial]) goToPage(initial);
  else goToPage('dashboard');

  // ─── Uptime ───
  function tickUptime() {
    state.uptimeSeconds += 1;
    const t = formatUptime(state.uptimeSeconds);
    $('#topUptime').textContent = t;
    $('#statUptime').textContent = t;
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
      // keep reasonable size
      while (box.children.length > 200) box.removeChild(box.firstChild);
      box.scrollTop = box.scrollHeight;
    });
  }

  // ─── Quick actions (dashboard) ───
  function doReboot() {
    showToast('Перезагрузка запланирована… (прототип)', 'warn');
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
          appendLog('info', 'gpio: LED идентификации — мигание 5 сек');
          showToast('LED на корпусе мигает… ✦');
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
      block.querySelectorAll('input').forEach(inp => {
        inp.disabled = !isStatic;
      });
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

    // Update UI
    $('#kvIp').textContent = ip;
    $('#topIp').textContent = ip;
    $('#statIp').textContent = ip;
    // Update the "режим" row (last-but-one in kv list) - simple approach: find by text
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

    // Badges
    const badgeHtmlPlaying = '<span class="dot dot-ok inline"></span>PLAYING';
    const badgeHtmlStopped = '<span class="dot dot-off inline"></span>STOPPED';
    $('#playerBadge').innerHTML = playing ? badgeHtmlPlaying : badgeHtmlStopped;
    $('#playerBadge').classList.toggle('badge-live', playing);
    $('#mediaBadge').innerHTML = playing ? badgeHtmlPlaying : badgeHtmlStopped;
    $('#mediaBadge').classList.toggle('badge-live', playing);

    // Dashboard
    $('#npUrl').textContent = urlText;
    $('#dashTogglePlay').textContent = playing ? 'Пауза' : 'Запустить';
    $('#npBitrate').textContent = playing ? '4.2 Мбит/с' : '—';

    // Media page
    $('#pvState').textContent = playing ? 'ВОСПРОИЗВЕДЕНИЕ' : 'ОСТАНОВЛЕНО';
    $('#pvUrl').textContent = urlText;
    $('#pState').textContent = playing ? 'Playing' : 'Stopped';
    $('#pContainer').textContent = container;
    $('#pBitrate').textContent = playing ? '4.2 Мбит/с' : '0 Мбит/с';
    $('#pBuffer').textContent = playing ? '72%' : '0%';
    $('#bufBar').style.width = playing ? '72%' : '0%';

    // Player visual icon
    const pvIcon = $('#pvIcon');
    if (playing) {
      pvIcon.classList.remove('stopped');
      pvIcon.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 6.5v11l9-5.5z"/></svg>';
    } else {
      pvIcon.classList.add('stopped');
      pvIcon.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.5"/></svg>';
    }

    // Playlist active state
    $$('.playlist-item').forEach(item => {
      item.classList.toggle('active', item.dataset.url === urlText);
    });

    // Meta in dashboard
    const metaProto = $('#page-dashboard .np-meta .meta-value');
    // Update protocol label (first meta-value in np-meta)
    const metaVals = $$('#page-dashboard .np-meta .meta-value');
    if (metaVals[0]) metaVals[0].textContent = proto + (container.includes('MPEG-TS') && proto === 'HTTP' ? '/TS' : '');
  }

  function startStream(url) {
    const u = (url || streamUrlInput.value).trim();
    if (!u) {
      setStatus(playerStatus, 'Укажите URL потока.', 'error');
      streamUrlInput.focus();
      return;
    }
    streamUrlInput.value = u;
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

  $('#playerForm').addEventListener('submit', (e) => {
    e.preventDefault();
    startStream();
  });

  $('#stopBtn').addEventListener('click', () => {
    stopStream();
    showToast('Поток остановлен.');
  });

  // Playlist clicks
  $$('.playlist-item').forEach(item => {
    item.addEventListener('click', () => {
      const url = item.dataset.url || '';
      streamUrlInput.value = url;
      startStream(url);
      showToast('Запуск потока: ' + (item.querySelector('.playlist-name')?.textContent || 'поток'));
    });
  });

  // Dashboard toggle
  $('#dashTogglePlay').addEventListener('click', () => {
    if (state.playing) {
      stopStream();
      showToast('Пауза / остановка.');
    } else {
      startStream(state.currentUrl);
      showToast('Воспроизведение запущено.', 'success');
    }
  });

  // Initialize player state
  setPlaying(true, state.currentUrl);

  // ─── System: update ───
  $('#updateForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const fileInput = $('#fwFile');
    const file = fileInput.files && fileInput.files[0];
    if (!file) {
      setStatus($('#updateStatus'), 'Выберите файл прошивки.', 'error');
      return;
    }
    const name = file.name;
    appendLog('warn', `update: загружен файл ${name} (${Math.round(file.size / 1024)} КБ) — проверка (прототип)`);
    setStatus($('#updateStatus'), `Файл "${name}" принят. Установка в прототипе не выполняется.`, 'success');
    showToast('Обновление: файл принят (прототип).', 'warn');
  });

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
  $('#btnReboot').addEventListener('click', doReboot);
  $('#btnRebootBootloader').addEventListener('click', () => {
    appendLog('warn', 'system: запрос перезагрузки в загрузчик (bootloader)');
    showToast('Перезагрузка в загрузчик… (прототип)', 'warn');
  });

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
  }

  logFilter.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip[data-filter]');
    if (!chip) return;
    activeFilter = chip.dataset.filter;
    $$('.chip', logFilter).forEach(c => c.classList.toggle('active', c === chip));
    applyLogFilter();
  });

  $('#btnClearLog').addEventListener('click', () => {
    $('#sysLog').innerHTML = '';
    showToast('Журнал очищен.');
  });

  $('#btnRefreshLog').addEventListener('click', () => {
    appendLog('info', 'webui: журнал обновлён');
    applyLogFilter();
    showToast('Журнал обновлён.');
  });

})();
