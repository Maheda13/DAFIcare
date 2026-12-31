(function () {
  'use strict';

  const API = window.DAFIcareAPI;
  const Analytics = window.DAFIcareAnalytics;
  const VIEWER_TOKEN_KEY = 'daficare_viewer_token_v1';

  const state = {
    token: localStorage.getItem(VIEWER_TOKEN_KEY) || '',
    responses: [],
    filtered: [],
    lastAiSummary: null,
    page: 1,
    pageSize: 20,
    charts: {},
    kwMode: 'topic',
    kwSentiment: 'all',
    kwLimit: 12,
    kwResult: null,
    kwSelectedKey: ''
  };

  const els = {
    pinView: document.getElementById('pinView'),
    summaryView: document.getElementById('summaryView'),
    pinForm: document.getElementById('pinForm'),
    pinInput: document.getElementById('pinInput'),
    pinAlert: document.getElementById('pinAlert'),
    btnUnlock: document.getElementById('btnUnlock'),
    btnRefresh: document.getElementById('btnRefresh'),
    btnDownloadPdf: document.getElementById('btnDownloadPdf'),
    btnLock: document.getElementById('btnLock'),
    globalAlert: document.getElementById('globalAlert'),
    filterPanel: document.getElementById('filterPanel'),
    filterBody: document.getElementById('filterBody'),
    btnToggleFilters: document.getElementById('btnToggleFilters'),
    filterSummaryBadge: document.getElementById('filterSummaryBadge'),
    fSearch: document.getElementById('fSearch'),
    fLokasi: document.getElementById('fLokasi'),
    fProgram: document.getElementById('fProgram'),
    fKelas: document.getElementById('fKelas'),
    fKategori: document.getElementById('fKategori'),
    fStatus: document.getElementById('fStatus'),
    fUrgensi: document.getElementById('fUrgensi'),
    fRating: document.getElementById('fRating'),
    fDateFrom: document.getElementById('fDateFrom'),
    fDateTo: document.getElementById('fDateTo'),
    btnResetFilters: document.getElementById('btnResetFilters'),
    kpiTotal: document.getElementById('kpiTotal'),
    kpiTotalSub: document.getElementById('kpiTotalSub'),
    kpiRating: document.getElementById('kpiRating'),
    kpiRatingSub: document.getElementById('kpiRatingSub'),
    kpiPending: document.getElementById('kpiPending'),
    kpiPendingSub: document.getElementById('kpiPendingSub'),
    kpiDone: document.getElementById('kpiDone'),
    kpiDoneSub: document.getElementById('kpiDoneSub'),
    statusProgressBar: document.getElementById('statusProgressBar'),
    statusProgressLegend: document.getElementById('statusProgressLegend'),
    kwMetaLine: document.getElementById('kwMetaLine'),
    kwSentimentSelect: document.getElementById('kwSentimentSelect'),
    kwLimitSelect: document.getElementById('kwLimitSelect'),
    kwSentimentSummary: document.getElementById('kwSentimentSummary'),
    kwChartWrap: document.getElementById('kwChartWrap'),
    kwEmptyMsg: document.getElementById('kwEmptyMsg'),
    kwChipsRow: document.getElementById('kwChipsRow'),
    kwDetailBox: document.getElementById('kwDetailBox'),
    kwDetailTitle: document.getElementById('kwDetailTitle'),
    kwDetailMeta: document.getElementById('kwDetailMeta'),
    kwDetailList: document.getElementById('kwDetailList'),
    btnKwCloseDetail: document.getElementById('btnKwCloseDetail'),
    aiMetaLine: document.getElementById('aiMetaLine'),
    aiSummaryBody: document.getElementById('aiSummaryBody'),
    btnCopyAiSummary: document.getElementById('btnCopyAiSummary'),
    priorityList: document.getElementById('priorityList'),
    btnJumpDaftar: document.getElementById('btnJumpDaftar'),
    tableBody: document.getElementById('tableBody'),
    pageSizeSelect: document.getElementById('pageSizeSelect'),
    pageInfo: document.getElementById('pageInfo'),
    btnPrevPage: document.getElementById('btnPrevPage'),
    btnNextPage: document.getElementById('btnNextPage'),
    ticketModal: document.getElementById('ticketModal'),
    modalTitle: document.getElementById('modalTitle'),
    modalMeta: document.getElementById('modalMeta'),
    modalKritik: document.getElementById('modalKritik'),
    modalImageBox: document.getElementById('modalImageBox'),
    modalCatatanBox: document.getElementById('modalCatatanBox'),
    modalCatatanText: document.getElementById('modalCatatanText'),
    btnCloseModal: document.getElementById('btnCloseModal'),
    btnCloseModalBottom: document.getElementById('btnCloseModalBottom')
  };

  function init() {
    bindEvents();
    if (state.token) {
      loadViewerData(true);
    } else {
      showPinScreen();
    }
  }

  function bindEvents() {
    els.pinForm.addEventListener('submit', handleUnlock);
    els.btnLock.addEventListener('click', handleLock);
    els.btnRefresh.addEventListener('click', function () { loadViewerData(false); });
    if (els.btnDownloadPdf) {
      els.btnDownloadPdf.addEventListener('click', handleDownloadPdf);
    }

    document.querySelectorAll('.nav-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.dataset.tab);
      });
    });

    els.btnJumpDaftar.addEventListener('click', function () {
      switchTab('daftar');
    });

    [
      els.fSearch, els.fLokasi, els.fProgram, els.fKelas,
      els.fKategori, els.fStatus, els.fUrgensi, els.fRating, els.fDateFrom, els.fDateTo
    ].forEach(function (ctrl) {
      ctrl.addEventListener('input', function () { state.page = 1; applyFilters(); });
      ctrl.addEventListener('change', function () { state.page = 1; applyFilters(); });
    });

    els.btnResetFilters.addEventListener('click', resetFilters);
    els.btnToggleFilters.addEventListener('click', function () {
      const open = els.filterBody.classList.contains('hidden');
      setFilterOpen(open);
    });
    if (localStorage.getItem('daficare_filter_open') === '1') {
      setFilterOpen(true);
    }
    els.btnCopyAiSummary.addEventListener('click', copyAiSummary);

    els.pageSizeSelect.addEventListener('change', function () {
      state.pageSize = Number(els.pageSizeSelect.value) || 20;
      state.page = 1;
      renderTable();
    });
    els.btnPrevPage.addEventListener('click', function () {
      if (state.page > 1) { state.page--; renderTable(); }
    });
    els.btnNextPage.addEventListener('click', function () {
      const totalPages = Math.max(1, Math.ceil(state.filtered.length / state.pageSize));
      if (state.page < totalPages) { state.page++; renderTable(); }
    });

    els.btnCloseModal.addEventListener('click', closeModal);
    els.btnCloseModalBottom.addEventListener('click', closeModal);

    document.querySelectorAll('.kw-mode-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.kwMode = btn.dataset.kwMode || 'topic';
        state.kwSelectedKey = '';
        document.querySelectorAll('.kw-mode-btn').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
        renderKeywordAnalysis();
      });
    });
    if (els.kwSentimentSelect) {
      els.kwSentimentSelect.addEventListener('change', function () {
        state.kwSentiment = els.kwSentimentSelect.value || 'all';
        state.kwSelectedKey = '';
        renderKeywordAnalysis();
      });
    }
    if (els.kwLimitSelect) {
      els.kwLimitSelect.addEventListener('change', function () {
        state.kwLimit = Number(els.kwLimitSelect.value) || 12;
        renderKeywordAnalysis();
      });
    }
    if (els.btnKwCloseDetail) {
      els.btnKwCloseDetail.addEventListener('click', function () {
        state.kwSelectedKey = '';
        els.kwDetailBox.classList.add('hidden');
        els.kwChipsRow.querySelectorAll('.kw-chip').forEach(function (c) { c.classList.remove('active'); });
      });
    }

    window.addEventListener('daficare-theme-changed', function () {
      if (!els.summaryView.classList.contains('hidden')) {
        renderCharts();
        renderKeywordAnalysis();
      }
    });
  }

  async function handleUnlock(e) {
    e.preventDefault();
    els.pinAlert.classList.add('hidden');
    els.btnUnlock.disabled = true;
    els.btnUnlock.textContent = 'Memverifikasi...';

    try {
      const res = await API.call('loginViewer', { pin: els.pinInput.value.trim() }, { noAuth: true });
      state.token = res.token;
      localStorage.setItem(VIEWER_TOKEN_KEY, res.token);
      els.pinInput.value = '';
      await loadViewerData(false);
    } catch (err) {
      els.pinAlert.className = 'alert alert-danger';
      els.pinAlert.textContent = err.message || 'PIN tidak valid.';
      els.pinAlert.classList.remove('hidden');
    } finally {
      els.btnUnlock.disabled = false;
      els.btnUnlock.textContent = 'Buka Ringkasan';
    }
  }

  async function handleLock() {
    try {
      if (state.token) {
        await API.call('logout', {}, { token: state.token });
      }
    } catch (e) {}
    state.token = '';
    localStorage.removeItem(VIEWER_TOKEN_KEY);
    showPinScreen();
  }

  function showPinScreen() {
    els.summaryView.classList.add('hidden');
    els.pinView.classList.remove('hidden');
    setTimeout(function () { els.pinInput.focus(); }, 100);
  }

  function showSummaryScreen() {
    els.pinView.classList.add('hidden');
    els.summaryView.classList.remove('hidden');
  }

  function switchTab(tabName) {
    document.querySelectorAll('.nav-tab').forEach(function (t) {
      t.classList.toggle('active', t.dataset.tab === tabName);
    });
    document.getElementById('tab-overview').classList.toggle('hidden', tabName !== 'overview');
    document.getElementById('tab-daftar').classList.toggle('hidden', tabName !== 'daftar');
  }

  async function loadViewerData(isRestore) {
    els.btnRefresh.disabled = true;
    els.btnRefresh.textContent = 'Memuat...';
    try {
      const data = await API.call('getViewerSummary', {}, { token: state.token });
      state.responses = Array.isArray(data.responses) ? data.responses : [];
      state.lastAiSummary = data.lastAiSummary || null;
      showSummaryScreen();
      populateFilters();
      applyFilters();
      if (state.lastAiSummary) {
        renderAiSummary(state.lastAiSummary);
      }
    } catch (err) {
      if (err.code === 'UNAUTHORIZED') {
        state.token = '';
        localStorage.removeItem(VIEWER_TOKEN_KEY);
        showPinScreen();
        if (!isRestore) {
          els.pinAlert.className = 'alert alert-warn';
          els.pinAlert.textContent = 'Sesi ringkasan berakhir. Masukkan PIN kembali.';
          els.pinAlert.classList.remove('hidden');
        }
        return;
      }
      if (isRestore) {
        showPinScreen();
      } else {
        showAlert(err.message || 'Gagal memuat ringkasan.', 'danger');
      }
    } finally {
      els.btnRefresh.disabled = false;
      els.btnRefresh.textContent = '↻ Muat Ulang';
    }
  }

  function populateFilters() {
    fillSelect(els.fLokasi, uniqueSorted(state.responses.map(function (r) { return r.lokasi; })), 'Semua Lokasi');
    fillSelect(els.fProgram, uniqueSorted(state.responses.map(function (r) { return r.program; })), 'Semua Program');
    fillSelect(els.fKelas, uniqueSorted(state.responses.map(function (r) { return r.kelas; })), 'Semua Kelas');
    fillSelect(els.fKategori, uniqueSorted(state.responses.map(function (r) { return r.content; })), 'Semua Kategori');
  }

  function fillSelect(selectEl, items, defaultLabel) {
    const prev = selectEl.value;
    selectEl.innerHTML = '<option value="">' + defaultLabel + '</option>';
    items.forEach(function (val) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = val;
      selectEl.appendChild(opt);
    });
    if (items.indexOf(prev) !== -1) selectEl.value = prev;
  }

  function applyFilters() {
    const q = els.fSearch.value.trim().toLowerCase();
    const lokasi = els.fLokasi.value;
    const program = els.fProgram.value;
    const kelas = els.fKelas.value;
    const kategori = els.fKategori.value;
    const status = els.fStatus.value;
    const urgensi = els.fUrgensi.value;
    const rating = els.fRating.value;
    const dateFrom = els.fDateFrom.value ? new Date(els.fDateFrom.value + 'T00:00:00').getTime() : null;
    const dateTo = els.fDateTo.value ? new Date(els.fDateTo.value + 'T23:59:59').getTime() : null;

    state.filtered = state.responses.filter(function (r) {
      if (lokasi && r.lokasi !== lokasi) return false;
      if (program && r.program !== program) return false;
      if (kelas && r.kelas !== kelas) return false;
      if (kategori && r.content !== kategori) return false;
      if (status && r.status !== status) return false;
      if (urgensi && r.urgensi !== urgensi) return false;

      if (rating) {
        const pct = Number(r.ratingPersen) || 0;
        if (rating === '5' && pct < 90) return false;
        if (rating === '4' && (pct < 70 || pct >= 90)) return false;
        if (rating === '3' && (pct < 50 || pct >= 70)) return false;
        if (rating === 'low' && pct >= 50) return false;
      }

      if (dateFrom || dateTo) {
        const t = new Date(r.dateTime).getTime();
        if (isNaN(t)) return false;
        if (dateFrom && t < dateFrom) return false;
        if (dateTo && t > dateTo) return false;
      }

      if (q) {
        const hay = [r.id, r.nama, r.kritik, r.catatanAdmin, r.content, r.lokasi, r.program, r.kelas].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    els.filterSummaryBadge.textContent = state.filtered.length + ' dari ' + state.responses.length + ' data';
    renderKpis();
    renderKeywordAnalysis();
    renderCharts();
    if (state.lastAiSummary) renderAiSummary(state.lastAiSummary);
    renderPriorityList();
    renderTable();
  }

  function resetFilters() {
    els.fSearch.value = '';
    els.fLokasi.value = '';
    els.fProgram.value = '';
    els.fKelas.value = '';
    els.fKategori.value = '';
    els.fStatus.value = '';
    els.fUrgensi.value = '';
    els.fRating.value = '';
    els.fDateFrom.value = '';
    els.fDateTo.value = '';
    state.page = 1;
    applyFilters();
  }

  function setFilterOpen(isOpen) {
    els.filterBody.classList.toggle('hidden', !isOpen);
    els.filterPanel.classList.toggle('filter-collapsed', !isOpen);
    els.btnToggleFilters.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    els.btnToggleFilters.textContent = isOpen ? '▲ Sembunyikan Filter' : '🔍 Tampilkan Filter ▾';
    try { localStorage.setItem('daficare_filter_open', isOpen ? '1' : '0'); } catch (e) {}
  }

  function renderKpis() {
    const rows = state.filtered;
    const total = rows.length;
    if (!total) {
      els.kpiTotal.textContent = '0';
      els.kpiTotalSub.textContent = 'Tidak ada data sesuai filter';
      els.kpiRating.textContent = '0.0 ★';
      els.kpiRatingSub.textContent = '0% kepuasan';
      els.kpiPending.textContent = '0';
      els.kpiPendingSub.textContent = 'Baru: 0 • Diproses: 0';
      els.kpiDone.textContent = '0';
      els.kpiDoneSub.textContent = '0% selesai';
      renderStatusStrip(0, 0, 0);
      return;
    }

    let sumStars = 0, sumPct = 0, baru = 0, diproses = 0, selesai = 0;
    let webCount = 0, legacyCount = 0, urgentCount = 0;
    let npsCount = 0, promoters = 0, detractors = 0;

    rows.forEach(function (r) {
      sumStars += Number(r.ratingBintang) || 0;
      sumPct += Number(r.ratingPersen) || 0;
      if (r.status === 'Selesai') selesai++;
      else if (r.status === 'Diproses') diproses++;
      else baru++;

      if (r.status !== 'Selesai' && (r.urgensi === 'Darurat' || r.urgensi === 'Segera')) urgentCount++;
      if (r.npsScore !== null && r.npsScore !== undefined && r.npsScore !== '') {
        const nps = Number(r.npsScore);
        if (!isNaN(nps)) {
          npsCount++;
          if (nps >= 9) promoters++;
          else if (nps <= 6) detractors++;
        }
      }
      if (r.source === 'WebForm') webCount++;
      else legacyCount++;
    });

    const avgStars = (sumStars / total).toFixed(2);
    const avgPct = Math.round(sumPct / total);
    const donePct = Math.round((selesai / total) * 100);
    const npsText = npsCount > 0 ? (' • NPS: ' + Math.round(((promoters - detractors) / npsCount) * 100)) : '';

    els.kpiTotal.textContent = String(total);
    els.kpiTotalSub.textContent = 'WebForm: ' + webCount + ' • AppSheet/Excel: ' + legacyCount;
    els.kpiRating.textContent = avgStars + ' ★';
    els.kpiRatingSub.textContent = avgPct + '% kepuasan' + npsText;
    els.kpiPending.textContent = String(baru + diproses);
    els.kpiPendingSub.textContent = 'Baru: ' + baru + ' • Diproses: ' + diproses + (urgentCount ? (' • Mendesak/Segera: ' + urgentCount) : '');
    els.kpiDone.textContent = String(selesai);
    els.kpiDoneSub.textContent = donePct + '% tingkat penyelesaian';
    renderStatusStrip(baru, diproses, selesai);
  }

  function renderStatusStrip(baru, diproses, selesai) {
    if (!els.statusProgressBar || !els.statusProgressLegend) return;
    const total = baru + diproses + selesai;
    const pct = function (n) { return total > 0 ? Math.round((n / total) * 100) : 0; };
    const pBaru = pct(baru);
    const pDiproses = pct(diproses);
    const pSelesai = pct(selesai);

    els.statusProgressBar.innerHTML = total === 0
      ? ''
      : ('<div class="status-seg status-seg-baru" style="width:' + pBaru + '%;" title="Baru: ' + baru + ' (' + pBaru + '%)"></div>' +
         '<div class="status-seg status-seg-diproses" style="width:' + pDiproses + '%;" title="Diproses: ' + diproses + ' (' + pDiproses + '%)"></div>' +
         '<div class="status-seg status-seg-selesai" style="width:' + pSelesai + '%;" title="Selesai: ' + selesai + ' (' + pSelesai + '%)"></div>');

    els.statusProgressLegend.innerHTML =
      '<span><i style="background:#2563EB;"></i>Baru: <strong>' + baru + '</strong> (' + pBaru + '%)</span>' +
      '<span><i style="background:#D97706;"></i>Diproses: <strong>' + diproses + '</strong> (' + pDiproses + '%)</span>' +
      '<span><i style="background:#059669;"></i>Selesai: <strong>' + selesai + '</strong> (' + pSelesai + '%)</span>';
  }

  function renderKeywordAnalysis() {
    if (!Analytics || !els.kwChartWrap) return;
    const res = Analytics.analyzeKeywords(state.filtered, {
      mode: state.kwMode,
      limit: state.kwLimit,
      sentimentFilter: state.kwSentiment
    });
    state.kwResult = res;

    const modeDesc = state.kwMode === 'ngram'
      ? 'Frasa 2–3 kata murni dari teks asli'
      : (state.kwMode === 'word' ? 'Kata tunggal bermakna (tanpa kata sambung)' : 'Kluster topik deskriptif ramah baca pimpinan');

    els.kwMetaLine.textContent = modeDesc + ' • Dianalisis: ' + res.analyzedRows + ' dari ' + res.totalRows + ' masukan terfilter';

    const st = res.sentimentTotals;
    els.kwSentimentSummary.innerHTML =
      '<span class="badge badge-darurat">Keluhan: ' + st.keluhan + '</span>' +
      '<span class="badge badge-diproses">Saran: ' + st.saran + '</span>' +
      (st.campuran ? '<span class="badge badge-segera">Campuran: ' + st.campuran + '</span>' : '') +
      '<span class="badge badge-selesai">Apresiasi: ' + st.apresiasi + '</span>';

    if (!res.items.length) {
      if (state.charts.chartKeywords) {
        state.charts.chartKeywords.destroy();
        delete state.charts.chartKeywords;
      }
      els.kwChartWrap.classList.add('hidden');
      els.kwEmptyMsg.classList.remove('hidden');
      els.kwChipsRow.innerHTML = '';
      els.kwDetailBox.classList.add('hidden');
      return;
    }

    els.kwChartWrap.classList.remove('hidden');
    els.kwEmptyMsg.classList.add('hidden');

    const rowHeight = state.kwMode === 'topic' ? 46 : 34;
    const dynamicHeight = Math.max(260, res.items.length * rowHeight + 56);
    els.kwChartWrap.style.height = dynamicHeight + 'px';

    const isDark = document.documentElement.classList.contains('dark');
    const tickColor = isDark ? '#CBD5E1' : '#334155';
    const gridColor = isDark ? 'rgba(51, 65, 85, 0.55)' : 'rgba(226, 232, 240, 0.85)';

    const items = res.items;
    if (typeof Chart !== 'undefined') {
      upsertChart('chartKeywords', {
        type: 'bar',
        data: {
          labels: items.map(function (it) {
            return Analytics.wrapChartLabel(it.label, 42);
          }),
          datasets: [{
            label: 'Jumlah Masukan',
            data: items.map(function (it) { return it.ticketCount; }),
            backgroundColor: items.map(function (it) { return Analytics.sentimentColor(it.sentiment, isDark); }),
            borderRadius: 6,
            maxBarThickness: 26
          }]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          onClick: function (evt, elements) {
            if (elements && elements.length > 0) {
              const idx = elements[0].index;
              if (items[idx]) openKeywordDetail(items[idx]);
            }
          },
          onHover: function (evt, elements) {
            if (evt && evt.native && evt.native.target) {
              evt.native.target.style.cursor = elements && elements.length ? 'pointer' : 'default';
            }
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                title: function (ctxs) {
                  const idx = ctxs[0].dataIndex;
                  return items[idx] ? items[idx].label : '';
                },
                label: function (ctx) {
                  const it = items[ctx.dataIndex];
                  return ' ' + it.ticketCount + ' masukan (' + it.percent + '% dari data teranalisis)';
                },
                afterLabel: function (ctx) {
                  const it = items[ctx.dataIndex];
                  const parts = [' Jenis dominan: ' + it.sentiment];
                  if (it.avgRatingPct > 0) parts.push(' Rata-rata rating: ' + it.avgRatingPct + '% (' + it.avgRatingStars + '★)');
                  if (it.occurrenceCount > it.ticketCount) parts.push(' Total penyebutan: ' + it.occurrenceCount + 'x');
                  parts.push(' Klik untuk lihat kutipan');
                  return parts;
                }
              }
            }
          },
          scales: {
            x: {
              beginAtZero: true,
              ticks: { precision: 0, color: tickColor },
              grid: { color: gridColor },
              title: { display: true, text: 'Jumlah Masukan Unik', color: tickColor, font: { size: 11, weight: '600' } }
            },
            y: {
              ticks: { color: tickColor, font: { size: 12, weight: '600' }, autoSkip: false },
              grid: { display: false }
            }
          }
        }
      });
    }

    els.kwChipsRow.innerHTML = '';
    items.forEach(function (it) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'kw-chip' + (state.kwSelectedKey === it.key ? ' active' : '');
      btn.dataset.kwKey = it.key;
      const dotColor = Analytics.sentimentColor(it.sentiment, isDark);
      btn.innerHTML =
        '<span class="kw-chip-dot" style="background:' + dotColor + ';"></span>' +
        '<span>' + escapeHtml(it.label) + '</span>' +
        '<span class="kw-chip-count">' + it.ticketCount + '</span>';
      btn.addEventListener('click', function () {
        openKeywordDetail(it);
      });
      els.kwChipsRow.appendChild(btn);
    });

    if (state.kwSelectedKey) {
      const stillExists = items.find(function (it) { return it.key === state.kwSelectedKey; });
      if (stillExists) openKeywordDetail(stillExists);
      else {
        state.kwSelectedKey = '';
        els.kwDetailBox.classList.add('hidden');
      }
    }
  }

  function openKeywordDetail(item) {
    if (!item || !els.kwDetailBox) return;
    state.kwSelectedKey = item.key;
    els.kwChipsRow.querySelectorAll('.kw-chip').forEach(function (c) {
      c.classList.toggle('active', c.dataset.kwKey === item.key);
    });

    els.kwDetailTitle.textContent = item.label + ' (' + item.ticketCount + ' masukan)';
    els.kwDetailMeta.textContent =
      'Jenis dominan: ' + item.sentiment +
      ' • Keluhan: ' + (item.sentimentCounts.keluhan || 0) +
      ', Saran: ' + (item.sentimentCounts.saran || 0) +
      ', Campuran: ' + (item.sentimentCounts.campuran || 0) +
      ', Apresiasi: ' + (item.sentimentCounts.apresiasi || 0) +
      (item.avgRatingPct > 0 ? (' • Rata-rata rating: ' + item.avgRatingPct + '%') : '');

    els.kwDetailList.innerHTML = '';
    const byId = {};
    state.filtered.forEach(function (r) { byId[r.id] = r; });

    item.tickets.forEach(function (entry) {
      const ticket = byId[entry.id];
      if (!ticket) return;
      const rowEl = document.createElement('div');
      rowEl.className = 'kw-detail-item';
      const highlighted = Analytics.highlightText(entry.snippet || ticket.kritik, entry.matchTerms);
      rowEl.innerHTML =
        '<div style="flex:1; min-width:0;">' +
          '<div class="kw-detail-text">' + highlighted + '</div>' +
          '<div class="kw-detail-sub">' +
            formatDateShort(ticket.dateTime) +
            ' • ' + escapeHtml(ticket.lokasi) + ' • ' + escapeHtml(ticket.program) +
            ' • Kls ' + escapeHtml(ticket.kelas) + ' • ' + escapeHtml(ticket.content) +
            ' • ★ ' + ticket.ratingBintang + ' (' + ticket.ratingPersen + '%)' +
          '</div>' +
        '</div>' +
        '<button type="button" class="btn btn-secondary btn-sm">Lihat</button>';
      rowEl.querySelector('button').addEventListener('click', function () {
        openModal(ticket);
      });
      els.kwDetailList.appendChild(rowEl);
    });

    els.kwDetailBox.classList.remove('hidden');
  }

  function renderCharts() {
    if (typeof Chart === 'undefined') return;
    const rows = state.filtered;
    const isDark = document.documentElement.classList.contains('dark');
    const tickColor = isDark ? '#CBD5E1' : '#475569';
    const gridColor = isDark ? 'rgba(51, 65, 85, 0.55)' : 'rgba(226, 232, 240, 0.85)';

    // 1. Kategori
    const catMap = {};
    rows.forEach(function (r) {
      const k = r.content || 'Lainnya';
      if (!catMap[k]) catMap[k] = { count: 0, pctSum: 0 };
      catMap[k].count++;
      catMap[k].pctSum += Number(r.ratingPersen) || 0;
    });
    const catEntries = Object.keys(catMap).map(function (k) {
      return { label: k, count: catMap[k].count, avgPct: Math.round(catMap[k].pctSum / catMap[k].count) };
    }).sort(function (a, b) { return b.count - a.count; });

    upsertChart('chartKategori', {
      type: 'bar',
      data: {
        labels: catEntries.map(function (e) { return e.label; }),
        datasets: [{ label: 'Jumlah Masukan', data: catEntries.map(function (e) { return e.count; }), backgroundColor: '#DC2626', borderRadius: 6 }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { afterLabel: function (ctx) { return 'Rata-rata kepuasan: ' + catEntries[ctx.dataIndex].avgPct + '%'; } } }
        },
        scales: {
          x: { beginAtZero: true, ticks: { precision: 0, color: tickColor }, grid: { color: gridColor } },
          y: { ticks: { color: tickColor }, grid: { display: false } }
        }
      }
    });

    // 2. Trend
    const monthMap = {};
    rows.forEach(function (r) {
      const d = new Date(r.dateTime);
      if (isNaN(d.getTime())) return;
      const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      if (!monthMap[key]) monthMap[key] = { count: 0, pctSum: 0 };
      monthMap[key].count++;
      monthMap[key].pctSum += Number(r.ratingPersen) || 0;
    });
    const monthKeys = Object.keys(monthMap).sort();
    upsertChart('chartTrend', {
      type: 'bar',
      data: {
        labels: monthKeys,
        datasets: [
          { label: 'Jumlah Masukan', data: monthKeys.map(function (k) { return monthMap[k].count; }), backgroundColor: 'rgba(220, 38, 38, 0.82)', borderRadius: 6, yAxisID: 'y' },
          { type: 'line', label: 'Kepuasan (%)', data: monthKeys.map(function (k) { return Math.round(monthMap[k].pctSum / monthMap[k].count); }), borderColor: '#D97706', backgroundColor: '#D97706', tension: 0.3, yAxisID: 'y1' }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: tickColor } } },
        scales: {
          x: { ticks: { color: tickColor }, grid: { display: false } },
          y: { beginAtZero: true, position: 'left', ticks: { precision: 0, color: tickColor }, grid: { color: gridColor } },
          y1: { min: 0, max: 100, position: 'right', ticks: { color: tickColor }, grid: { drawOnChartArea: false } }
        }
      }
    });

    // 3. Lokasi x Program
    const lokList = uniqueSorted(rows.map(function (r) { return r.lokasi; }));
    const progList = uniqueSorted(rows.map(function (r) { return r.program; }));
    const palette = ['#DC2626', '#E11D48', '#D97706', '#475569'];
    upsertChart('chartLokasiProgram', {
      type: 'bar',
      data: {
        labels: lokList,
        datasets: progList.map(function (prog, idx) {
          return {
            label: prog,
            data: lokList.map(function (lok) {
              return rows.filter(function (r) { return r.lokasi === lok && r.program === prog; }).length;
            }),
            backgroundColor: palette[idx % palette.length],
            borderRadius: 6
          };
        })
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: tickColor } } },
        scales: {
          x: { ticks: { color: tickColor }, grid: { display: false } },
          y: { beginAtZero: true, ticks: { precision: 0, color: tickColor }, grid: { color: gridColor } }
        }
      }
    });

    // 4. Rating
    const buckets = [0, 0, 0, 0, 0];
    rows.forEach(function (r) {
      const rawStar = Number(r.ratingBintang);
      if (!Number.isFinite(rawStar) || rawStar <= 0) return;
      const s = Math.max(1, Math.min(5, Math.round(rawStar)));
      buckets[s - 1]++;
    });
    upsertChart('chartRating', {
      type: 'doughnut',
      data: {
        labels: ['5 ★ (90-100%)', '4 ★ (70-89%)', '3 ★ (50-69%)', '2 ★ (30-49%)', '1 ★ (<30%)'],
        datasets: [{ data: [buckets[4], buckets[3], buckets[2], buckets[1], buckets[0]], backgroundColor: ['#059669', '#34D399', '#F59E0B', '#E11D48', '#DC2626'], borderWidth: 0 }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { color: tickColor } } } }
    });

    // 5. Urgensi
    const urgLevels = [
      { key: 'Darurat', label: 'Mendesak / Darurat', color: '#DC2626' },
      { key: 'Segera', label: 'Segera', color: '#D97706' },
      { key: 'Biasa', label: 'Biasa', color: '#059669' },
      { key: '', label: 'Data Lama (AppSheet)', color: '#94A3B8' }
    ];
    upsertChart('chartUrgensi', {
      type: 'bar',
      data: {
        labels: urgLevels.map(function (u) { return u.label; }),
        datasets: [{ label: 'Jumlah', data: urgLevels.map(function (u) { return rows.filter(function (r) { return (r.urgensi || '') === u.key; }).length; }), backgroundColor: urgLevels.map(function (u) { return u.color; }), borderRadius: 6 }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: tickColor }, grid: { display: false } },
          y: { beginAtZero: true, ticks: { precision: 0, color: tickColor }, grid: { color: gridColor } }
        }
      }
    });

    // 6. NPS
    let npsProm = 0, npsPass = 0, npsDet = 0;
    rows.forEach(function (r) {
      if (r.npsScore === null || r.npsScore === undefined || r.npsScore === '') return;
      const v = Number(r.npsScore);
      if (isNaN(v)) return;
      if (v >= 9) npsProm++;
      else if (v >= 7) npsPass++;
      else npsDet++;
    });
    const npsTotal = npsProm + npsPass + npsDet;
    upsertChart('chartNps', {
      type: 'doughnut',
      data: {
        labels: npsTotal > 0 ? ['Promoter (9–10)', 'Passive (7–8)', 'Detractor (0–6)'] : ['Belum Ada Data NPS'],
        datasets: [{ data: npsTotal > 0 ? [npsProm, npsPass, npsDet] : [1], backgroundColor: npsTotal > 0 ? ['#059669', '#F59E0B', '#DC2626'] : ['#CBD5E1'], borderWidth: 0 }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { color: tickColor } } } }
    });
  }

  function upsertChart(canvasId, config) {
    if (state.charts[canvasId]) state.charts[canvasId].destroy();
    const ctx = document.getElementById(canvasId).getContext('2d');
    state.charts[canvasId] = new Chart(ctx, config);
  }

  function buildActiveFilterLabel() {
    const parts = [];
    if (els.fSearch.value.trim()) parts.push('Cari: "' + els.fSearch.value.trim() + '"');
    if (els.fLokasi.value) parts.push('Lokasi: ' + els.fLokasi.value);
    if (els.fProgram.value) parts.push('Program: ' + els.fProgram.value);
    if (els.fKelas.value) parts.push('Kelas: ' + els.fKelas.value);
    if (els.fKategori.value) parts.push('Kategori: ' + els.fKategori.value);
    if (els.fStatus.value) parts.push('Status: ' + els.fStatus.value);
    if (els.fUrgensi.value) parts.push('Urgensi: ' + els.fUrgensi.value);
    if (els.fRating.value) parts.push('Rating: ' + els.fRating.options[els.fRating.selectedIndex].text);
    if (els.fDateFrom.value || els.fDateTo.value) {
      parts.push('Tanggal: ' + (els.fDateFrom.value || '…') + ' s.d. ' + (els.fDateTo.value || '…'));
    }
    return parts.length ? parts.join(' • ') : 'Semua data';
  }

  function renderAiSummary(result) {
    state.lastAiSummary = result;
    const sum = result.summary || {};
    const clusters = Array.isArray(sum.klusterTopik) ? sum.klusterTopik : [];
    const aiKeywords = Array.isArray(sum.keywordPopuler) ? sum.keywordPopuler : [];
    const positives = Array.isArray(sum.sorotanPositif) ? sum.sorotanPositif : [];
    const priorities = Array.isArray(sum.prioritasTindakLanjut) ? sum.prioritasTindakLanjut : [];

    const savedFilter = String(result.filterLabel || 'Semua data');
    const currentFilter = buildActiveFilterLabel();
    const mismatchNote = savedFilter !== currentFilter
      ? ' <span class="ai-filter-warn">(berbeda dengan filter aktif saat ini)</span>'
      : '';

    els.aiMetaLine.innerHTML =
      'Dianalisis: ' + (result.analyzedCount || 0) + ' masukan (' + escapeHtml(savedFilter) +
      ') • ' + formatDateId(result.generatedAt) + mismatchNote;
    els.btnCopyAiSummary.classList.remove('hidden');

    let html = '<div class="ai-exec-box"><strong>Ringkasan Eksekutif:</strong><br/>' + escapeHtml(sum.ringkasanEksekutif || '-') + '</div>';

    if (aiKeywords.length) {
      html += '<div class="ai-kw-strip"><span class="ai-kw-label">Keyword Populer AI:</span>';
      aiKeywords.forEach(function (kw) {
        html += '<span class="kw-chip" style="cursor:default;">' +
          escapeHtml(kw.keyword || '-') +
          ' <span class="kw-chip-count">' + (kw.jumlah || 0) + '</span></span>';
      });
      html += '</div>';
    }

    if (clusters.length) {
      html += '<div class="ai-clusters-grid">';
      clusters.forEach(function (c) {
        const ids = Array.isArray(c.contohId) ? c.contohId : [];
        const chipsHtml = ids.map(function (id, idx) {
          const clean = String(id).replace(/^#/, '').trim();
          return '<button type="button" class="ai-id-chip" data-ticket-id="' + escapeHtml(clean) + '">Contoh ' + (idx + 1) + '</button>';
        }).join('');

        html +=
          '<div class="ai-cluster-card">' +
            '<div class="ai-cluster-head">' +
              '<span class="ai-cluster-title">' + escapeHtml(c.topik || 'Topik') + ' (' + (c.jumlah || 0) + ')</span>' +
              sentimentBadgeHtml(c.sentimen) +
            '</div>' +
            '<div style="font-size:13.5px; color:var(--text-muted); line-height:1.5;">' + escapeHtml(c.ringkasan || '') + '</div>' +
            (c.rekomendasiAksi ? '<div class="ai-cluster-action"><strong>Rekomendasi:</strong> ' + escapeHtml(c.rekomendasiAksi) + '</div>' : '') +
            (chipsHtml ? '<div class="ai-id-chips">' + chipsHtml + '</div>' : '') +
          '</div>';
      });
      html += '</div>';
    }

    html += '<div class="ai-highlights-grid">';
    html += '<div class="ai-list-card"><h4>🌟 Sorotan Apresiasi Wali Santri</h4><ul>' +
      (positives.length ? positives.map(function (p) { return '<li>' + escapeHtml(p) + '</li>'; }).join('') : '<li>-</li>') +
      '</ul></div>';
    html += '<div class="ai-list-card"><h4>🎯 Prioritas Tindak Lanjut</h4><ul>' +
      (priorities.length ? priorities.map(function (p) { return '<li>' + escapeHtml(p) + '</li>'; }).join('') : '<li>-</li>') +
      '</ul></div>';
    html += '</div>';

    els.aiSummaryBody.innerHTML = html;
    els.aiSummaryBody.querySelectorAll('[data-ticket-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const tid = btn.dataset.ticketId;
        const found = state.responses.find(function (r) { return r.id === tid; });
        if (found) openModal(found);
      });
    });
  }

  function copyAiSummary() {
    if (!state.lastAiSummary) return;
    const r = state.lastAiSummary;
    const s = r.summary || {};
    const lines = [
      '*RANGKUMAN MASUKAN WALI SANTRI — DAFIcare*',
      'Filter: ' + (r.filterLabel || 'Semua data') + ' (' + (r.analyzedCount || 0) + ' data)',
      'Waktu: ' + formatDateId(r.generatedAt),
      '',
      '*Ringkasan Eksekutif:*',
      s.ringkasanEksekutif || '-',
      '',
      '*Kluster Topik Utama:*'
    ];
    (s.klusterTopik || []).forEach(function (c, i) {
      lines.push((i + 1) + '. ' + c.topik + ' (' + (c.jumlah || 0) + ' | ' + (c.sentimen || '-') + ')');
      lines.push('   - Temuan: ' + (c.ringkasan || '-'));
      if (c.rekomendasiAksi) lines.push('   - Aksi: ' + c.rekomendasiAksi);
    });
    if ((s.keywordPopuler || []).length) {
      lines.push('', '*Keyword Populer AI:*');
      lines.push(s.keywordPopuler.map(function (k) { return '- ' + k.keyword + ' (' + (k.jumlah || 0) + ')'; }).join('\n'));
    }
    if ((s.prioritasTindakLanjut || []).length) {
      lines.push('', '*Prioritas Tindak Lanjut:*');
      s.prioritasTindakLanjut.forEach(function (p) { lines.push('- ' + p); });
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lines.join('\n'));
      showAlert('Laporan rangkuman disalin ke clipboard.', 'success');
    }
  }

  function renderPriorityList() {
    const urgRank = function (u) { return u === 'Darurat' ? 0 : (u === 'Segera' ? 1 : (u === 'Biasa' ? 2 : 3)); };
    const pending = state.filtered
      .filter(function (r) { return r.status !== 'Selesai'; })
      .slice()
      .sort(function (a, b) {
        const ua = urgRank(a.urgensi), ub = urgRank(b.urgensi);
        if (ua !== ub) return ua - ub;
        if (a.ratingPersen !== b.ratingPersen) return a.ratingPersen - b.ratingPersen;
        return new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime();
      })
      .slice(0, 5);

    if (!pending.length) {
      els.priorityList.innerHTML = '<div style="font-size:13.5px; color:var(--text-subtle);">Tidak ada masukan yang menunggu tindak lanjut.</div>';
      return;
    }

    els.priorityList.innerHTML = '';
    pending.forEach(function (r) {
      const card = document.createElement('div');
      card.className = 'priority-item';
      card.innerHTML =
        '<div class="priority-main">' +
          '<div class="priority-badges">' +
            statusBadgeHtml(r.status) +
            urgencyBadgeHtml(r.urgensi) +
            '<span class="badge badge-cat">' + escapeHtml(r.content) + '</span>' +
            '<span class="priority-context">' + escapeHtml(r.lokasi) + ' • ' + escapeHtml(r.program) + ' • Kelas ' + escapeHtml(r.kelas) + '</span>' +
            '<span class="stars-inline" style="font-size:12.5px;">★ ' + r.ratingBintang + ' (' + r.ratingPersen + '%)</span>' +
          '</div>' +
          '<div class="priority-text">' + escapeHtml(truncate(r.kritik, 200)) + '</div>' +
          '<div class="priority-meta">' + formatDateId(r.dateTime) + ' • ' + escapeHtml(r.nama || 'Anonim') + '</div>' +
        '</div>' +
        '<button type="button" class="btn btn-secondary btn-sm">Lihat</button>';
      card.querySelector('button').addEventListener('click', function () { openModal(r); });
      els.priorityList.appendChild(card);
    });
  }

  function renderTable() {
    const total = state.filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;

    const start = (state.page - 1) * state.pageSize;
    const rows = state.filtered.slice(start, start + state.pageSize);
    els.tableBody.innerHTML = '';

    if (!rows.length) {
      els.tableBody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:28px; color:var(--text-subtle);">Tidak ada data sesuai filter.</td></tr>';
    } else {
      rows.forEach(function (r) {
        const tr = document.createElement('tr');
        const hasPhoto = Boolean(r.imageUrl || r.imageFileId);
        tr.innerHTML =
          '<td style="white-space:nowrap;">' +
            '<strong style="display:block;">' + formatDateShort(r.dateTime) + '</strong>' +
          '</td>' +
          '<td>' +
            '<strong style="display:block;">' + escapeHtml(r.nama || 'Anonim') + '</strong>' +
            '<span style="font-size:12px; color:var(--text-subtle);">' + escapeHtml(r.lokasi) + ' • ' + escapeHtml(r.program) + ' • Kls ' + escapeHtml(r.kelas) + '</span>' +
          '</td>' +
          '<td>' +
            '<span class="badge badge-cat">' + escapeHtml(r.content) + '</span>' +
            (urgencyBadgeHtml(r.urgensi) ? '<div style="margin-top:4px;">' + urgencyBadgeHtml(r.urgensi) + '</div>' : '') +
          '</td>' +
          '<td class="kritik-cell">' +
            escapeHtml(truncate(r.kritik, 160)) +
            (hasPhoto ? ' <span title="Ada lampiran foto" style="font-size:12px;">📷</span>' : '') +
            (r.catatanAdmin ? '<div style="margin-top:4px; font-size:12px; color:var(--primary);"><em>Tindak lanjut: ' + escapeHtml(truncate(r.catatanAdmin, 90)) + '</em></div>' : '') +
          '</td>' +
          '<td><span class="stars-inline">★ ' + r.ratingBintang + '</span><div style="font-size:11.5px; color:var(--text-subtle);">' + r.ratingPersen + '%</div></td>' +
          '<td>' + statusBadgeHtml(r.status) + '</td>' +
          '<td><button type="button" class="btn btn-secondary btn-sm btn-detail">Lihat</button></td>';

        tr.querySelector('.btn-detail').addEventListener('click', function () { openModal(r); });
        els.tableBody.appendChild(tr);
      });
    }

    const startIdx = total === 0 ? 0 : start + 1;
    const endIdx = Math.min(total, state.page * state.pageSize);
    els.pageInfo.textContent = 'Menampilkan ' + startIdx + ' - ' + endIdx + ' dari ' + total + ' data (Hal ' + state.page + '/' + totalPages + ')';
    els.btnPrevPage.disabled = state.page <= 1;
    els.btnNextPage.disabled = state.page >= totalPages;
  }

  function openModal(ticket) {
    els.modalTitle.textContent = ticket.content || 'Masukan Wali Santri';
    const npsText = (ticket.npsScore !== null && ticket.npsScore !== undefined && ticket.npsScore !== '')
      ? (' • NPS ' + ticket.npsScore + '/10') : '';

    els.modalMeta.innerHTML =
      '<div><span>Tanggal</span><strong>' + formatDateId(ticket.dateTime) + '</strong></div>' +
      '<div><span>Pengirim</span><strong>' + escapeHtml(ticket.nama || 'Anonim') + '</strong></div>' +
      '<div><span>Rating &amp; NPS</span><strong>★ ' + ticket.ratingBintang + ' (' + ticket.ratingPersen + '%)' + npsText + '</strong></div>' +
      '<div><span>Lokasi</span><strong>' + escapeHtml(ticket.lokasi) + '</strong></div>' +
      '<div><span>Program &amp; Kelas</span><strong>' + escapeHtml(ticket.program) + ' • ' + escapeHtml(ticket.kelas) + '</strong></div>' +
      '<div><span>Status &amp; Urgensi</span><strong>' + escapeHtml(ticket.status) + (ticket.urgensi ? ' • ' + escapeHtml(ticket.urgensi) : '') + '</strong></div>';

    els.modalKritik.textContent = ticket.kritik || '-';

    if (ticket.imageFileId) {
      const thumbUrl = 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(ticket.imageFileId) + '&sz=w1000';
      const viewUrl = ticket.imageUrl || ('https://drive.google.com/file/d/' + encodeURIComponent(ticket.imageFileId) + '/view');
      els.modalImageBox.classList.remove('hidden');
      els.modalImageBox.innerHTML =
        '<div style="font-size:12.5px; font-weight:700; color:var(--text-subtle); margin-bottom:6px;">LAMPIRAN FOTO</div>' +
        '<img src="' + thumbUrl + '" alt="Lampiran foto" />' +
        '<a href="' + escapeHtml(viewUrl) + '" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">Buka Foto ↗</a>';
    } else {
      els.modalImageBox.classList.add('hidden');
      els.modalImageBox.innerHTML = '';
    }

    if (ticket.catatanAdmin) {
      els.modalCatatanBox.classList.remove('hidden');
      els.modalCatatanText.textContent = ticket.catatanAdmin;
    } else {
      els.modalCatatanBox.classList.add('hidden');
      els.modalCatatanText.textContent = '';
    }

    els.ticketModal.classList.remove('hidden');
  }

  async function handleDownloadPdf() {
    const Pdf = window.DAFIcarePdfReport;
    if (!Pdf) {
      showAlert('Modul laporan PDF belum termuat.', 'danger');
      return;
    }
    if (!state.filtered.length) {
      showAlert('Tidak ada data sesuai filter untuk diunduh sebagai PDF.', 'warn');
      return;
    }

    els.btnDownloadPdf.disabled = true;
    const origText = els.btnDownloadPdf.textContent;
    els.btnDownloadPdf.textContent = '⏳ Membuat PDF...';

    try {
      const res = await Pdf.downloadSummaryPdf({
        title: 'Laporan Ringkasan Eksekutif',
        filenamePrefix: 'DAFIcare_Ringkasan',
        responses: state.responses,
        filtered: state.filtered,
        filterLabel: buildActiveFilterLabel(),
        kwMode: state.kwMode,
        kwSentiment: state.kwSentiment,
        kwLimit: state.kwLimit,
        aiSummary: state.lastAiSummary
      });
      showAlert('PDF berhasil diunduh: ' + res.filename + ' (' + res.pages + ' halaman).', 'success');
    } catch (err) {
      showAlert(err.message || 'Gagal membuat laporan PDF.', 'danger');
    } finally {
      els.btnDownloadPdf.disabled = false;
      els.btnDownloadPdf.textContent = origText;
    }
  }

  function closeModal() {
    els.ticketModal.classList.add('hidden');
  }

  function sentimentBadgeHtml(sentimen) {
    const s = String(sentimen || '').toLowerCase();
    if (s.indexOf('apresiasi') !== -1) return '<span class="badge badge-selesai">' + escapeHtml(sentimen) + '</span>';
    if (s.indexOf('keluhan') !== -1) return '<span class="badge badge-darurat">' + escapeHtml(sentimen) + '</span>';
    if (s.indexOf('saran') !== -1) return '<span class="badge badge-diproses">' + escapeHtml(sentimen) + '</span>';
    return '<span class="badge badge-cat">' + escapeHtml(sentimen || 'Campuran') + '</span>';
  }

  function urgencyBadgeHtml(urg) {
    if (urg === 'Darurat') return '<span class="badge badge-darurat">🔴 Mendesak</span>';
    if (urg === 'Segera') return '<span class="badge badge-segera">🟡 Segera</span>';
    return '';
  }

  function statusBadgeHtml(status) {
    if (status === 'Selesai') return '<span class="badge badge-selesai">● Selesai</span>';
    if (status === 'Diproses') return '<span class="badge badge-diproses">● Diproses</span>';
    return '<span class="badge badge-baru">● Baru</span>';
  }

  function uniqueSorted(arr) { return Array.from(new Set(arr.filter(Boolean))).sort(); }
  function formatDateId(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) +
      ' ' + d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  }
  function formatDateShort(iso) {
    const d = new Date(iso);
    return isNaN(d.getTime()) ? '-' : d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  function truncate(str, max) {
    const s = String(str || '');
    return s.length > max ? s.slice(0, max) + '…' : s;
  }
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function showAlert(msg, type) {
    els.globalAlert.className = 'alert alert-' + (type || 'success');
    els.globalAlert.textContent = msg;
    els.globalAlert.classList.remove('hidden');
    setTimeout(function () { els.globalAlert.classList.add('hidden'); }, 5000);
  }

  init();
})();
