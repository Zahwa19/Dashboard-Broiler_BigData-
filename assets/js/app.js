/**
 * PT. MAYSURA BERKAH SEJAHTERA - MAIN APPLICATION CONTROLLER
 * assets/js/app.js
 *
 * Sistem Manajemen Analisis Broiler:
 * 1. Autentikasi Portal Login Minimalis
 * 2. Navigasi Sidebar 2 Menu Utama (Dashboard Utama & Pencatatan Harian)
 * 3. Header Atas Ringkas & 5 Kartu KPI Strategis
 * 4. Navigasi Pill Tabs 25 Grafik Analisis
 * 5. Logbook Pencatatan 42 Hari dengan Tab Minggu 1-6 & Auto-Save LocalStorage
 */

(function (window) {
  'use strict';

  const appState = {
    isLoggedIn: false,
    userRole: 'Peternak Mitra (Armi A.)',
    activePeriodId: 'p4',
    activeWeek: 0,
    logbookWeek: 4,
    standarPhase: 'all',
    ovkFilter: 'all',
    periods: (window.MBS_DATA && typeof window.MBS_DATA.loadPeriodsData === 'function') ? window.MBS_DATA.loadPeriodsData() : null,
    settings: (window.MBS_DATA && typeof window.MBS_DATA.loadSettings === 'function') ? window.MBS_DATA.loadSettings() : null,
    activeView: 'dashboard',
    activeChartTab: 'bobot',
    darkMode: false
  };

  const VIEW_META = {
    dashboard: { title: 'Dashboard Utama', viewId: 'view-dashboard', btnId: 'nav-btn-dashboard' },
    input: { title: 'Pencatatan Harian', viewId: 'view-input', btnId: 'nav-btn-input' },
    standar: { title: 'Standar Acuan', viewId: 'view-standar', btnId: 'nav-btn-standar' },
    ovk: { title: 'Jadwal OVK & Vaksin', viewId: 'view-ovk', btnId: 'nav-btn-ovk' },
    rhpp: { title: 'Laporan Panen (RHPP)', viewId: 'view-rhpp', btnId: 'nav-btn-rhpp' }
  };

  // =========================================================================
  // 1. AUTENTIKASI PORTAL LOGIN
  // =========================================================================
  /**
   * Memproses login pengguna dan menampilkan layout dashboard utama.
   * @param {Event} [e] - Event submit form login.
   */
  function handleLogin(e) {
    if (e) e.preventDefault();
    const roleName = 'Peternak Mitra (Armi A.)';
    appState.isLoggedIn = true;
    appState.userRole = roleName;
    sessionStorage.setItem('broiler_logged_in', 'true');
    sessionStorage.setItem('broiler_user_role', roleName);
    showMainApp();
  }

  /**
   * Masuk langsung ke dashboard menggunakan sesi default.
   */
  function bypassLogin() {
    handleLogin();
  }

  /**
   * Menghapus sesi login dan mengembalikan tampilan ke portal login.
   */
  function handleLogout() {
    sessionStorage.removeItem('broiler_logged_in');
    sessionStorage.removeItem('broiler_user_role');
    appState.isLoggedIn = false;
    const portal = document.getElementById('portalLoginView');
    const main = document.getElementById('mainAppLayout');
    if (portal) {
      portal.classList.remove('hidden');
      if (portal.style) portal.style.display = 'flex';
    }
    if (main) {
      main.classList.add('hidden');
      if (main.style) main.style.display = 'none';
    }
  }

  /**
   * Menampilkan kontainer aplikasi utama dan menginisialisasi seluruh grafik Chart.js.
   */
  function showMainApp() {
    const portal = document.getElementById('portalLoginView');
    const main = document.getElementById('mainAppLayout');
    if (portal) {
      portal.classList.add('hidden');
      if (portal.style) portal.style.display = 'none';
    }
    if (main) {
      main.classList.remove('hidden');
      if (main.style) main.style.display = 'flex';
    }

    refreshAll();
    const initAction = () => {
      const multiStats = window.MBS_ANALYTICS.getMultiPeriodStats(appState.periods, appState.settings);
      window.MBS_CHARTS.initAllCharts(appState.darkMode, multiStats);
      refreshAll();
      if (typeof window.switchChartTab === 'function') {
        setTimeout(() => {
          window.switchChartTab(appState.activeChartTab);
        }, 50);
      }
    };

    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(initAction);
    } else {
      setTimeout(initAction, 50);
    }
  }

  // =========================================================================
  // 2. INISIALISASI
  // =========================================================================
  /**
   * Menginisialisasi data aplikasi, listener form login, dan status sesi saat DOM siap.
   */
  function initApp() {
    appState.periods = window.MBS_DATA.loadPeriodsData();
    appState.settings = window.MBS_DATA.loadSettings();

    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', handleLogin);
    }

    if (sessionStorage.getItem('broiler_logged_in') === 'true') {
      appState.isLoggedIn = true;
      appState.userRole = sessionStorage.getItem('broiler_user_role') || 'Peternak Mitra (Armi A.)';
      showMainApp();
    } else {
      const portal = document.getElementById('portalLoginView');
      const main = document.getElementById('mainAppLayout');
      if (portal) {
        portal.classList.remove('hidden');
        if (portal.style) portal.style.display = 'flex';
      }
      if (main) {
        main.classList.add('hidden');
        if (main.style) main.style.display = 'none';
      }
    }
  }

  // =========================================================================
  // 3. SINKRONISASI DATA -> ANALYTICS -> KPI, GRAFIK, & LOGBOOK
  // =========================================================================
  function refreshAll() {
    if (!appState.periods) appState.periods = window.MBS_DATA.loadPeriodsData();
    if (!appState.settings) appState.settings = window.MBS_DATA.loadSettings();

    const effectivePeriodId = (appState.activePeriodId === 'all') ? 'p4' : appState.activePeriodId;
    const activeP = appState.periods[effectivePeriodId] || appState.periods.p4;
    const metrics = window.MBS_ANALYTICS.calculateDailyMetrics(activeP.days, appState.settings);
    const summary = window.MBS_ANALYTICS.calculateSummary(metrics, appState.settings, effectivePeriodId, appState.periods);
    const multiStats = window.MBS_ANALYTICS.getMultiPeriodStats(appState.periods, appState.settings);

    const sliderEl = document.getElementById('panenAgeSlider');
    const sliderTxt = document.getElementById('sliderAgeText');
    if (sliderEl) sliderEl.value = appState.settings.targetUmurPanen || 42;
    if (sliderTxt) sliderTxt.textContent = appState.settings.targetUmurPanen || 42;

    updateHeaderCycleBadge();
    updateKpiCards(summary, multiStats);
    renderRecordingSheet(metrics);
    calculateQuickSim();
    renderStandarTable();
    renderOvkSchedule(activeP, metrics);
    renderRhppReport(activeP, metrics, summary);
    window.MBS_CHARTS.updateAllChartsData(metrics, summary, multiStats, effectivePeriodId, appState.periods, appState.activeWeek, appState.settings);
  }

  function updateHeaderCycleBadge() {
    const el = document.getElementById('headerCycleStatusBadge');
    if (!el) return;
    if (appState.activePeriodId === 'p4') {
      el.className = 'cycle-status-pill cycle-status-active';
      el.innerHTML = '<span class="pulse-dot"></span><span>Siklus Aktif · Marawola</span>';
    } else if (appState.activePeriodId === 'all') {
      el.className = 'cycle-status-pill cycle-status-archive';
      el.innerHTML = '<span>Komparasi 4 Siklus</span>';
    } else {
      el.className = 'cycle-status-pill cycle-status-archive';
      el.innerHTML = '<span>Arsip Selesai</span>';
    }
  }

  /**
   * Mengatur kelas tone warna dan teks pada elemen pill badge KPI.
   * @param {HTMLElement|null} el - Elemen badge target.
   * @param {'emerald'|'amber'|'rose'|'neutral'} tone - Kategori warna badge.
   * @param {string} text - Teks status yang ditampilkan.
   */
  function setKpiBadge(el, tone, text) {
    if (!el) return;
    const map = {
      emerald: 'kpi-badge kpi-badge-emerald',
      amber: 'kpi-badge kpi-badge-amber',
      rose: 'kpi-badge kpi-badge-rose',
      neutral: 'kpi-badge kpi-badge-neutral'
    };
    el.className = map[tone] || map.neutral;
    el.textContent = text;
  }

  /**
   * Memperbarui seluruh 5 kartu KPI ketika mode tampilan rata-rata 4 siklus aktif.
   * @param {Object} summary - Ringkasan periode aktif.
   * @param {Object} multiStats - Statistik gabungan periode 1-4.
   * @param {Object} els - Referensi elemen nilai dan badge KPI.
   * @param {Function} fn - Fungsi pemformat angka.
   */
  function updateAllPeriodsKpi(summary, multiStats, els, fn) {
    const list = ['p1', 'p2', 'p3', 'p4'].map(k => multiStats[k]).filter(Boolean);
    const avgLive = Math.round(list.reduce((a, s) => a + s.live, 0) / list.length);
    const avgDep = list.reduce((a, s) => a + s.depPct, 0) / list.length;
    const avgBw = Math.round(list.reduce((a, s) => a + s.bw, 0) / list.length);
    const avgFcr = list.reduce((a, s) => a + s.fcr, 0) / list.length;
    const avgIp = Math.round(list.reduce((a, s) => a + s.ip, 0) / list.length);
    const avgSuhu = list.reduce((a, s) => a + s.avgSuhu, 0) / list.length;
    const avgRh = list.reduce((a, s) => a + s.avgRh, 0) / list.length;
    const avgThi = list.reduce((a, s) => a + s.thi, 0) / list.length;
    const sisaSak = summary.activeMetric.sisa !== null ? summary.activeMetric.sisa : 0;

    if (els.valAyam) els.valAyam.innerHTML = fn(avgLive) + ' <span class="kpi-value-unit">ekor</span>';
    setKpiBadge(els.badgeAyam, 'neutral', 'Rata-rata 4 siklus · ' + (100 - avgDep).toFixed(1).replace('.', ',') + '% hidup');

    if (els.valBerat) els.valBerat.innerHTML = fn(avgBw) + ' <span class="kpi-value-unit">gram</span>';
    setKpiBadge(els.badgeBerat, 'neutral', 'Rata-rata bobot akhir');

    if (els.valFcr) els.valFcr.innerHTML = fn(avgFcr, 2) + ' <span class="kpi-value-unit">FCR</span>';
    setKpiBadge(els.badgeFcr, avgFcr <= 1.79 ? 'emerald' : 'amber', 'Rata-rata IP ' + avgIp);

    if (els.valStok) els.valStok.innerHTML = fn(sisaSak, 1) + ' <span class="kpi-value-unit">sak</span>';
    setKpiBadge(els.badgeStok, sisaSak >= 3 ? 'emerald' : 'rose', 'Stok aktif Periode 4');

    if (els.valCuaca) els.valCuaca.innerHTML = avgSuhu.toFixed(1).replace('.', ',') + '°C <span class="kpi-value-unit">' + Math.round(avgRh) + '% RH</span>';
    setKpiBadge(els.badgeCuaca, avgThi < 80 ? 'emerald' : (avgThi < 84 ? 'amber' : 'rose'), 'THI ' + avgThi.toFixed(1).replace('.', ','));
  }

  /**
   * Memperbarui kartu KPI bobot sampling dan rasio FCR untuk periode tunggal.
   * @param {Object} summary - Ringkasan performa periode aktif.
   * @param {Object} els - Referensi elemen nilai dan badge KPI.
   * @param {Function} fn - Fungsi pemformat angka.
   */
  function updateKpiWeightAndFcr(summary, els, fn) {
    if (summary.latestSample && els.valBerat) {
      els.valBerat.innerHTML = fn(summary.latestSample.bwAct) + ' <span class="kpi-value-unit">gram</span>';
      const pctNum = (summary.latestSample.bwAct / summary.latestSample.stdBw) * 100;
      const pctStr = pctNum.toFixed(1).replace('.', ',');
      setKpiBadge(els.badgeBerat, pctNum >= 97 ? 'emerald' : (pctNum >= 93 ? 'amber' : 'rose'),
        (pctNum >= 97 ? 'Target' : (pctNum >= 93 ? 'Mendekati' : 'Di Bawah')) + ' · ' + pctStr + '%');
    }

    if (summary.latestSample && summary.latestSample.fcrCalc !== null && els.valFcr) {
      els.valFcr.innerHTML = fn(summary.latestSample.fcrCalc, 2) + ' <span class="kpi-value-unit">FCR</span>';
      const diff = summary.latestSample.diffFcr;
      setKpiBadge(els.badgeFcr, diff <= 0 ? 'emerald' : (diff <= 0.06 ? 'amber' : 'rose'),
        diff <= 0 ? ('Hemat ' + fn(Math.abs(diff), 2) + ' poin') : ('Lebih ' + fn(diff, 2) + ' poin'));
    }
  }

  /**
   * Memperbarui nilai dan status indikator pada kelima kartu KPI utama.
   * @param {Object} summary - Ringkasan performa periode aktif.
   * @param {Object} multiStats - Statistik komparasi lintas periode.
   */
  function updateKpiCards(summary, multiStats) {
    const fn = window.MBS_ANALYTICS.formatNumber;
    const valAyam = document.getElementById('cardVal-ayam');
    const badgeAyam = document.getElementById('cardBadge-ayam');
    const valBerat = document.getElementById('cardVal-berat');
    const badgeBerat = document.getElementById('cardBadge-berat');
    const valFcr = document.getElementById('cardVal-fcr');
    const badgeFcr = document.getElementById('cardBadge-fcr');
    const valStok = document.getElementById('cardVal-stok');
    const badgeStok = document.getElementById('cardBadge-stok');
    const valCuaca = document.getElementById('cardVal-cuaca');
    const badgeCuaca = document.getElementById('cardBadge-cuaca');
    const els = { valAyam, badgeAyam, valBerat, badgeBerat, valFcr, badgeFcr, valStok, badgeStok, valCuaca, badgeCuaca };

    if (appState.activePeriodId === 'all' && multiStats) {
      updateAllPeriodsKpi(summary, multiStats, els, fn);
      return;
    }

    const dep = summary.activeMetric.deplesiPct;
    const livability = (100 - dep).toFixed(1).replace('.', ',');
    if (valAyam) valAyam.innerHTML = fn(summary.activeMetric.liveBirds) + ' <span class="kpi-value-unit">ekor</span>';
    setKpiBadge(badgeAyam, dep <= 3.0 ? 'emerald' : (dep <= 4.5 ? 'amber' : 'rose'),
      (dep <= 3.0 ? 'Baik' : (dep <= 4.5 ? 'Pantau' : 'Tinggi')) + ' · ' + livability + '% hidup');

    updateKpiWeightAndFcr(summary, els, fn);

    // 4. Stok Pakan Sisa
    const sisaSak = summary.activeMetric.sisa !== null ? summary.activeMetric.sisa : 0;
    if (valStok) valStok.innerHTML = fn(sisaSak, 1) + ' <span class="kpi-value-unit">sak</span>';
    setKpiBadge(badgeStok, sisaSak >= 5 ? 'emerald' : (sisaSak >= 3 ? 'amber' : 'rose'),
      (sisaSak >= 5 ? 'Aman' : (sisaSak >= 3 ? 'Menipis' : 'Kritis')) + ' · ~' + fn(summary.remainingStockDays, 1) + ' hari');

    // 5. Cuaca & Heat Stress
    const thi = summary.thi;
    if (valCuaca) valCuaca.innerHTML = summary.avgSuhu.toFixed(1).replace('.', ',') + '°C <span class="kpi-value-unit">' + Math.round(summary.avgRh) + '% RH</span>';
    const thiStatus = thi < 80 ? 'Normal' : (thi < 84 ? 'Waspada' : 'Siaga Panas');
    setKpiBadge(badgeCuaca, thi < 80 ? 'emerald' : (thi < 84 ? 'amber' : 'rose'),
      'THI ' + thi.toFixed(1).replace('.', ',') + ' · ' + thiStatus);
  }

  // =========================================================================
  // 4. LOGBOOK PENCATATAN HARIAN (MINGGU 1-6 PILL TABS & TABEL CLEAN)
  // =========================================================================
  window.switchLogbookWeek = function (weekNum) {
    appState.logbookWeek = Math.min(6, Math.max(1, Number(weekNum) || 1));
    for (let w = 1; w <= 6; w++) {
      const btn = document.getElementById('week-tab-' + w);
      if (btn) {
        if (w === appState.logbookWeek) btn.classList.add('active-tab');
        else btn.classList.remove('active-tab');
      }
    }
    refreshAll();
  };

  function renderRecordingSheet(metrics) {
    const container = document.getElementById('recordingSheetContainer');
    if (!container) return;

    const weekNum = appState.logbookWeek || 1;
    const startIdx = (weekNum - 1) * 7;
    const endIdx = startIdx + 7;
    const blockDays = metrics.slice(startIdx, endIdx);

    const blockTotalAct = blockDays.reduce((a, m) => a + (m.act || 0), 0);
    const blockTotalMati = blockDays.reduce((a, m) => a + (m.mati || 0), 0);
    const fn = window.MBS_ANALYTICS.formatNumber;

    let html = '';
    html += '<div class="table-shell">';
    html += '<div class="px-5 py-3.5 border-b border-[#E2E8F0] flex flex-wrap justify-between items-center gap-2 bg-white">';
    html += '<span class="text-sm font-semibold text-[#0F172A]">Minggu ' + weekNum + ' (Hari ' + (startIdx + 1) + ' - ' + endIdx + ')</span>';
    html += '<span class="text-xs font-medium text-[#64748B]">Akumulasi Pakan: ' + fn(blockTotalAct, 1) + ' sak · Total Kematian: ' + blockTotalMati + ' ekor</span>';
    html += '</div>';

    html += '<div class="overflow-x-auto">';
    html += '<table class="w-full text-left border-collapse logbook-table">';
    html += '<thead><tr>';
    html += '<th class="text-center w-14">Hari</th>';
    html += '<th class="w-20">TRM (Sak)</th>';
    html += '<th class="w-20">ACT (Sak)</th>';
    html += '<th class="w-24">Sisa Stok</th>';
    html += '<th class="w-20">Mati</th>';
    html += '<th class="w-20">Culling</th>';
    html += '<th class="w-24">Ayam Hidup</th>';
    html += '<th class="w-24">Deplesi %</th>';
    html += '<th class="w-24">BW (g)</th>';
    html += '<th class="w-20">Suhu (°C)</th>';
    html += '<th class="w-20">RH (%)</th>';
    html += '<th class="min-w-[130px]">Program OVK</th>';
    html += '<th class="min-w-[140px]">Catatan</th>';
    html += '</tr></thead>';
    html += '<tbody>';

    blockDays.forEach((m, idx) => {
      html += buildLogbookRowHtml(m, startIdx + idx, fn);
    });

    html += '</tbody></table></div></div>';
    container.innerHTML = html;
  }

  /**
   * Membangun markup HTML untuk satu baris input pada tabel Logbook 42 Hari.
   * @param {Object} m - Objek metrik harian hasil kalkulasi.
   * @param {number} globalDayIdx - Indeks hari ke-0 s/d ke-41.
   * @param {Function} fn - Fungsi pemformat angka.
   * @returns {string} String HTML elemen baris tabel.
   */
  function buildLogbookRowHtml(m, globalDayIdx, fn) {
    const escAttr = (v) => String(v || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;');
    let row = '<tr class="hover:bg-[#F8FAFC]/60">';
    row += '<td class="text-center font-semibold text-[#0F172A]">H-' + m.day + '</td>';
    row += '<td><input type="number" step="0.5" min="0" class="recording-cell-input font-mono" value="' + (m.trm || '') + '" placeholder="-" onchange="handleCellChange(' + globalDayIdx + ', &quot;trm&quot;, this.value)"></td>';
    row += '<td><input type="number" step="0.5" min="0" class="recording-cell-input font-mono font-semibold" value="' + (m.act !== null ? m.act : '') + '" placeholder="-" onchange="handleCellChange(' + globalDayIdx + ', &quot;act&quot;, this.value)"></td>';
    row += '<td class="logbook-cell-auto font-mono text-center">' + (m.sisa !== null ? fn(m.sisa, 1) + ' sak' : '-') + '</td>';
    row += '<td><input type="number" min="0" class="recording-cell-input font-mono" value="' + (m.mati !== null ? m.mati : '') + '" placeholder="-" onchange="handleCellChange(' + globalDayIdx + ', &quot;mati&quot;, this.value)"></td>';
    row += '<td><input type="number" min="0" class="recording-cell-input font-mono" value="' + (m.cl !== null ? m.cl : '') + '" placeholder="-" onchange="handleCellChange(' + globalDayIdx + ', &quot;cl&quot;, this.value)"></td>';
    row += '<td class="logbook-cell-auto font-mono text-center">' + (m.isRecorded ? fn(m.liveBirds) : '-') + '</td>';
    row += '<td class="logbook-cell-auto font-mono text-center">' + (m.isRecorded ? fn(m.deplesiPct, 2) + '%' : '-') + '</td>';
    row += '<td><input type="number" min="0" class="recording-cell-input font-mono font-semibold" value="' + (m.bwAct || '') + '" placeholder="-" onchange="handleCellChange(' + globalDayIdx + ', &quot;bw&quot;, this.value)"></td>';
    row += '<td><input type="number" step="0.1" class="recording-cell-input font-mono" value="' + (m.suhu_c !== null ? m.suhu_c : '') + '" onchange="handleCellChange(' + globalDayIdx + ', &quot;suhu_c&quot;, this.value)"></td>';
    row += '<td><input type="number" step="1" class="recording-cell-input font-mono" value="' + (m.kelembapan !== null ? m.kelembapan : '') + '" onchange="handleCellChange(' + globalDayIdx + ', &quot;kelembapan&quot;, this.value)"></td>';
    row += '<td><input type="text" class="recording-cell-input" value="' + escAttr(m.ovk === '-' ? '' : m.ovk) + '" placeholder="-" onchange="handleCellChange(' + globalDayIdx + ', &quot;ovk&quot;, this.value)"></td>';
    row += '<td><input type="text" class="recording-cell-input" value="' + escAttr(m.notes) + '" placeholder="-" onchange="handleCellChange(' + globalDayIdx + ', &quot;notes&quot;, this.value)"></td>';
    row += '</tr>';
    return row;
  }

  /**
   * Menampilkan pesan status penyimpanan sementara pada header logbook.
   * @param {string} message - Pesan status yang ditampilkan.
   * @param {boolean} isError - Penanda gaya warna error.
   */
  function showSaveStatus(message, isError) {
    const el = document.getElementById('saveStatusIndicator');
    if (!el) return;
    el.textContent = message;
    el.className = isError
      ? 'text-xs font-medium text-[#BE123C] bg-[#FFF1F2] px-3 py-1.5 rounded-full'
      : 'text-xs font-medium text-[#047857] bg-[#ECFDF5] px-3 py-1.5 rounded-full';
  }

  window.handleCellChange = function (dayIdx, field, val) {
    if (!appState.periods) appState.periods = window.MBS_DATA.loadPeriodsData();
    if (!appState.settings) appState.settings = window.MBS_DATA.loadSettings();
    const effectivePeriodId = (appState.activePeriodId === 'all') ? 'p4' : appState.activePeriodId;
    const activeP = appState.periods[effectivePeriodId] || appState.periods.p4;
    if (!activeP.days || !activeP.days[dayIdx]) return;

    const cleanVal = (typeof val === 'string') ? val.trim() : val;
    if (cleanVal === '' || cleanVal === null || cleanVal === undefined) {
      activeP.days[dayIdx][field] = null;
    } else if (field === 'ovk' || field === 'notes') {
      activeP.days[dayIdx][field] = cleanVal;
    } else {
      let numVal = Number(cleanVal);
      if (isNaN(numVal)) return;
      if (['trm', 'act', 'mati', 'cl', 'bw'].includes(field) && numVal < 0) numVal = 0;
      if (field === 'bw' && numVal > 4500) numVal = 4500;
      activeP.days[dayIdx][field] = numVal;
    }

    const saved = window.MBS_DATA.savePeriodsData(appState.periods);
    showSaveStatus(saved ? 'Tersimpan otomatis' : 'Gagal menyimpan lokal', !saved);
    refreshAll();
  };

  window.saveManualData = function () {
    const savedPeriods = window.MBS_DATA.savePeriodsData(appState.periods);
    const savedSettings = window.MBS_DATA.saveSettings(appState.settings);
    if (savedPeriods && savedSettings) {
      showSaveStatus('Data berhasil disimpan', false);
      refreshAll();
    } else {
      showSaveStatus('Gagal menyimpan ke memori lokal', true);
    }
  };

  // =========================================================================
  // 5. NAVIGASI SIDEBAR & TAB PILL (5 MENU UTAMA)
  // =========================================================================
  window.switchView = function (viewName) {
    const categoryTabs = ['bobot', 'pakan', 'kesehatan', 'stok', 'panen', 'siklus'];
    if (categoryTabs.includes(viewName)) {
      appState.activeView = 'dashboard';
      toggleMainViews('dashboard');
      window.switchChartTab(viewName);
      return;
    }

    const target = VIEW_META[viewName] ? viewName : 'dashboard';
    appState.activeView = target;
    toggleMainViews(target);

    const pageTitle = document.getElementById('activePageTitle');
    if (pageTitle) {
      pageTitle.textContent = VIEW_META[target].title;
    }

    Object.keys(VIEW_META).forEach(k => {
      const btn = document.getElementById(VIEW_META[k].btnId);
      if (btn) {
        btn.className = (k === target) ? 'sidebar-nav-btn sidebar-item-active' : 'sidebar-nav-btn';
      }
    });

    window.scrollTo({ top: 0, behavior: 'instant' });
    if (target === 'dashboard' && window.MBS_CHARTS && typeof window.MBS_CHARTS.resizeAllCharts === 'function') {
      window.MBS_CHARTS.resizeAllCharts();
    }
  };

  function toggleMainViews(targetView) {
    Object.keys(VIEW_META).forEach(k => {
      const el = document.getElementById(VIEW_META[k].viewId);
      if (el) {
        if (k === targetView) el.classList.remove('hidden');
        else el.classList.add('hidden');
      }
    });
  }

  window.switchChartTab = function (tabKey) {
    appState.activeChartTab = tabKey;
    const tabs = ['bobot', 'pakan', 'kesehatan', 'stok', 'panen', 'siklus'];

    tabs.forEach(t => {
      const btn = document.getElementById('tab-btn-' + t);
      const panel = document.getElementById('tab-panel-' + t);
      if (btn) {
        if (t === tabKey) btn.classList.add('active-tab');
        else btn.classList.remove('active-tab');
      }
      if (panel) {
        if (t === tabKey) {
          panel.classList.remove('hidden');
          if (panel.style) panel.style.display = 'block';
        } else {
          panel.classList.add('hidden');
          if (panel.style) panel.style.display = 'none';
        }
      }
    });

    if (window.MBS_CHARTS && typeof window.MBS_CHARTS.resizeAllCharts === 'function') {
      window.MBS_CHARTS.resizeAllCharts();
    }
  };

  // =========================================================================
  // 6. FILTER PERIODE, SLIDER PANEN, & EKSPOR/BACKUP
  // =========================================================================
  /**
   * Menangani perubahan filter siklus periode pada dropdown header.
   */
  window.handleGlobalFilterChange = function () {
    const sel = document.getElementById('globalFilterPeriode');
    if (sel) appState.activePeriodId = sel.value;

    if (appState.activePeriodId === 'all' && appState.activeView === 'dashboard') {
      window.switchChartTab('siklus');
    }
    refreshAll();
  };

  /**
   * Memperbarui target umur panen pada slider dan menyimpannya ke pengaturan.
   * @param {number|string} val - Nilai umur panen (hari).
   */
  window.onHarvestAgeSliderChange = function (val) {
    appState.settings.targetUmurPanen = Number(val);
    if (window.MBS_DATA && typeof window.MBS_DATA.saveSettings === 'function') {
      window.MBS_DATA.saveSettings(appState.settings);
    }
    const txt = document.getElementById('sliderAgeText');
    if (txt) txt.textContent = val;
    refreshAll();
  };

  /**
   * Mengekspor data metrik harian periode aktif ke berkas CSV yang dapat diunduh.
   */
  window.exportToCSV = function () {
    const effectivePeriodId = (appState.activePeriodId === 'all') ? 'p4' : appState.activePeriodId;
    const activeP = appState.periods[effectivePeriodId] || appState.periods.p4;
    const metrics = window.MBS_ANALYTICS.calculateDailyMetrics(activeP.days, appState.settings);
    let csv = 'Hari,TRM_Sak,ACT_Sak,SISA_Sak,Mati_Ekor,Culling_Ekor,Live_Ekor,Deplesi_Pct,BW_Act_Gram,Suhu_C,Kelembapan_RH,FCR_Calc,Diff_FCR,OVK,Catatan\n';
    metrics.forEach(m => {
      csv += m.day + ',' + (m.trm || '') + ',' + (m.act !== null ? m.act : '') + ',' + (m.sisa !== null ? m.sisa : '') + ',' + (m.mati !== null ? m.mati : '') + ',' + (m.cl !== null ? m.cl : '') + ',' + (m.isRecorded ? m.liveBirds : '') + ',' + m.deplesiPct.toFixed(2) + ',' + (m.bwAct || '') + ',' + m.suhu_c + ',' + m.kelembapan + ',' + (m.fcrCalc ? m.fcrCalc.toFixed(2) : '') + ',' + (m.diffFcr ? m.diffFcr.toFixed(2) : '') + ',"' + (m.ovk || '') + '","' + (m.notes || '') + '"\n';
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const dlAnchor = document.createElement('a');
    dlAnchor.href = url;
    dlAnchor.download = `data_recording_mbs_${effectivePeriodId}.csv`;
    dlAnchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 500);
  };

  /**
   * Mengekspor seluruh cadangan periode dan pengaturan ke berkas JSON.
   */
  window.exportToJSON = function () {
    const payload = {
      exportedAt: new Date().toISOString(),
      source: 'PT. Maysura Berkah Sejahtera - Broiler Dashboard',
      settings: appState.settings,
      periods: appState.periods
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const dlAnchor = document.createElement('a');
    dlAnchor.href = url;
    dlAnchor.download = `backup_broiler_mbs_${new Date().toISOString().slice(0, 10)}.json`;
    dlAnchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 500);
    showSaveStatus('Backup JSON diunduh', false);
  };

  /**
   * Memulihkan data periode dan pengaturan dari file backup JSON unggahan pengguna.
   * @param {Event} event - Event perubahan input file.
   */
  window.importFromJSON = function (event) {
    const file = event && event.target && event.target.files ? event.target.files[0] : null;
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (ev) {
      try {
        const parsed = JSON.parse(ev.target.result);
        const importedPeriods = parsed.periods || (parsed.p4 ? parsed : null);
        if (!importedPeriods || !importedPeriods.p4 || !Array.isArray(importedPeriods.p4.days)) {
          throw new Error('Struktur JSON tidak sesuai format periode dashboard.');
        }
        appState.periods = importedPeriods;
        window.MBS_DATA.savePeriodsData(appState.periods);
        if (parsed.settings) {
          appState.settings = Object.assign({}, window.MBS_DATA.DEFAULT_SETTINGS, parsed.settings);
          window.MBS_DATA.saveSettings(appState.settings);
        }
        refreshAll();
        showSaveStatus('Backup JSON dipulihkan', false);
      } catch (err) {
        alert('Gagal membaca file backup JSON: ' + err.message);
        showSaveStatus('Gagal impor JSON', true);
      } finally {
        event.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  /**
   * Mengembalikan seluruh data logbook dan pengaturan ke data standar awal PT. MBS.
   */
  window.resetToInitialDataPrompt = function () {
    if (!confirm('Kembalikan seluruh data pencatatan ke data awal standar PT. MBS?')) {
      return;
    }
    appState.periods = window.MBS_DATA.resetPeriodsData();
    appState.settings = Object.assign({}, window.MBS_DATA.DEFAULT_SETTINGS);
    appState.activePeriodId = 'p4';
    appState.logbookWeek = 4;

    const sel = document.getElementById('globalFilterPeriode');
    if (sel) sel.value = 'p4';
    window.switchLogbookWeek(4);
    showSaveStatus('Data dikembalikan ke awal', false);
  };

  // =========================================================================
  // 7. MENU 3: STANDAR ACUAN & KALKULATOR SIMULASI FCR / IP
  // =========================================================================
  /**
   * Menghitung simulasi cepat Livability, bobot rata-rata, FCR, dan skor IP panen.
   */
  window.calculateQuickSim = function () {
    const fn = window.MBS_ANALYTICS.formatNumber;
    const popEl = document.getElementById('simPopAwal');
    const panenEl = document.getElementById('simAyamPanen');
    const bobotEl = document.getElementById('simTotalBobot');
    const pakanEl = document.getElementById('simTotalPakan');
    const umurEl = document.getElementById('simUmurPanen');
    if (!popEl || !panenEl || !bobotEl || !pakanEl || !umurEl) return;

    const popAwal = Math.max(1, Number(popEl.value) || 0);
    const ayamPanen = Math.max(0, Number(panenEl.value) || 0);
    const totalBobot = Math.max(0, Number(bobotEl.value) || 0);
    const totalPakanSak = Math.max(0, Number(pakanEl.value) || 0);
    const umurPanen = Math.max(1, Number(umurEl.value) || 1);

    const livability = (ayamPanen / popAwal) * 100;
    const avgBwKg = ayamPanen > 0 ? (totalBobot / ayamPanen) : 0;
    const totalPakanKg = totalPakanSak * 50;
    const fcr = totalBobot > 0 ? (totalPakanKg / totalBobot) : 0;
    const ip = (fcr > 0 && umurPanen > 0) ? (((livability * avgBwKg) / (fcr * umurPanen)) * 100) : 0;

    const outLiv = document.getElementById('simOutLivability');
    const outAvg = document.getElementById('simOutAvgBw');
    const outFcr = document.getElementById('simOutFcr');
    const outFcrBadge = document.getElementById('simOutFcrBadge');
    const outIp = document.getElementById('simOutIp');
    const outIpBadge = document.getElementById('simOutIpBadge');

    if (outLiv) outLiv.textContent = fn(livability, 2) + '%';
    if (outAvg) outAvg.textContent = fn(avgBwKg, 2) + ' kg';
    if (outFcr) outFcr.textContent = fn(fcr, 2);
    if (outFcrBadge) {
      if (fcr <= 1.79 && fcr > 0) {
        outFcrBadge.className = 'kpi-badge kpi-badge-emerald';
        outFcrBadge.textContent = 'Efisien (<= 1,79)';
      } else {
        outFcrBadge.className = 'kpi-badge kpi-badge-rose';
        outFcrBadge.textContent = 'Melebihi Batas (> 1,79)';
      }
    }

    if (outIp) outIp.textContent = fn(ip, 1);
    if (outIpBadge) {
      if (ip >= 350) {
        outIpBadge.className = 'kpi-badge kpi-badge-emerald';
        outIpBadge.textContent = 'Istimewa (>= 350)';
      } else if (ip >= 300) {
        outIpBadge.className = 'kpi-badge kpi-badge-amber';
        outIpBadge.textContent = 'Baik (300 - 349)';
      } else {
        outIpBadge.className = 'kpi-badge kpi-badge-rose';
        outIpBadge.textContent = 'Kurang (< 300)';
      }
    }
  };

  /**
   * Mengganti filter fase pemeliharaan pada tabel standar acuan MB 202.
   * @param {'all'|'starter'|'grower'|'finisher'} phaseKey - Kunci fase terpilih.
   */
  window.switchStandarPhase = function (phaseKey) {
    appState.standarPhase = phaseKey || 'all';
    ['all', 'starter', 'grower', 'finisher'].forEach(k => {
      const btn = document.getElementById('phase-tab-' + k);
      if (btn) {
        if (k === appState.standarPhase) btn.classList.add('active-tab');
        else btn.classList.remove('active-tab');
      }
    });
    renderStandarTable();
  };

  /**
   * Merender tabel pedoman standar harian strain MB 202 sesuai filter fase aktif.
   */
  function renderStandarTable() {
    const tbody = document.getElementById('standarTableBody');
    if (!tbody || !window.MBS_DATA) return;

    const fn = window.MBS_ANALYTICS.formatNumber;
    const stdSak = window.MBS_DATA.STD_PAKAN_SAK;
    const stdBw = window.MBS_DATA.STD_BW_G;
    const stdFcr = window.MBS_DATA.STD_FCR;

    let cumSak = 0;
    let html = '';

    for (let i = 0; i < 42; i++) {
      const day = i + 1;
      cumSak += stdSak[i];
      const phaseKey = day <= 14 ? 'starter' : (day <= 28 ? 'grower' : 'finisher');
      const phaseLabel = day <= 14 ? 'Starter (M1-M2)' : (day <= 28 ? 'Grower (M3-M4)' : 'Finisher (M5-M6)');

      if (appState.standarPhase !== 'all' && appState.standarPhase !== phaseKey) continue;

      const phaseBadgeClass = phaseKey === 'starter'
        ? 'kpi-badge kpi-badge-amber'
        : (phaseKey === 'grower' ? 'kpi-badge kpi-badge-neutral' : 'kpi-badge kpi-badge-emerald');

      html += '<tr class="hover:bg-[#F8FAFC]">';
      html += '<td class="text-center font-semibold text-[#0F172A]">H-' + day + '</td>';
      html += '<td><span class="' + phaseBadgeClass + '">' + phaseLabel + '</span></td>';
      html += '<td class="text-right font-mono">' + fn(stdSak[i], 1) + '</td>';
      html += '<td class="text-right font-mono logbook-cell-auto">' + fn(cumSak, 1) + '</td>';
      html += '<td class="text-right font-mono font-semibold text-[#0F172A]">' + fn(stdBw[i]) + '</td>';
      html += '<td class="text-right font-mono">' + fn(stdFcr[i], 2) + '</td>';
      html += '</tr>';
    }

    tbody.innerHTML = html;
  }

  // =========================================================================
  // 8. MENU 4: JADWAL OVK & VAKSIN
  // =========================================================================
  /**
   * Memformat tanggal kalender relatif terhadap tanggal chick-in dan hari pemeliharaan.
   * @param {string} chickInStr - Tanggal chick-in format YYYY-MM-DD.
   * @param {number} dayNum - Umur pemeliharaan hari ke-n.
   * @returns {string} Tanggal terformat (DD MMM YYYY).
   */
  function formatCalendarDate(chickInStr, dayNum) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const parts = (chickInStr || '2026-11-13').split('-').map(Number);
    const base = (parts.length === 3 && !parts.some(isNaN))
      ? new Date(parts[0], parts[1] - 1, parts[2] + (dayNum - 1))
      : new Date(2026, 10, 13 + (dayNum - 1));
    return String(base.getDate()).padStart(2, '0') + ' ' + months[base.getMonth()] + ' ' + base.getFullYear();
  }

  /**
   * Mengklasifikasikan jenis program OVK harian menjadi vaksin, air, vitamin, atau none.
   * @param {Object} m - Objek metrik harian.
   * @returns {'vaksin'|'air'|'vitamin'|'none'} Kategori OVK.
   */
  function classifyOvkCategory(m) {
    const text = (m.ovk || '').toLowerCase();
    if (text.includes('vaksin') || text.includes('nd-ib') || text.includes('nd ib') || text.includes('gumboro') || text.includes('caprivac') || text.includes('medivac')) {
      return 'vaksin';
    }
    if (text.includes('air putih') || (m.isRecorded && (!m.ovk || m.ovk.trim() === '-'))) {
      return 'air';
    }
    if (m.ovk && m.ovk.trim() !== '-') {
      return 'vitamin';
    }
    return 'none';
  }

  /**
   * Mengganti kategori filter pada tabel jadwal OVK & Vaksin.
   * @param {'all'|'vaksin'|'vitamin'|'air'} filterKey - Kunci filter terpilih.
   */
  window.switchOvkFilter = function (filterKey) {
    appState.ovkFilter = filterKey || 'all';
    ['all', 'vaksin', 'vitamin', 'air'].forEach(k => {
      const btn = document.getElementById('ovk-tab-' + k);
      if (btn) {
        if (k === appState.ovkFilter) btn.classList.add('active-tab');
        else btn.classList.remove('active-tab');
      }
    });
    refreshAll();
  };

  /**
   * Merender tabel rekapitulasi pelaksanaan program OVK dan vaksinasi periode aktif.
   * @param {Object} activeP - Data periode aktif.
   * @param {Array<Object>} metrics - Array metrik harian periode aktif.
   */
  function renderOvkSchedule(activeP, metrics) {
    const tbody = document.getElementById('ovkTableBody');
    const subEl = document.getElementById('ovkPeriodSubtitle');
    if (!tbody || !activeP) return;

    if (subEl) {
      subEl.textContent = 'Rekapitulasi dari ' + activeP.name + ' (Chick-in: ' + formatCalendarDate(activeP.chickInDate, 1) + ').';
    }

    let html = '';
    let count = 0;

    metrics.forEach(m => {
      const cat = classifyOvkCategory(m);
      if (cat === 'none') return;
      if (appState.ovkFilter === 'all') {
        if (!m.ovk || m.ovk.trim() === '-') return;
      } else if (cat !== appState.ovkFilter) {
        return;
      }

      count++;
      const fase = m.day <= 14 ? 'Starter' : (m.day <= 28 ? 'Grower' : 'Finisher');
      const jenisText = (m.ovk && m.ovk.trim() !== '-') ? m.ovk : 'Air Putih / Istirahat OVK';
      const statusHtml = m.isRecorded
        ? (cat === 'air'
          ? '<span class="kpi-badge kpi-badge-neutral">Istirahat OVK</span>'
          : '<span class="kpi-badge kpi-badge-emerald">Terlaksana</span>')
        : '<span class="kpi-badge kpi-badge-amber">Terjadwal</span>';
      const noteText = m.notes ? m.notes : '-';

      html += '<tr class="hover:bg-[#F8FAFC]">';
      html += '<td class="text-center font-semibold text-[#0F172A]">H-' + m.day + '</td>';
      html += '<td class="font-mono text-[#475569]">' + formatCalendarDate(activeP.chickInDate, m.day) + '</td>';
      html += '<td>' + fase + '</td>';
      html += '<td class="font-medium text-[#0F172A]">' + jenisText + '</td>';
      html += '<td>' + statusHtml + '</td>';
      html += '<td class="text-[#475569]">' + noteText + '</td>';
      html += '</tr>';
    });

    if (count === 0) {
      html = '<tr><td colspan="6" class="text-center py-6 text-[#64748B]">Tidak ada catatan OVK untuk kategori filter yang dipilih.</td></tr>';
    }

    tbody.innerHTML = html;
  }

  // =========================================================================
  // 9. MENU 5: LAPORAN PANEN (RHPP) SIAP CETAK
  // =========================================================================
  /**
   * Memperbarui metadata header pada dokumen cetak Laporan Panen (RHPP).
   * @param {Object} activeP - Data periode aktif.
   * @param {Object} summary - Ringkasan performa periode.
   * @param {number} popAwal - Populasi awal DOC (ekor).
   * @param {Function} fn - Fungsi pemformat angka.
   */
  function updateRhppHeader(activeP, summary, popAwal, fn) {
    const printDateEl = document.getElementById('rhppPrintDate');
    const docStatusEl = document.getElementById('rhppDocStatus');
    const modeBadgeEl = document.getElementById('rhppModeBadge');
    const periodeEl = document.getElementById('rhppPeriodeName');
    const popEl = document.getElementById('rhppPopAwal');

    const today = new Date();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    if (printDateEl) {
      printDateEl.textContent = String(today.getDate()).padStart(2, '0') + ' ' + months[today.getMonth()] + ' ' + today.getFullYear();
    }
    const statusLabel = summary.isCompleted
      ? 'Hasil Akhir Siklus (Hari ke-42)'
      : 'Capaian H-' + summary.activeDay + ' & Proyeksi H-42';
    if (docStatusEl) docStatusEl.textContent = statusLabel;
    if (modeBadgeEl) {
      modeBadgeEl.className = summary.isCompleted ? 'kpi-badge kpi-badge-emerald' : 'kpi-badge kpi-badge-amber';
      modeBadgeEl.textContent = statusLabel;
    }
    if (periodeEl) periodeEl.textContent = activeP.name;
    if (popEl) popEl.textContent = fn(popAwal) + ' Ekor';
  }

  /**
   * Menghitung nilai target standar dan capaian/proyeksi H-42 untuk tabel RHPP.
   * @param {Object} summary - Ringkasan performa periode.
   * @param {number} popAwal - Populasi awal DOC (ekor).
   * @param {number} kgPerSak - Berat pakan per sak (kg).
   * @returns {Object} Objek berisi metrik standar dan aktual/proyeksi.
   */
  function computeRhppMetrics(summary, popAwal, kgPerSak) {
    const p42 = (typeof summary.projectAtAge === 'function') ? summary.projectAtAge(42) : summary.pred;
    const stdTotalSak = window.MBS_DATA.STD_PAKAN_SAK.reduce((a, b) => a + b, 0);
    const stdLiveMin = Math.round(popAwal * 0.96);
    const stdBwKg = window.MBS_DATA.STD_BW_G[41] / 1000;
    return {
      stdTotalSak,
      stdTotalKg: Math.round(stdTotalSak * kgPerSak),
      stdLiveMin,
      stdBwKg,
      stdBiomassMin: stdLiveMin * stdBwKg,
      stdFcr: window.MBS_DATA.STD_FCR[41],
      p42,
      actSak: p42.predTotalPakanSak,
      actKg: Math.round(p42.predTotalPakanSak * kgPerSak),
      actLive: p42.predLive,
      actDep: p42.predDep,
      actBwKg: p42.predBw / 1000,
      actBiomass: p42.predBiomass,
      actFcr: p42.predFcr,
      actIp: p42.predIp
    };
  }

  /**
   * Membangun objek baris tabel perbandingan RHPP dengan badge status.
   * @param {string} param - Nama parameter evaluasi.
   * @param {string} std - Nilai standar acuan.
   * @param {string} act - Nilai capaian/proyeksi.
   * @param {'emerald'|'amber'|'rose'} tone - Warna badge status.
   * @param {string} badgeText - Label status evaluasi.
   * @returns {Object} Objek baris tabel RHPP.
   */
  function makeRhppRow(param, std, act, tone, badgeText) {
    return {
      param,
      std,
      act,
      statusHtml: '<span class="kpi-badge kpi-badge-' + tone + '">' + badgeText + '</span>'
    };
  }

  /**
   * Menyusun 7 baris evaluasi perbandingan kinerja siklus untuk tabel RHPP.
   * @param {Object} d - Metrik standar dan aktual hasil computeRhppMetrics.
   * @param {Function} fn - Fungsi pemformat angka.
   * @returns {Array<Object>} Daftar baris perbandingan RHPP.
   */
  function buildRhppComparisonRows(d, fn) {
    const ipPredikat = d.actIp >= 350 ? 'Istimewa' : (d.actIp >= 300 ? 'Baik' : 'Kurang');
    const ipTone = d.actIp >= 350 ? 'emerald' : (d.actIp >= 300 ? 'amber' : 'rose');
    return [
      makeRhppRow('Total Pakan Terpakai (Sak & Kg)',
        fn(d.stdTotalSak, 1) + ' sak (' + fn(d.stdTotalKg) + ' kg)',
        fn(d.actSak, 1) + ' sak (' + fn(d.actKg) + ' kg)',
        d.actSak <= d.stdTotalSak ? 'emerald' : 'amber',
        d.actSak <= d.stdTotalSak ? 'Hemat ' + fn(d.stdTotalSak - d.actSak, 1) + ' sak' : 'Lebih ' + fn(d.actSak - d.stdTotalSak, 1) + ' sak'),
      makeRhppRow('Sisa Ayam Hidup (Ekor)',
        '>= ' + fn(d.stdLiveMin) + ' ekor (96,0%)',
        fn(d.actLive) + ' ekor (' + fn(100 - d.actDep, 2) + '%)',
        d.actLive >= d.stdLiveMin ? 'emerald' : 'rose',
        d.actLive >= d.stdLiveMin ? 'Memenuhi Target' : 'Di Bawah Target'),
      makeRhppRow('Total Deplesi (%)', '< 4,00%', fn(d.actDep, 2) + '%',
        d.actDep < 4 ? 'emerald' : 'rose', d.actDep < 4 ? 'Aman (< 4%)' : 'Melebihi Batas'),
      makeRhppRow('Bobot Rata-Rata Panen (Kg/ekor)',
        fn(d.stdBwKg, 3) + ' kg (' + fn(window.MBS_DATA.STD_BW_G[41]) + ' g)',
        fn(d.actBwKg, 3) + ' kg (' + fn(d.p42.predBw) + ' g)',
        d.actBwKg >= d.stdBwKg ? 'emerald' : 'amber',
        d.actBwKg >= d.stdBwKg ? 'Di Atas Standar' : 'Mendekati Target'),
      makeRhppRow('Total Tonase Panen (Kg)',
        fn(d.stdBiomassMin, 1) + ' kg', fn(d.actBiomass, 1) + ' kg',
        d.actBiomass >= d.stdBiomassMin ? 'emerald' : 'amber',
        d.actBiomass >= d.stdBiomassMin ? 'Melampaui Kontrak' : 'Di Bawah Target'),
      makeRhppRow('Rasio Konversi Pakan (FCR)',
        fn(d.stdFcr, 2), fn(d.actFcr, 2),
        d.actFcr <= d.stdFcr ? 'emerald' : 'rose',
        d.actFcr <= d.stdFcr ? 'Efisien (<= ' + fn(d.stdFcr, 2) + ')' : 'Melebihi Batas'),
      makeRhppRow('Skor Akhir Indeks Performa (IP) & Predikat',
        '>= 350,0 (Istimewa)', fn(d.actIp, 1), ipTone, ipPredikat)
    ];
  }

  /**
   * Merender seluruh komponen dokumen Laporan Panen (RHPP) periode aktif.
   * @param {Object} activeP - Data periode aktif.
   * @param {Array<Object>} metrics - Array metrik harian.
   * @param {Object} summary - Ringkasan performa periode.
   */
  function renderRhppReport(activeP, metrics, summary) {
    const tbody = document.getElementById('rhppTableBody');
    if (!tbody || !activeP || !summary) return;

    const fn = window.MBS_ANALYTICS.formatNumber;
    const settings = appState.settings || window.MBS_DATA.DEFAULT_SETTINGS;
    const popAwal = settings.populasiAwal || 2500;
    const kgPerSak = settings.kgPerSak || 50;

    updateRhppHeader(activeP, summary, popAwal, fn);
    const data = computeRhppMetrics(summary, popAwal, kgPerSak);
    const rows = buildRhppComparisonRows(data, fn);

    tbody.innerHTML = rows.map(r => (
      '<tr class="hover:bg-[#F8FAFC]">' +
        '<td class="font-medium text-[#0F172A]">' + r.param + '</td>' +
        '<td class="text-right font-mono text-[#475569]">' + r.std + '</td>' +
        '<td class="text-right font-mono font-semibold text-[#0F172A]">' + r.act + '</td>' +
        '<td class="text-center">' + r.statusHtml + '</td>' +
      '</tr>'
    )).join('');
  }

  window.handleLogin = handleLogin;
  window.bypassLogin = bypassLogin;
  window.handleLogout = handleLogout;

  window.addEventListener('DOMContentLoaded', initApp);

})(window);
