/**
 * PT. MAYSURA BERKAH SEJAHTERA - BROILER DASHBOARD
 * assets/js/charts.js
 *
 * Modul visualisasi 25 grafik Chart.js berbasis konfigurasi tema bersama,
 * kamus instansi terpusat (chartInstances), pembaruan instan (.update('none')),
 * dan fungsi resize responsif saat perpindahan tab.
 */

(function (window) {
  'use strict';

  const chartInstances = {};

  function getThemeColors() {
    return {
      text: '#64748B',
      legendText: '#475569',
      grid: '#F1F5F9',
      brand: '#78350F',
      emerald: '#059669',
      slate: '#94A3B8',
      rose: '#EF4444',
      blue: '#3B82F6',
      amber: '#F59E0B'
    };
  }

  function makeAreaGradient(ctx, rgbTuple) {
    if (!ctx || typeof ctx.createLinearGradient !== 'function') {
      return 'rgba(' + rgbTuple + ', 0.14)';
    }
    const grad = ctx.createLinearGradient(0, 0, 0, 260);
    grad.addColorStop(0, 'rgba(' + rgbTuple + ', 0.16)');
    grad.addColorStop(1, 'rgba(' + rgbTuple + ', 0.0)');
    return grad;
  }

  function createSharedChartConfig() {
    const c = getThemeColors();
    const legendCircle = (position = 'top') => ({
      position: position,
      labels: {
        usePointStyle: true,
        pointStyle: 'circle',
        boxWidth: 7,
        boxHeight: 7,
        padding: 14,
        color: c.legendText,
        font: { size: 11, weight: '500' }
      }
    });

    const tooltipDark = {
      backgroundColor: '#0F172A',
      titleColor: '#F8FAFC',
      bodyColor: '#E2E8F0',
      cornerRadius: 10,
      padding: { top: 10, bottom: 10, left: 14, right: 14 },
      displayColors: true,
      boxPadding: 5,
      usePointStyle: true,
      titleFont: { size: 12, weight: '600' },
      bodyFont: { size: 11.5 }
    };

    const lineHoverProps = {
      pointRadius: 0,
      pointHitRadius: 12,
      pointHoverRadius: 5,
      pointHoverBorderWidth: 2,
      pointHoverBackgroundColor: '#FFFFFF'
    };

    const scaleOpt = {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: { color: c.text, font: { size: 10 }, maxRotation: 0, autoSkip: true }
      },
      y: {
        grid: { color: c.grid },
        border: { display: false },
        ticks: { color: c.text, font: { size: 10 } }
      }
    };

    const baseOpts = (extraScales, legendPos = 'top') => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: { legend: legendCircle(legendPos), tooltip: tooltipDark },
      scales: extraScales || scaleOpt
    });

    return { c, legendCircle, tooltipDark, lineHoverProps, scaleOpt, baseOpts };
  }

  function createChartIfExists(id, key, buildConfig) {
    const el = document.getElementById(id);
    if (!el) return;
    const ctx = el.getContext('2d');
    chartInstances[key] = new Chart(ctx, buildConfig(ctx));
  }

  function initWeightCharts(cfg, days42, stdBw) {
    const { c, lineHoverProps, scaleOpt, baseOpts } = cfg;
    const stdAdg = stdBw.map((bw, idx) => (idx === 0 ? bw - 40 : bw - stdBw[idx - 1]));

    createChartIfExists('c1_growth', 'c1', (ctx) => ({
      type: 'line',
      data: {
        labels: days42,
        datasets: [
          { label: 'Standar Target MBS (g)', data: stdBw.slice(), borderColor: c.slate, borderWidth: 1.8, ...lineHoverProps },
          { label: 'Aktual Timbang (g)', data: Array(42).fill(null), borderColor: c.emerald, backgroundColor: makeAreaGradient(ctx, '5, 150, 105'), fill: true, showLine: true, tension: 0.25, spanGaps: true, borderWidth: 2.5, ...lineHoverProps }
        ]
      },
      options: baseOpts()
    }));

    createChartIfExists('c2_adg', 'c2', () => ({
      data: {
        labels: days42,
        datasets: [
          { type: 'bar', label: 'ADG Aktual (g/hari)', data: Array(42).fill(null), backgroundColor: c.brand, borderRadius: 4 },
          { type: 'line', label: 'Target Standar ADG (g/hari)', data: stdAdg, borderColor: c.emerald, borderWidth: 2, tension: 0.2, ...lineHoverProps }
        ]
      },
      options: baseOpts()
    }));

    createChartIfExists('c3_pctGrowth', 'c3', () => ({
      type: 'bar',
      data: {
        labels: days42,
        datasets: [{ label: 'Selisih Terhadap Target (+/- gram)', data: Array(42).fill(null), backgroundColor: Array(42).fill(c.emerald), borderRadius: 4 }]
      },
      options: baseOpts({
        x: scaleOpt.x,
        y: { grid: { color: c.grid }, border: { display: false }, ticks: { color: c.text, font: { size: 10 }, callback: (v) => (v > 0 ? '+' : '') + v + 'g' } }
      })
    }));

    createChartIfExists('c4_weeklyBw', 'c4', (ctx) => ({
      type: 'line',
      data: {
        labels: ['H-7 (M1)', 'H-14 (M2)', 'H-21 (M3)', 'H-28 (M4)', 'H-35 (M5)', 'H-42 (M6)'],
        datasets: [
          { label: 'Bobot Aktual Fase (g)', data: Array(6).fill(null), borderColor: c.brand, backgroundColor: makeAreaGradient(ctx, '120, 53, 15'), fill: true, tension: 0.35, borderWidth: 2.5, spanGaps: true, ...lineHoverProps },
          { label: 'Bobot Target Standar (g)', data: [stdBw[6], stdBw[13], stdBw[20], stdBw[27], stdBw[34], stdBw[41]], borderColor: c.slate, borderDash: [4, 4], fill: false, tension: 0.35, borderWidth: 1.5, ...lineHoverProps }
        ]
      },
      options: baseOpts()
    }));

    createChartIfExists('c5_uniformity', 'c5', () => ({
      type: 'bar',
      data: {
        labels: ['M1 (H-7)', 'M2 (H-14)', 'M3 (H-21)', 'M4 (H-28)', 'M5 (H-35)', 'M6 (H-42)'],
        datasets: [
          { label: 'Aktual Timbang (g)', data: Array(6).fill(null), backgroundColor: c.emerald, borderRadius: 4 },
          { label: 'Standar MB-JAPFA (g)', data: [stdBw[6], stdBw[13], stdBw[20], stdBw[27], stdBw[34], stdBw[41]], backgroundColor: '#CBD5E1', borderRadius: 4 }
        ]
      },
      options: baseOpts()
    }));
  }

  function initFeedCharts(cfg, days42, stdSak, stdFcr) {
    const { c, legendCircle, tooltipDark, lineHoverProps, baseOpts } = cfg;

    createChartIfExists('c6_dailyFeed', 'c6', (ctx) => ({
      type: 'line',
      data: {
        labels: days42,
        datasets: [
          { label: 'Target Standar (Sak)', data: stdSak.slice(), borderColor: c.slate, borderWidth: 1.5, borderDash: [4, 4], ...lineHoverProps },
          { label: 'Pakan Aktual Terpakai (Sak)', data: Array(42).fill(null), borderColor: c.brand, backgroundColor: makeAreaGradient(ctx, '120, 53, 15'), fill: true, borderWidth: 2.5, tension: 0.2, spanGaps: true, ...lineHoverProps }
        ]
      },
      options: baseOpts()
    }));

    createChartIfExists('c7_perBirdFeed', 'c7', () => ({
      type: 'bar',
      data: {
        labels: ['Minggu 1', 'Minggu 2', 'Minggu 3', 'Minggu 4', 'Minggu 5', 'Minggu 6'],
        datasets: [
          { label: 'Starter MB-100 (Sak)', data: Array(6).fill(0), backgroundColor: c.amber, borderRadius: 4 },
          { label: 'Grower MB-200 (Sak)', data: Array(6).fill(0), backgroundColor: c.brand, borderRadius: 4 },
          { label: 'Finisher MB-300 (Sak)', data: Array(6).fill(0), backgroundColor: c.emerald, borderRadius: 4 }
        ]
      },
      options: baseOpts({
        x: { stacked: true, grid: { display: false }, border: { display: false }, ticks: { color: c.text, font: { size: 10 } } },
        y: { stacked: true, grid: { color: c.grid }, border: { display: false }, ticks: { color: c.text, font: { size: 10 } } }
      })
    }));

    createChartIfExists('c8_cumFeed', 'c8', () => ({
      type: 'line',
      data: {
        labels: days42,
        datasets: [
          { label: 'FCR Aktual Berjalan', data: Array(42).fill(null), borderColor: c.brand, borderWidth: 2.5, stepped: true, spanGaps: true, ...lineHoverProps },
          { label: 'Standar FCR MBS', data: stdFcr.slice(), borderColor: c.emerald, borderWidth: 1.5, borderDash: [4, 4], ...lineHoverProps },
          { label: 'Batas Toleransi (1,79)', data: Array(42).fill(1.79), borderColor: c.rose, borderWidth: 1.2, borderDash: [2, 3], ...lineHoverProps }
        ]
      },
      options: baseOpts()
    }));

    createChartIfExists('c9_fcr', 'c9', () => ({
      type: 'bar',
      data: {
        labels: ['Minggu 1', 'Minggu 2', 'Minggu 3', 'Minggu 4', 'Minggu 5', 'Minggu 6'],
        datasets: [{ label: 'Penghematan / Selisih Pakan (Sak)', data: Array(6).fill(0), backgroundColor: Array(6).fill(c.emerald), borderRadius: 4 }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: legendCircle('top'), tooltip: tooltipDark },
        scales: {
          x: { grid: { display: false }, border: { display: false }, ticks: { color: c.text, font: { size: 10 }, callback: (v) => (v > 0 ? '+' : '') + v + ' sak' } },
          y: { grid: { color: c.grid }, border: { display: false }, ticks: { color: c.text, font: { size: 10 } } }
        }
      }
    }));

    createChartIfExists('c10_diffFcr', 'c10', () => ({
      type: 'scatter',
      data: {
        datasets: [{ label: 'Korelasi Pakan (kg) vs Bobot (g)', data: [], backgroundColor: c.brand, pointRadius: 5, pointHoverRadius: 7, pointHoverBorderWidth: 2, pointHoverBorderColor: '#FFFFFF' }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: legendCircle('top'), tooltip: tooltipDark },
        scales: {
          x: { title: { display: true, text: 'Kumulatif Pakan (Kg)', font: { size: 10 }, color: c.text }, grid: { display: false }, border: { display: false }, ticks: { color: c.text, font: { size: 10 } } },
          y: { title: { display: true, text: 'Bobot Badan (g)', font: { size: 10 }, color: c.text }, grid: { color: c.grid }, border: { display: false }, ticks: { color: c.text, font: { size: 10 } } }
        }
      }
    }));
  }

  function initMortalityCharts(cfg, days42) {
    const { c, legendCircle, tooltipDark, lineHoverProps, scaleOpt, baseOpts } = cfg;

    createChartIfExists('c11_dailyDeath', 'c11', () => ({
      data: {
        labels: days42,
        datasets: [
          { type: 'bar', label: 'Kematian Harian (Ekor)', data: Array(42).fill(null), backgroundColor: c.rose, yAxisID: 'y', borderRadius: 4 },
          { type: 'line', label: 'Deplesi Kumulatif (%)', data: Array(42).fill(null), borderColor: c.brand, borderWidth: 2, yAxisID: 'y1', ...lineHoverProps }
        ]
      },
      options: baseOpts({
        x: scaleOpt.x,
        y: { position: 'left', grid: { color: c.grid }, border: { display: false }, ticks: { color: c.text, font: { size: 10 } } },
        y1: { position: 'right', grid: { drawOnChartArea: false }, border: { display: false }, ticks: { color: c.brand, font: { size: 10 }, callback: (v) => v + '%' } }
      })
    }));

    createChartIfExists('c12_depletion', 'c12', () => ({
      type: 'doughnut',
      data: {
        labels: ['Kematian Alami (Ekor)', 'Culling / Afkir (Ekor)', 'Populasi Hidup (Ekor)'],
        datasets: [{ data: [0, 0, 2500], backgroundColor: [c.rose, c.amber, c.emerald], borderWidth: 2, borderColor: '#FFFFFF' }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: legendCircle('bottom'), tooltip: tooltipDark } }
    }));

    createChartIfExists('c13_liveBirds', 'c13', (ctx) => ({
      type: 'line',
      data: {
        labels: days42,
        datasets: [{ label: 'Populasi Ayam Hidup (Ekor)', data: Array(42).fill(null), borderColor: c.emerald, backgroundColor: makeAreaGradient(ctx, '5, 150, 105'), fill: true, tension: 0.35, borderWidth: 2.5, spanGaps: true, ...lineHoverProps }]
      },
      options: baseOpts()
    }));

    createChartIfExists('c14_survival', 'c14', () => ({
      type: 'line',
      data: {
        labels: days42,
        datasets: [
          { label: 'Suhu Kandang (°C)', data: Array(42).fill(null), borderColor: c.amber, borderWidth: 2, spanGaps: true, yAxisID: 'y', ...lineHoverProps },
          { label: 'Kelembapan RH (%)', data: Array(42).fill(null), borderColor: c.blue, borderWidth: 1.5, borderDash: [3, 3], spanGaps: true, yAxisID: 'y1', ...lineHoverProps }
        ]
      },
      options: baseOpts({
        x: scaleOpt.x,
        y: { position: 'left', min: 22, max: 38, grid: { color: c.grid }, border: { display: false }, ticks: { color: c.amber, font: { size: 10 }, callback: (v) => v + '°C' } },
        y1: { position: 'right', min: 50, max: 95, grid: { drawOnChartArea: false }, border: { display: false }, ticks: { color: c.blue, font: { size: 10 }, callback: (v) => v + '%' } }
      })
    }));

    createChartIfExists('c15_culling', 'c15', () => ({
      type: 'polarArea',
      data: {
        labels: ['Elektrolit / Anti-Stres', 'Vitamin & Suplemen', 'Antibiotik / Pencegahan', 'Vaksinasi', 'Air Putih / Istirahat OVK'],
        datasets: [{
          data: [1, 1, 0, 0, 1],
          backgroundColor: ['rgba(245, 158, 11, 0.78)', 'rgba(5, 150, 105, 0.78)', 'rgba(59, 130, 246, 0.78)', 'rgba(139, 92, 246, 0.78)', 'rgba(148, 163, 184, 0.78)'],
          borderWidth: 1,
          borderColor: '#FFFFFF'
        }]
      },
      options: { responsive: true, maintainAspectRatio: false, scales: { r: { grid: { color: c.grid }, ticks: { display: false } } }, plugins: { legend: legendCircle('right'), tooltip: tooltipDark } }
    }));
  }

  function initStockCharts(cfg, days42) {
    const { c, legendCircle, tooltipDark, lineHoverProps, scaleOpt, baseOpts } = cfg;

    createChartIfExists('c16_stock', 'c16', (ctx) => ({
      type: 'line',
      data: {
        labels: days42,
        datasets: [
          { label: 'Sisa Stok Fisik (Sak)', data: Array(42).fill(null), borderColor: c.brand, backgroundColor: makeAreaGradient(ctx, '120, 53, 15'), fill: true, borderWidth: 2.5, spanGaps: true, ...lineHoverProps },
          { label: 'Batas Kritis Minimum (3 Sak)', data: Array(42).fill(3), borderColor: c.rose, borderWidth: 1.5, borderDash: [4, 4], ...lineHoverProps }
        ]
      },
      options: baseOpts()
    }));

    createChartIfExists('c17_flow', 'c17', () => ({
      type: 'bar',
      data: {
        labels: ['Minggu 1', 'Minggu 2', 'Minggu 3', 'Minggu 4', 'Minggu 5', 'Minggu 6'],
        datasets: [
          { label: 'Pakan Masuk / TRM (Sak)', data: Array(6).fill(0), backgroundColor: c.blue, borderRadius: 4 },
          { label: 'Pakan Terpakai / ACT (Sak)', data: Array(6).fill(0), backgroundColor: c.brand, borderRadius: 4 }
        ]
      },
      options: baseOpts()
    }));

    createChartIfExists('c18_stockDays', 'c18', () => ({
      type: 'bar',
      data: {
        labels: ['TRM Masuk', 'Pemakaian M1-M2', 'Pemakaian M3-M4', 'Pemakaian M5-M6', 'Sisa Akhir'],
        datasets: [{ label: 'Rentang Saldo Stok (Sak)', data: [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], backgroundColor: [c.blue, c.rose, c.rose, c.rose, c.emerald], borderRadius: 4 }]
      },
      options: baseOpts({
        x: scaleOpt.x,
        y: { grid: { color: c.grid }, border: { display: false }, ticks: { color: c.text, font: { size: 10 }, callback: (v) => v + ' sak' } }
      })
    }));

    createChartIfExists('c19_feedType', 'c19', () => ({
      type: 'doughnut',
      data: {
        labels: ['Sisa Stok Tersedia (Sak)', 'Ruang Gudang Kosong (Sak)'],
        datasets: [{ data: [10, 40], backgroundColor: [c.emerald, '#E2E8F0'], borderWidth: 2, borderColor: '#FFFFFF' }]
      },
      options: { circumference: 180, rotation: -90, responsive: true, maintainAspectRatio: false, plugins: { legend: legendCircle('bottom'), tooltip: tooltipDark } }
    }));
  }

  function initHarvestCharts(cfg, days42) {
    const { c, lineHoverProps, scaleOpt, baseOpts } = cfg;

    createChartIfExists('c20_projBw', 'c20', (ctx) => ({
      type: 'line',
      data: {
        labels: days42,
        datasets: [
          { label: 'Batas Atas Optimis (+2,5%)', data: Array(42).fill(null), borderColor: 'rgba(16, 185, 129, 0.45)', backgroundColor: 'rgba(16, 185, 129, 0.08)', fill: '+1', borderWidth: 1, borderDash: [3, 3], spanGaps: true, ...lineHoverProps },
          { label: 'Batas Bawah Pesimis (-2,5%)', data: Array(42).fill(null), borderColor: 'rgba(239, 68, 68, 0.45)', backgroundColor: 'transparent', fill: false, borderWidth: 1, borderDash: [3, 3], spanGaps: true, ...lineHoverProps },
          { label: 'Aktual Timbang (g)', data: Array(42).fill(null), borderColor: c.emerald, backgroundColor: makeAreaGradient(ctx, '5, 150, 105'), fill: true, showLine: true, spanGaps: true, borderWidth: 2.5, ...lineHoverProps },
          { label: 'Proyeksi Pertumbuhan (g)', data: Array(42).fill(null), borderColor: c.brand, borderWidth: 2.5, borderDash: [5, 4], spanGaps: true, ...lineHoverProps }
        ]
      },
      options: baseOpts()
    }));

    createChartIfExists('c21_ipMatrix', 'c21', () => ({
      type: 'line',
      data: {
        labels: days42,
        datasets: [
          { label: 'FCR Aktual', data: Array(42).fill(null), borderColor: c.emerald, borderWidth: 2.5, spanGaps: true, ...lineHoverProps },
          { label: 'Proyeksi FCR', data: Array(42).fill(null), borderColor: c.brand, borderWidth: 2, borderDash: [5, 4], spanGaps: true, ...lineHoverProps },
          { label: 'Target FCR Kontrak (1,79)', data: Array(42).fill(1.79), borderColor: c.slate, borderWidth: 1.5, borderDash: [3, 3], ...lineHoverProps }
        ]
      },
      options: baseOpts()
    }));

    createChartIfExists('c22_feedCostKg', 'c22', () => ({
      data: {
        labels: ['Estimasi Total Biomassa Panen'],
        datasets: [
          { type: 'bar', label: 'Estimasi Tonase Panen (Kg)', data: [6000], backgroundColor: c.emerald, barPercentage: 0.45, borderRadius: 6 },
          { type: 'line', label: 'Target Kontrak Minimal MBS (6.000 Kg)', data: [6000], borderColor: c.rose, borderWidth: 3, pointRadius: 6, pointBackgroundColor: c.rose }
        ]
      },
      options: baseOpts({
        x: scaleOpt.x,
        y: { min: 3500, max: 7500, grid: { color: c.grid }, border: { display: false }, ticks: { color: c.text, font: { size: 10 }, callback: (v) => v + ' kg' } }
      })
    }));

    createChartIfExists('c23_scenarios', 'c23', () => ({
      type: 'bar',
      data: {
        labels: ['Panen Dini (H-35)', 'Panen Standar (H-40)', 'Panen Maksimal (H-42)'],
        datasets: [
          { label: 'Bobot Timbang (x10 gram)', data: [200, 245, 262], backgroundColor: c.emerald, borderRadius: 4 },
          { label: 'Estimasi Tonase (x100 kg)', data: [48, 59, 63], backgroundColor: c.brand, borderRadius: 4 },
          { label: 'Skor Indeks Performa (IP)', data: [350, 355, 350], backgroundColor: c.amber, borderRadius: 4 }
        ]
      },
      options: baseOpts()
    }));
  }

  function initCycleCharts(cfg) {
    const { c, legendCircle, tooltipDark, scaleOpt, baseOpts } = cfg;
    const pLabels = ['Periode 1', 'Periode 2', 'Periode 3', 'Periode 4 (Aktif)'];

    createChartIfExists('c24_cycleFcr', 'c24', () => ({
      type: 'radar',
      data: {
        labels: ['Bobot Akhir', 'Efisiensi FCR', 'Livability', 'Skor IP', 'Ketahanan Cuaca'],
        datasets: [
          { label: 'Periode 1', data: [95, 92, 98, 96, 90], borderColor: c.emerald, backgroundColor: 'rgba(5, 150, 105, 0.15)', borderWidth: 1.5, pointRadius: 3 },
          { label: 'Periode 2', data: [88, 86, 94, 88, 85], borderColor: c.blue, backgroundColor: 'rgba(59, 130, 246, 0.15)', borderWidth: 1.5, pointRadius: 3 },
          { label: 'Periode 3', data: [78, 75, 88, 76, 65], borderColor: c.rose, backgroundColor: 'rgba(239, 68, 68, 0.15)', borderWidth: 1.5, pointRadius: 3 },
          { label: 'Periode 4 (Aktif)', data: [94, 95, 98, 97, 92], borderColor: c.brand, backgroundColor: 'rgba(120, 53, 15, 0.18)', borderWidth: 2, pointRadius: 4 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { r: { min: 50, max: 100, grid: { color: c.grid }, ticks: { display: false }, pointLabels: { font: { size: 10, weight: '600' }, color: c.text } } },
        plugins: { legend: legendCircle('bottom'), tooltip: tooltipDark }
      }
    }));

    createChartIfExists('c25_cycleIp', 'c25', () => ({
      data: {
        labels: pLabels,
        datasets: [
          { type: 'bar', label: 'Skor Indeks Performa (IP)', data: [371, 337, 303, 388], backgroundColor: [c.emerald, c.blue, c.rose, c.brand], borderRadius: 6, barPercentage: 0.5 },
          { type: 'line', label: 'Standar Minimal Target (IP 350)', data: [350, 350, 350, 350], borderColor: c.rose, borderDash: [4, 4], borderWidth: 2, pointRadius: 4, pointHoverRadius: 6, pointBackgroundColor: c.rose }
        ]
      },
      options: baseOpts({
        x: scaleOpt.x,
        y: { min: 200, max: 450, grid: { color: c.grid }, border: { display: false }, ticks: { color: c.text, font: { size: 10 } } }
      })
    }));
  }

  /**
   * Menginisialisasi seluruh 25 instansi Chart.js pada kanvas DOM.
   * @returns {void}
   */
  function initAllCharts() {
    const cfg = createSharedChartConfig();
    const days42 = Array.from({ length: 42 }, (_, i) => 'H-' + (i + 1));
    const stdBw = window.MBS_DATA.STD_BW_G;
    const stdSak = window.MBS_DATA.STD_PAKAN_SAK;
    const stdFcr = window.MBS_DATA.STD_FCR;

    destroyAllCharts();
    initWeightCharts(cfg, days42, stdBw);
    initFeedCharts(cfg, days42, stdSak, stdFcr);
    initMortalityCharts(cfg, days42);
    initStockCharts(cfg, days42);
    initHarvestCharts(cfg, days42);
    initCycleCharts(cfg);
  }

  function categorizeOvk(ovkText) {
    const t = (ovkText || '').toLowerCase();
    if (!t || t === '-' || t.includes('air putih')) return 4;
    if (t.includes('vaksin') || t.includes('nd-ib') || t.includes('gumboro')) return 3;
    if (t.includes('enro') || t.includes('cypro') || t.includes('antibiotik')) return 2;
    if (t.includes('elektrolit') || t.includes('heat stress')) return 0;
    return 1;
  }

  function extractDailySeries(metrics) {
    const n = 42;
    const s = {
      bwData: Array(n).fill(null),
      actSakData: Array(n).fill(null),
      matiData: Array(n).fill(null),
      depData: Array(n).fill(null),
      fcrData: Array(n).fill(null),
      stockData: Array(n).fill(null),
      adgData: Array(n).fill(null),
      diffBwData: Array(n).fill(null),
      liveData: Array(n).fill(null),
      suhuData: Array(n).fill(null),
      rhData: Array(n).fill(null),
      scatterPoints: [],
      ovkCounts: [0, 0, 0, 0, 0]
    };

    let prevBw = 40;
    let prevBwDay = 0;

    metrics.forEach((m, i) => {
      if (m.bwAct !== null) {
        s.bwData[i] = m.bwAct;
        s.adgData[i] = Number(((m.bwAct - prevBw) / Math.max(1, m.day - prevBwDay)).toFixed(1));
        prevBw = m.bwAct;
        prevBwDay = m.day;
        s.diffBwData[i] = Math.round(m.bwAct - m.stdBw);
        s.scatterPoints.push({ x: Number(m.cumFeedKg.toFixed(1)), y: m.bwAct });
      }
      if (m.act !== null) s.actSakData[i] = m.act;
      if (m.mati !== null) {
        s.matiData[i] = m.mati;
        s.depData[i] = Number(m.deplesiPct.toFixed(2));
      }
      if (m.isRecorded) {
        s.liveData[i] = m.liveBirds;
        s.suhuData[i] = m.suhu_c;
        s.rhData[i] = m.kelembapan;
        s.ovkCounts[categorizeOvk(m.ovk)] += 1;
      }
      if (m.fcrCalc !== null) s.fcrData[i] = Number(m.fcrCalc.toFixed(2));
      if (m.sisa !== null) s.stockData[i] = m.sisa;
    });

    return s;
  }

  function aggregateWeeklyStats(metrics) {
    const weeklyBwAct = [];
    const weeklyStarter = [0, 0, 0, 0, 0, 0];
    const weeklyGrower = [0, 0, 0, 0, 0, 0];
    const weeklyFinisher = [0, 0, 0, 0, 0, 0];
    const weeklyFeedSaved = [0, 0, 0, 0, 0, 0];
    const weeklyTrm = [0, 0, 0, 0, 0, 0];
    const weeklyAct = [0, 0, 0, 0, 0, 0];

    for (let w = 0; w < 6; w++) {
      const sliceM = metrics.slice(w * 7, (w + 1) * 7);
      const samples = sliceM.filter(m => m.bwAct !== null);
      weeklyBwAct.push(samples.length > 0 ? samples[samples.length - 1].bwAct : null);

      const actSum = Number(sliceM.reduce((a, m) => a + (m.act !== null ? m.act : 0), 0).toFixed(1));
      const stdRecSum = sliceM.reduce((a, m) => a + (m.act !== null ? m.stdSak : 0), 0);
      const trmSum = Number(sliceM.reduce((a, m) => a + (m.trm !== null ? m.trm : 0), 0).toFixed(1));

      weeklyAct[w] = actSum;
      weeklyTrm[w] = trmSum;
      weeklyFeedSaved[w] = Number((stdRecSum - actSum).toFixed(1));
      if (w < 2) weeklyStarter[w] = actSum;
      else if (w < 4) weeklyGrower[w] = actSum;
      else weeklyFinisher[w] = actSum;
    }

    return { weeklyBwAct, weeklyStarter, weeklyGrower, weeklyFinisher, weeklyFeedSaved, weeklyTrm, weeklyAct };
  }

  function sliceWeek(arr, week) {
    if (!Array.isArray(arr)) return [];
    if (week >= 1 && week <= 6) return arr.slice((week - 1) * 7, week * 7);
    return arr;
  }

  function updateWeightAndFeedCharts(s, w, weekLabels, week) {
    const stdBw = window.MBS_DATA.STD_BW_G;
    const stdSak = window.MBS_DATA.STD_PAKAN_SAK;
    const stdFcr = window.MBS_DATA.STD_FCR;
    const stdAdg = stdBw.map((bw, idx) => (idx === 0 ? bw - 40 : bw - stdBw[idx - 1]));

    const updates = [
      ['c1', (ch) => { ch.data.labels = weekLabels; ch.data.datasets[0].data = sliceWeek(stdBw, week); ch.data.datasets[1].data = sliceWeek(s.bwData, week); }],
      ['c2', (ch) => { ch.data.labels = weekLabels; ch.data.datasets[0].data = sliceWeek(s.adgData, week); ch.data.datasets[1].data = sliceWeek(stdAdg, week); }],
      ['c3', (ch) => { const d = sliceWeek(s.diffBwData, week); ch.data.labels = weekLabels; ch.data.datasets[0].data = d; ch.data.datasets[0].backgroundColor = d.map(v => (v !== null && v >= 0 ? '#059669' : '#EF4444')); }],
      ['c4', (ch) => { ch.data.datasets[0].data = w.weeklyBwAct; }],
      ['c5', (ch) => { ch.data.datasets[0].data = w.weeklyBwAct; }],
      ['c6', (ch) => { ch.data.labels = weekLabels; ch.data.datasets[0].data = sliceWeek(stdSak, week); ch.data.datasets[1].data = sliceWeek(s.actSakData, week); }],
      ['c7', (ch) => { ch.data.datasets[0].data = w.weeklyStarter; ch.data.datasets[1].data = w.weeklyGrower; ch.data.datasets[2].data = w.weeklyFinisher; }],
      ['c8', (ch) => { ch.data.labels = weekLabels; ch.data.datasets[0].data = sliceWeek(s.fcrData, week); ch.data.datasets[1].data = sliceWeek(stdFcr, week); ch.data.datasets[2].data = Array(weekLabels.length).fill(1.79); }],
      ['c9', (ch) => { ch.data.datasets[0].data = w.weeklyFeedSaved; ch.data.datasets[0].backgroundColor = w.weeklyFeedSaved.map(v => (v >= 0 ? '#059669' : '#EF4444')); }],
      ['c10', (ch) => { ch.data.datasets[0].data = s.scatterPoints; }]
    ];

    updates.forEach(([key, fn]) => {
      if (chartInstances[key]) {
        fn(chartInstances[key]);
        chartInstances[key].update('none');
      }
    });
  }

  function updateMortalityAndStockCharts(s, w, summary, weekLabels, week) {
    const updates = [
      ['c11', (ch) => { ch.data.labels = weekLabels; ch.data.datasets[0].data = sliceWeek(s.matiData, week); ch.data.datasets[1].data = sliceWeek(s.depData, week); }],
      ['c12', (ch) => { ch.data.datasets[0].data = [summary.activeMetric.cumMati || 0, summary.activeMetric.cumCl || 0, summary.activeMetric.liveBirds || 0]; }],
      ['c13', (ch) => { ch.data.labels = weekLabels; ch.data.datasets[0].data = sliceWeek(s.liveData, week); }],
      ['c14', (ch) => { ch.data.labels = weekLabels; ch.data.datasets[0].data = sliceWeek(s.suhuData, week); ch.data.datasets[1].data = sliceWeek(s.rhData, week); }],
      ['c15', (ch) => { ch.data.datasets[0].data = s.ovkCounts; }],
      ['c16', (ch) => { ch.data.labels = weekLabels; ch.data.datasets[0].data = sliceWeek(s.stockData, week); ch.data.datasets[1].data = Array(weekLabels.length).fill(3); }],
      ['c17', (ch) => { ch.data.datasets[0].data = w.weeklyTrm; ch.data.datasets[1].data = w.weeklyAct; }],
      ['c18', (ch) => {
        const totTrm = Number(w.weeklyTrm.reduce((a, b) => a + b, 0).toFixed(1));
        const act12 = Number((w.weeklyAct[0] + w.weeklyAct[1]).toFixed(1));
        const act34 = Number((w.weeklyAct[2] + w.weeklyAct[3]).toFixed(1));
        const act56 = Number((w.weeklyAct[4] + w.weeklyAct[5]).toFixed(1));
        const after12 = Number(Math.max(0, totTrm - act12).toFixed(1));
        const after34 = Number(Math.max(0, after12 - act34).toFixed(1));
        const finalSisa = summary.activeMetric.sisa !== null ? Number(summary.activeMetric.sisa.toFixed(1)) : Number(Math.max(0, after34 - act56).toFixed(1));
        ch.data.datasets[0].data = [[0, totTrm], [after12, totTrm], [after34, after12], [finalSisa, after34], [0, finalSisa]];
      }],
      ['c19', (ch) => {
        const sisa = summary.activeMetric.sisa !== null ? Number(summary.activeMetric.sisa.toFixed(1)) : 0;
        const cap = Math.max(30, Math.ceil(sisa / 10) * 10);
        const empty = Number(Math.max(0, cap - sisa).toFixed(1));
        ch.data.labels = [`Sisa Stok Tersedia (${sisa} Sak · ~${summary.remainingStockDays.toFixed(1)} Hari)`, `Kapasitas Gudang Kosong (${empty} Sak)`];
        ch.data.datasets[0].data = [sisa, empty];
        ch.data.datasets[0].backgroundColor = [sisa >= 5 ? '#059669' : (sisa >= 3 ? '#F59E0B' : '#EF4444'), '#E2E8F0'];
      }]
    ];

    updates.forEach(([key, fn]) => {
      if (chartInstances[key]) {
        fn(chartInstances[key]);
        chartInstances[key].update('none');
      }
    });
  }

  function updateHarvestAndCycleCharts(s, summary, multiPeriodStats, weekLabels, week, settings) {
    const stdBw = window.MBS_DATA.STD_BW_G;
    const stdFcr = window.MBS_DATA.STD_FCR;

    if (chartInstances.c20) {
      const pred42 = stdBw.map(v => Math.round(v * summary.k));
      chartInstances.c20.data.labels = weekLabels;
      chartInstances.c20.data.datasets[0].data = sliceWeek(pred42.map(v => Math.round(v * 1.025)), week);
      chartInstances.c20.data.datasets[1].data = sliceWeek(pred42.map(v => Math.round(v * 0.975)), week);
      chartInstances.c20.data.datasets[2].data = sliceWeek(s.bwData, week);
      chartInstances.c20.data.datasets[3].data = sliceWeek(pred42, week);
      chartInstances.c20.update('none');
    }

    if (chartInstances.c21) {
      const trajFcr = Array(42).fill(null);
      if (!summary.isCompleted) {
        for (let idx = Math.max(0, summary.activeDay - 1); idx < 42; idx++) {
          const pAge = summary.projectAtAge ? summary.projectAtAge(idx + 1) : null;
          trajFcr[idx] = pAge ? pAge.predFcr : Number((stdFcr[idx] + summary.lastDiffFcr).toFixed(2));
        }
      }
      chartInstances.c21.data.labels = weekLabels;
      chartInstances.c21.data.datasets[0].data = sliceWeek(s.fcrData, week);
      chartInstances.c21.data.datasets[1].data = sliceWeek(trajFcr, week);
      chartInstances.c21.data.datasets[2].data = Array(weekLabels.length).fill(1.79);
      chartInstances.c21.update('none');
    }

    if (chartInstances.c22) {
      const targetAge = summary.pred.targetAge || 42;
      const estKg = Math.round(summary.pred.predBiomass);
      const popTarget = Math.round(((settings && settings.populasiAwal) ? settings.populasiAwal : 2500) * 2.4);
      chartInstances.c22.data.labels = [`Estimasi Panen Umur H-${targetAge}`];
      chartInstances.c22.data.datasets[0].label = `Estimasi Tonase Panen (${estKg.toLocaleString('id-ID')} Kg)`;
      chartInstances.c22.data.datasets[0].data = [estKg];
      chartInstances.c22.data.datasets[0].backgroundColor = estKg >= popTarget ? '#059669' : '#F59E0B';
      chartInstances.c22.data.datasets[1].label = `Target Kontrak Minimal MBS (${popTarget.toLocaleString('id-ID')} Kg)`;
      chartInstances.c22.data.datasets[1].data = [popTarget];
      chartInstances.c22.update('none');
    }

    if (chartInstances.c23 && typeof summary.projectAtAge === 'function') {
      const scenarios = [35, 40, 42].map(age => summary.projectAtAge(age));
      chartInstances.c23.data.datasets[0].data = scenarios.map(sc => Math.round(sc.predBw / 10));
      chartInstances.c23.data.datasets[1].data = scenarios.map(sc => Number((sc.predBiomass / 100).toFixed(1)));
      chartInstances.c23.data.datasets[2].data = scenarios.map(sc => Math.round(sc.predIp));
      chartInstances.c23.update('none');
    }

    if (chartInstances.c24 && multiPeriodStats) {
      const toScore = (st) => (!st ? [80, 80, 80, 80, 80] : [
        Math.min(100, Math.max(55, Math.round((st.bw / 2625) * 95))),
        Math.min(100, Math.max(55, Math.round((1.79 / Math.max(1.2, st.fcr)) * 90))),
        Math.min(100, Math.max(55, Math.round(100 - st.depPct))),
        Math.min(100, Math.max(55, Math.round((st.ip / 400) * 96))),
        Math.min(100, Math.max(55, Math.round(100 - Math.max(0, st.thi - 78) * 3.5)))
      ]);
      ['p1', 'p2', 'p3', 'p4'].forEach((pk, idx) => {
        if (chartInstances.c24.data.datasets[idx]) chartInstances.c24.data.datasets[idx].data = toScore(multiPeriodStats[pk]);
      });
      chartInstances.c24.update('none');
    }

    if (chartInstances.c25 && multiPeriodStats) {
      chartInstances.c25.data.datasets[0].data = ['p1', 'p2', 'p3', 'p4'].map(pk => Math.round(multiPeriodStats[pk].ip));
      chartInstances.c25.update('none');
    }
  }

  /**
   * Memperbarui dataset seluruh 25 grafik secara instan tanpa kedip (.update('none')).
   * @param {Array<Object>} metrics - Array metrik harian 42 hari
   * @param {Object} summary - Ringkasan performa dan fungsi proyeksi
   * @param {Object} multiPeriodStats - Rekap statistik p1..p4
   * @param {string} activePeriodId - ID periode aktif
   * @param {Object} allPeriods - Seluruh data periode
   * @param {number} activeWeek - Filter minggu (0 untuk semua, 1..6 untuk minggu tertentu)
   * @param {Object} settings - Pengaturan peternakan aktif
   * @returns {void}
   */
  function updateAllChartsData(metrics, summary, multiPeriodStats, activePeriodId, allPeriods, activeWeek, settings) {
    if (!chartInstances.c1) return;
    const week = activeWeek || 0;
    const weekLabels = sliceWeek(Array.from({ length: 42 }, (_, i) => 'H-' + (i + 1)), week);
    const series = extractDailySeries(metrics);
    const weekly = aggregateWeeklyStats(metrics);

    updateWeightAndFeedCharts(series, weekly, weekLabels, week);
    updateMortalityAndStockCharts(series, weekly, summary, weekLabels, week);
    updateHarvestAndCycleCharts(series, summary, multiPeriodStats, weekLabels, week, settings);
  }

  /**
   * Menghancurkan seluruh instansi Chart.js yang tersimpan untuk mencegah kebocoran kanvas.
   * @returns {void}
   */
  function destroyAllCharts() {
    Object.keys(chartInstances).forEach(k => {
      if (chartInstances[k] && typeof chartInstances[k].destroy === 'function') {
        chartInstances[k].destroy();
      }
      delete chartInstances[k];
    });
  }

  /**
   * Menyesuaikan ulang ukuran kanvas seluruh grafik setelah perpindahan tab/menu.
   * @returns {void}
   */
  function resizeAllCharts() {
    const doResize = () => {
      Object.keys(chartInstances).forEach(k => {
        if (chartInstances[k] && typeof chartInstances[k].resize === 'function') {
          chartInstances[k].resize();
        }
      });
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(doResize);
    else setTimeout(doResize, 30);
  }

  window.MBS_CHARTS = {
    instances: chartInstances,
    initAllCharts,
    updateAllChartsData,
    destroyAllCharts,
    resizeAllCharts
  };

})(window);
