/**
 * PT. MAYSURA BERKAH SEJAHTERA - ANALYTICS & PREDICTIVE ENGINE
 * assets/js/analytics.js
 *
 * Kumpulan fungsi murni (pure functions) untuk kalkulasi metrik peternakan,
 * deteksi hari siklus aktif, proyeksi panen K-Factor, dan komparasi multi-periode.
 */

(function (window) {
  'use strict';

  function hasValue(val) {
    return val !== null && val !== undefined && val !== '';
  }

  function computeSingleDayMetric(dayInput, index, acc, cfg) {
    const d = dayInput || {};
    const stdSak = window.MBS_DATA.STD_PAKAN_SAK[index];
    const stdBw = window.MBS_DATA.STD_BW_G[index];
    const stdFcr = window.MBS_DATA.STD_FCR[index];

    const isRecorded = hasValue(d.act) || hasValue(d.mati) || hasValue(d.bw);
    const matiVal = hasValue(d.mati) ? Number(d.mati) : (isRecorded ? 0 : null);
    const clVal = hasValue(d.cl) ? Number(d.cl) : (isRecorded ? 0 : null);

    if (matiVal !== null) acc.cumMati += matiVal;
    if (clVal !== null) acc.cumCl += clVal;

    const liveBirds = cfg.popAwal - acc.cumMati - acc.cumCl;
    const deplesiPct = ((acc.cumMati + acc.cumCl) / cfg.popAwal) * 100;

    const trmVal = hasValue(d.trm) ? Number(d.trm) : 0;
    const rtVal = hasValue(d.rt) ? Number(d.rt) : 0;
    const actVal = hasValue(d.act) ? Number(d.act) : null;
    if (actVal !== null) acc.cumActSak += actVal;

    const sisaCalc = acc.prevSisa + trmVal - (actVal || 0) - rtVal;
    const sisaFinal = hasValue(d.sisaOverride)
      ? Number(d.sisaOverride)
      : (isRecorded ? sisaCalc : null);
    if (sisaFinal !== null) acc.prevSisa = sisaFinal;

    const cumFeedKg = acc.cumActSak * cfg.kgPerSak;
    const bwAct = hasValue(d.bw) ? Number(d.bw) : null;

    let fcrCalc = null;
    let diffFcr = null;
    if (bwAct && liveBirds > 0) {
      const biomassKg = liveBirds * (bwAct / 1000.0);
      const feedForFcrKg = (cfg.fcrMethod === 'before')
        ? ((acc.cumActSak - (actVal || 0)) * cfg.kgPerSak)
        : cumFeedKg;
      fcrCalc = biomassKg > 0 ? (feedForFcrKg / biomassKg) : 0;
      diffFcr = fcrCalc - stdFcr;
    }

    const consPerBirdG = (actVal !== null && actVal > 0 && liveBirds > 0)
      ? ((actVal * cfg.kgPerSak * 1000) / liveBirds)
      : null;

    return {
      day: index + 1,
      isRecorded: isRecorded,
      mati: matiVal,
      cl: clVal,
      cumMati: acc.cumMati,
      cumCl: acc.cumCl,
      liveBirds: liveBirds,
      deplesiPct: deplesiPct,
      trm: trmVal > 0 ? trmVal : null,
      rt: rtVal > 0 ? rtVal : null,
      act: actVal,
      cumActSak: acc.cumActSak,
      cumFeedKg: cumFeedKg,
      sisa: sisaFinal,
      bwAct: bwAct,
      stdSak: stdSak,
      stdBw: stdBw,
      stdFcr: stdFcr,
      fcrCalc: fcrCalc,
      diffFcr: diffFcr,
      consPerBirdG: consPerBirdG,
      ovk: d.ovk || '-',
      notes: d.notes || '',
      suhu_c: (d.suhu_c !== null && d.suhu_c !== undefined) ? Number(d.suhu_c) : 28.5,
      kelembapan: (d.kelembapan !== null && d.kelembapan !== undefined) ? Number(d.kelembapan) : 75
    };
  }

  /**
   * Menghitung seluruh metrik harian 42 hari untuk satu siklus pemeliharaan.
   * @param {Array<Object>} days - Array objek catatan harian (1..42)
   * @param {Object} settings - Konfigurasi populasi, berat per sak, dan metode FCR
   * @returns {Array<Object>} Daftar metrik harian terhitung selama 42 hari
   */
  function calculateDailyMetrics(days, settings) {
    const cfg = {
      popAwal: (settings && settings.populasiAwal) ? settings.populasiAwal : 2500,
      kgPerSak: (settings && settings.kgPerSak) ? settings.kgPerSak : 50,
      fcrMethod: (settings && settings.fcrMethod) ? settings.fcrMethod : 'before'
    };
    const acc = { cumMati: 0, cumCl: 0, cumActSak: 0, prevSisa: 0 };
    const metrics = [];

    for (let i = 0; i < 42; i++) {
      metrics.push(computeSingleDayMetric(days && days[i], i, acc, cfg));
    }
    return metrics;
  }

  /**
   * Menemukan indeks hari terakhir (0..41) yang memiliki data tercatat pada siklus.
   * @param {Array<Object>} metrics - Array hasil calculateDailyMetrics
   * @returns {number} Indeks hari aktif (0-based)
   */
  function getActiveDayIndex(metrics) {
    const recordedDays = metrics.filter(m => m.isRecorded);
    if (recordedDays.length === 0) return 0;
    return recordedDays[recordedDays.length - 1].day - 1;
  }

  function computeGrowthKFactor(latestSample, prevSample) {
    if (latestSample && prevSample) {
      return ((latestSample.bwAct / latestSample.stdBw) + (prevSample.bwAct / prevSample.stdBw)) / 2;
    }
    if (latestSample) {
      return latestSample.bwAct / latestSample.stdBw;
    }
    return 1.0;
  }

  function computeMicroclimateStats(metrics, activeIdx) {
    const slice = metrics.slice(0, activeIdx + 1);
    const count = slice.length;
    const sumT = slice.reduce((acc, m) => acc + m.suhu_c, 0);
    const sumRh = slice.reduce((acc, m) => acc + m.kelembapan, 0);
    const avgSuhu = count > 0 ? (sumT / count) : 28.5;
    const avgRh = count > 0 ? (sumRh / count) : 75;
    const thi = (0.8 * avgSuhu) + ((avgRh / 100) * (avgSuhu - 14.4)) + 46.4;
    return { avgSuhu, avgRh, thi };
  }

  /**
   * Menghitung proyeksi hasil panen pada umur target tertentu (hari ke-28 s/d ke-42).
   * @param {Array<Object>} metrics - Array metrik harian 42 hari
   * @param {Object} settings - Pengaturan harga pakan, jual, dan populasi awal
   * @param {Object} base - Ringkasan kondisi dasar siklus berjalan
   * @param {number} targetAge - Target umur panen (hari)
   * @returns {Object} Hasil proyeksi bobot, FCR, populasi hidup, tonase, IP, dan margin
   */
  function projectHarvestAtAge(metrics, settings, base, targetAge) {
    const predIdx = Math.min(Math.max(targetAge - 1, 0), 41);
    let predBw;
    let predFcr;
    let predLive;
    let predDep;
    let predTotalPakanSak;

    if (base.isCompleted && targetAge <= base.activeIdx + 1) {
      const mAtAge = metrics[predIdx] || base.activeM;
      const sampled = metrics.slice(0, predIdx + 1).filter(m => m.bwAct !== null);
      const lastSample = sampled.length > 0 ? sampled[sampled.length - 1] : null;
      predBw = mAtAge.bwAct || (lastSample
        ? Math.round(window.MBS_DATA.STD_BW_G[predIdx] * (lastSample.bwAct / lastSample.stdBw))
        : Math.round(window.MBS_DATA.STD_BW_G[predIdx] * base.k));
      predLive = mAtAge.liveBirds;
      predDep = mAtAge.deplesiPct;
      predTotalPakanSak = mAtAge.cumActSak;
      const bio = predLive * (predBw / 1000.0);
      predFcr = mAtAge.fcrCalc || (bio > 0
        ? ((predTotalPakanSak * settings.kgPerSak) / bio)
        : (window.MBS_DATA.STD_FCR[predIdx] + base.lastDiffFcr));
    } else {
      predBw = Math.round(window.MBS_DATA.STD_BW_G[predIdx] * base.k);
      const daysRemaining = Math.max(0, targetAge - (base.activeIdx + 1));
      const additionalDeaths = Math.round(daysRemaining * Math.max(base.avgDailyDeaths, 0.8));
      predLive = Math.max(0, base.activeM.liveBirds - additionalDeaths);
      predDep = ((settings.populasiAwal - predLive) / settings.populasiAwal) * 100;

      let futureSak = 0;
      for (let j = base.activeIdx + 1; j < targetAge; j++) {
        futureSak += window.MBS_DATA.STD_PAKAN_SAK[j] * (predLive / settings.populasiAwal);
      }
      predTotalPakanSak = base.activeM.cumActSak + futureSak;

      const projectedBiomass = predLive * (predBw / 1000.0);
      predFcr = projectedBiomass > 0
        ? ((predTotalPakanSak * settings.kgPerSak) / projectedBiomass)
        : window.MBS_DATA.STD_FCR[predIdx];
    }

    const predBiomass = predLive * (predBw / 1000.0);
    const predIp = (predFcr > 0 && targetAge > 0)
      ? (((100 - predDep) * (predBw / 1000.0)) / (predFcr * targetAge) * 100)
      : 0;
    const predFeedCost = predTotalPakanSak * settings.hargaPakanPerSak;
    const predRevenue = predBiomass * settings.hargaJualPerKg;

    return {
      targetAge: targetAge,
      predBw: Math.round(predBw),
      predFcr: Number(predFcr.toFixed(2)),
      predLive: Math.round(predLive),
      predDep: Number(predDep.toFixed(2)),
      predTotalPakanSak: Number(predTotalPakanSak.toFixed(1)),
      predFeedCost: predFeedCost,
      predBiomass: Number(predBiomass.toFixed(1)),
      predIp: Number(predIp.toFixed(1)),
      predRevenue: predRevenue,
      predMargin: predRevenue - predFeedCost
    };
  }

  /**
   * Menghitung ringkasan performa siklus berjalan serta fungsi proyeksi per umur.
   * @param {Array<Object>} metrics - Array metrik harian 42 hari
   * @param {Object} settings - Konfigurasi peternakan aktif
   * @returns {Object} Ringkasan KPI, mikroklimat, dan prediksi panen
   */
  function calculateSummary(metrics, settings) {
    const activeIdx = getActiveDayIndex(metrics);
    const activeM = metrics[activeIdx] || metrics[0];
    const isCompleted = (activeIdx >= 41);

    const sampled = metrics.filter(m => m.bwAct !== null);
    const latestSample = sampled.length > 0 ? sampled[sampled.length - 1] : null;
    const prevSample = sampled.length > 1 ? sampled[sampled.length - 2] : null;
    const k = computeGrowthKFactor(latestSample, prevSample);
    const lastDiffFcr = latestSample ? (latestSample.diffFcr || 0) : 0;

    const last3Mati = metrics.filter(m => m.mati !== null).slice(-3);
    const avgDailyDeaths = last3Mati.length > 0
      ? (last3Mati.reduce((a, m) => a + m.mati, 0) / last3Mati.length)
      : 1.0;

    const last3Act = metrics.filter(m => m.act !== null).slice(-3);
    const avgAct3d = last3Act.length > 0
      ? (last3Act.reduce((a, m) => a + m.act, 0) / last3Act.length)
      : (activeM.stdSak || 5.0);

    const remainingStockDays = (activeM.sisa !== null && avgAct3d > 0)
      ? (activeM.sisa / avgAct3d)
      : 0;

    const climate = computeMicroclimateStats(metrics, activeIdx);
    const stdCumSakToActive = window.MBS_DATA.STD_PAKAN_SAK
      .slice(0, activeIdx + 1)
      .reduce((acc, v) => acc + v, 0);

    const targetAge = (settings && settings.targetUmurPanen) ? settings.targetUmurPanen : 42;
    const base = { activeIdx, activeM, isCompleted, k, lastDiffFcr, avgDailyDeaths };

    return {
      activeDay: activeIdx + 1,
      isCompleted: isCompleted,
      activeMetric: activeM,
      latestSample: latestSample,
      k: k,
      lastDiffFcr: lastDiffFcr,
      avgDailyDeaths: avgDailyDeaths,
      avgAct3d: avgAct3d,
      remainingStockDays: remainingStockDays,
      stdCumSakToActive: Number(stdCumSakToActive.toFixed(1)),
      avgSuhu: climate.avgSuhu,
      avgRh: climate.avgRh,
      thi: climate.thi,
      pred: projectHarvestAtAge(metrics, settings, base, targetAge),
      projectAtAge: (age) => projectHarvestAtAge(metrics, settings, base, age)
    };
  }

  /**
   * Menghitung statistik perbandingan antar-periode (p1 s/d p4).
   * @param {Object} allPeriods - Objek data seluruh periode
   * @param {Object} settings - Konfigurasi peternakan aktif
   * @returns {Object} Peta statistik ringkas per periode
   */
  function getMultiPeriodStats(allPeriods, settings) {
    const keys = ['p1', 'p2', 'p3', 'p4'];
    const results = {};

    keys.forEach(k => {
      const p = allPeriods[k];
      if (!p) return;
      const metrics = calculateDailyMetrics(p.days, settings);
      const summ = calculateSummary(metrics, settings);

      results[k] = {
        id: k,
        name: p.name,
        subtitle: p.subtitle,
        activeDay: summ.activeDay,
        isCompleted: summ.isCompleted,
        mati: summ.activeMetric.cumMati,
        live: summ.activeMetric.liveBirds,
        depPct: summ.activeMetric.deplesiPct,
        totalSak: summ.activeMetric.cumActSak,
        bw: summ.isCompleted ? (summ.activeMetric.bwAct || 2600) : summ.pred.predBw,
        fcr: summ.isCompleted ? (summ.latestSample ? summ.latestSample.fcrCalc : 1.75) : summ.pred.predFcr,
        ip: summ.pred.predIp,
        avgSuhu: summ.avgSuhu,
        avgRh: summ.avgRh,
        thi: summ.thi
      };
    });

    return results;
  }

  /**
   * Memformat angka ke standar lokal Indonesia (pemisah ribuan titik, desimal koma).
   * @param {number} num - Nilai numerik input
   * @param {number} [decimals=0] - Jumlah angka di belakang koma
   * @returns {string} String angka terformat atau '-' jika tidak valid
   */
  function formatNumber(num, decimals = 0) {
    if (num === null || num === undefined || isNaN(num)) return '-';
    const parts = Number(num).toFixed(decimals).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return parts.join(',');
  }

  /**
   * Memformat angka ke format mata uang Rupiah tanpa desimal.
   * @param {number} num - Nilai nominal
   * @returns {string} String berformat 'Rp ...'
   */
  function formatRupiah(num) {
    if (num === null || num === undefined || isNaN(num)) return 'Rp 0';
    return 'Rp ' + formatNumber(Math.round(num), 0);
  }

  window.MBS_ANALYTICS = {
    calculateDailyMetrics,
    getActiveDayIndex,
    projectHarvestAtAge,
    calculateSummary,
    getMultiPeriodStats,
    formatNumber,
    formatRupiah
  };

})(window);
