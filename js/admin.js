(function () {
  'use strict';

  const API = window.DAFIcareAPI;
  const Analytics = window.DAFIcareAnalytics;

  const state = {
    user: null,
    responses: [],
    filtered: [],
    selectedIds: new Set(),
    page: 1,
    pageSize: 20,
    activeTab: 'overview',
    activeTicket: null,
    pendingImportRows: [],
    charts: {},
    kwMode: 'topic',
    kwSentiment: 'all',
    kwLimit: 12,
    kwResult: null,
    kwSelectedKey: ''
  };

  const els = {
    loginView: document.getElementById('loginView'),
    appView: document.getElementById('appView'),
    loginForm: document.getElementById('loginForm'),
    loginUsername: document.getElementById('loginUsername'),
    loginPassword: document.getElementById('loginPassword'),
    loginAlert: document.getElementById('loginAlert'),
    btnLogin: document.getElementById('btnLogin'),
    userBadge: document.getElementById('userBadge'),
    btnRefresh: document.getElementById('btnRefresh'),
    btnLogout: document.getElementById('btnLogout'),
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
    fFollowup: document.getElementById('fFollowup'),
    fRating: document.getElementById('fRating'),
    fDateFrom: document.getElementById('fDateFrom'),
    fDateTo: document.getElementById('fDateTo'),
    fSource: document.getElementById('fSource'),
    btnResetFilters: document.getElementById('btnResetFilters'),
    btnExportPdf: document.getElementById('btnExportPdf'),
    btnExportExcel: document.getElementById('btnExportExcel'),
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
    priorityList: document.getElementById('priorityList'),
    btnJumpDb: document.getElementById('btnJumpDb'),
    bulkBar: document.getElementById('bulkBar'),
    bulkCountLabel: document.getElementById('bulkCountLabel'),
    checkAllRows: document.getElementById('checkAllRows'),
    tableBody: document.getElementById('tableBody'),
    pageSizeSelect: document.getElementById('pageSizeSelect'),
    pageInfo: document.getElementById('pageInfo'),
    btnPrevPage: document.getElementById('btnPrevPage'),
    btnNextPage: document.getElementById('btnNextPage'),
    importExcelInput: document.getElementById('importExcelInput'),
    importPreviewBox: document.getElementById('importPreviewBox'),
    btnRunImport: document.getElementById('btnRunImport'),
    btnCopyPublicLink: document.getElementById('btnCopyPublicLink'),
    oldPassInput: document.getElementById('oldPassInput'),
    newPassInput: document.getElementById('newPassInput'),
    btnChangePass: document.getElementById('btnChangePass'),
    usersPanel: document.getElementById('usersPanel'),
    uUsername: document.getElementById('uUsername'),
    uNama: document.getElementById('uNama'),
    uRole: document.getElementById('uRole'),
    uPassword: document.getElementById('uPassword'),
    btnSaveUser: document.getElementById('btnSaveUser'),
    usersTableBody: document.getElementById('usersTableBody'),
    ticketModal: document.getElementById('ticketModal'),
    modalTitle: document.getElementById('modalTitle'),
    modalMeta: document.getElementById('modalMeta'),
    modalKritik: document.getElementById('modalKritik'),
    modalImageBox: document.getElementById('modalImageBox'),
    modalStatus: document.getElementById('modalStatus'),
    modalCatatan: document.getElementById('modalCatatan'),
    btnDeleteTicket: document.getElementById('btnDeleteTicket'),
    modalWaBtn: document.getElementById('modalWaBtn'),
    btnSaveTicket: document.getElementById('btnSaveTicket'),
    btnCloseModal: document.getElementById('btnCloseModal'),
    btnCancelModal: document.getElementById('btnCancelModal'),
    aiMetaLine: document.getElementById('aiMetaLine'),
    aiSummaryBody: document.getElementById('aiSummaryBody'),
    btnRunAiSummary: document.getElementById('btnRunAiSummary'),
    btnCopyAiSummary: document.getElementById('btnCopyAiSummary'),
    aiConfigPanel: document.getElementById('aiConfigPanel'),
    aiStatusBadge: document.getElementById('aiStatusBadge'),
    aiApiKeyInput: document.getElementById('aiApiKeyInput'),
    aiModelInput: document.getElementById('aiModelInput'),
    btnSaveAiConfig: document.getElementById('btnSaveAiConfig'),
    viewerPinPanel: document.getElementById('viewerPinPanel'),
    viewerPinBadge: document.getElementById('viewerPinBadge'),
    viewerPinEnabled: document.getElementById('viewerPinEnabled'),
    viewerPinInput: document.getElementById('viewerPinInput'),
    btnSaveViewerPin: document.getElementById('btnSaveViewerPin'),
    btnCopyViewerLink: document.getElementById('btnCopyViewerLink')
  };

  function init() {
    bindEvents();

    if (API.getToken() && API.getApiUrl()) {
      restoreSession();
    } else {
      showLogin();
    }
  }

  function bindEvents() {
    els.loginForm.addEventListener('submit', handleLogin);
    els.btnLogout.addEventListener('click', handleLogout);
    els.btnRefresh.addEventListener('click', loadDashboardData);

    document.querySelectorAll('.nav-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.dataset.tab);
      });
    });

    els.btnJumpDb.addEventListener('click', function () {
      switchTab('database');
    });

    [
      els.fSearch, els.fLokasi, els.fProgram, els.fKelas,
      els.fKategori, els.fStatus, els.fUrgensi, els.fFollowup,
      els.fRating, els.fDateFrom, els.fDateTo, els.fSource
    ].forEach(function (ctrl) {
      ctrl.addEventListener('input', function () {
        state.page = 1;
        applyFilters();
      });
      ctrl.addEventListener('change', function () {
        state.page = 1;
        applyFilters();
      });
    });

    els.btnResetFilters.addEventListener('click', resetFilters);
    els.btnToggleFilters.addEventListener('click', function () {
      const open = els.filterBody.classList.contains('hidden');
      setFilterOpen(open);
    });
    if (localStorage.getItem('daficare_filter_open') === '1') {
      setFilterOpen(true);
    }
    els.btnExportExcel.addEventListener('click', exportToExcel);
    if (els.btnExportPdf) {
      els.btnExportPdf.addEventListener('click', handleExportPdf);
    }

    els.pageSizeSelect.addEventListener('change', function () {
      state.pageSize = Number(els.pageSizeSelect.value) || 20;
      state.page = 1;
      renderTable();
    });

    els.btnPrevPage.addEventListener('click', function () {
      if (state.page > 1) {
        state.page--;
        renderTable();
      }
    });

    els.btnNextPage.addEventListener('click', function () {
      const totalPages = Math.max(1, Math.ceil(state.filtered.length / state.pageSize));
      if (state.page < totalPages) {
        state.page++;
        renderTable();
      }
    });

    els.checkAllRows.addEventListener('change', function () {
      const rows = getCurrentPageRows();
      rows.forEach(function (r) {
        if (els.checkAllRows.checked) state.selectedIds.add(r.id);
        else state.selectedIds.delete(r.id);
      });
      renderTable();
    });

    document.querySelectorAll('[data-bulk-status]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        runBulkStatus(btn.dataset.bulkStatus);
      });
    });

    // Modal events
    els.btnCloseModal.addEventListener('click', closeTicketModal);
    els.btnCancelModal.addEventListener('click', closeTicketModal);
    els.btnSaveTicket.addEventListener('click', saveTicketChanges);
    els.btnDeleteTicket.addEventListener('click', deleteActiveTicket);

    // Import & Settings
    els.importExcelInput.addEventListener('change', handleExcelFileSelect);
    els.btnRunImport.addEventListener('click', runExcelImport);
    els.btnCopyPublicLink.addEventListener('click', function () {
      const base = window.location.href.replace(/admin\.html.*$/, 'index.html');
      if (navigator.clipboard) navigator.clipboard.writeText(base);
      showGlobalAlert('Link form publik disalin: ' + base, 'success');
    });
    els.btnChangePass.addEventListener('click', handleChangePassword);
    els.btnSaveUser.addEventListener('click', handleSaveUser);
    els.btnRunAiSummary.addEventListener('click', runAiSummary);
    els.btnCopyAiSummary.addEventListener('click', copyAiSummary);
    els.btnSaveAiConfig.addEventListener('click', handleSaveAiConfig);
    els.btnSaveViewerPin.addEventListener('click', handleSaveViewerPin);
    els.btnCopyViewerLink.addEventListener('click', function () {
      const link = window.location.href.replace(/admin\.html.*$/, 'ringkasan.html');
      if (navigator.clipboard) navigator.clipboard.writeText(link);
      showGlobalAlert('Link Ringkasan Pimpinan disalin: ' + link, 'success');
    });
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
      if (state.user) {
        renderCharts();
        renderKeywordAnalysis();
      }
    });
  }

  async function restoreSession() {
    try {
      const me = await API.call('me', {});
      state.user = me.user;
      enterApp();
    } catch (err) {
      API.clearSession();
      showLogin();
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    hideLoginAlert();

    els.btnLogin.disabled = true;
    els.btnLogin.textContent = 'Memverifikasi...';

    try {
      const res = await API.call('login', {
        username: els.loginUsername.value.trim(),
        password: els.loginPassword.value
      }, { noAuth: true });
      API.setSession(res.token, res.user);
      state.user = res.user;
      els.loginPassword.value = '';
      enterApp();
    } catch (err) {
      showLoginAlert(err.message || 'Login gagal.', 'danger');
    } finally {
      els.btnLogin.disabled = false;
      els.btnLogin.textContent = 'Masuk ke Dashboard';
    }
  }

  async function handleLogout() {
    try {
      await API.call('logout', {});
    } catch (e) {
      // ignore
    }
    API.clearSession();
    state.user = null;
    showLogin();
  }

  function showLogin() {
    els.appView.classList.add('hidden');
    els.loginView.classList.remove('hidden');
  }

  function enterApp() {
    els.loginView.classList.add('hidden');
    els.appView.classList.remove('hidden');
    els.userBadge.textContent = (state.user.nama || state.user.username) + ' (' + state.user.role + ')';
    els.usersPanel.classList.toggle('hidden', state.user.role !== 'Admin');
    els.aiConfigPanel.classList.toggle('hidden', state.user.role !== 'Admin');
    els.viewerPinPanel.classList.toggle('hidden', state.user.role !== 'Admin');
    loadDashboardData();
    loadAiStatus();
    if (state.user.role === 'Admin') {
      loadUsersList();
      loadViewerPinConfig();
    }
  }

  function switchTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll('.nav-tab').forEach(function (t) {
      t.classList.toggle('active', t.dataset.tab === tabName);
    });
    document.getElementById('tab-overview').classList.toggle('hidden', tabName !== 'overview');
    document.getElementById('tab-database').classList.toggle('hidden', tabName !== 'database');
    document.getElementById('tab-tools').classList.toggle('hidden', tabName !== 'tools');
    els.filterPanel.classList.toggle('hidden', tabName === 'tools');
  }

  async function loadDashboardData() {
    els.btnRefresh.disabled = true;
    els.btnRefresh.textContent = 'Memuat...';
    try {
      const data = await API.call('getDashboardData', {});
      state.responses = Array.isArray(data.responses) ? data.responses : [];
      state.selectedIds.clear();
      populateFilterOptions();
      applyFilters();
    } catch (err) {
      if (err.code === 'UNAUTHORIZED') {
        showLogin();
        showLoginAlert('Sesi login telah berakhir. Silakan masuk kembali.', 'warn');
        return;
      }
      showGlobalAlert(err.message || 'Gagal memuat data dashboard.', 'danger');
    } finally {
      els.btnRefresh.disabled = false;
      els.btnRefresh.textContent = '↻ Muat Ulang';
    }
  }

  function populateFilterOptions() {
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
    const followup = els.fFollowup.value;
    const rating = els.fRating.value;
    const dateFrom = els.fDateFrom.value ? new Date(els.fDateFrom.value + 'T00:00:00').getTime() : null;
    const dateTo = els.fDateTo.value ? new Date(els.fDateTo.value + 'T23:59:59').getTime() : null;
    const source = els.fSource.value;

    state.filtered = state.responses.filter(function (r) {
      if (lokasi && r.lokasi !== lokasi) return false;
      if (program && r.program !== program) return false;
      if (kelas && r.kelas !== kelas) return false;
      if (kategori && r.content !== kategori) return false;
      if (status && r.status !== status) return false;
      if (urgensi && r.urgensi !== urgensi) return false;
      if (followup === 'Ya' && r.perluDihubungi !== 'Ya') return false;
      if (followup === 'Tidak' && r.perluDihubungi === 'Ya') return false;
      if (source && r.source !== source) return false;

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
        const haystack = [
          r.id, r.nama, r.kritik, r.catatanAdmin, r.content, r.lokasi, r.program, r.kelas, r.urgensi, r.noWhatsapp
        ].join(' ').toLowerCase();
        if (haystack.indexOf(q) === -1) return false;
      }
      return true;
    });

    els.filterSummaryBadge.textContent = state.filtered.length + ' dari ' + state.responses.length + ' data';
    renderKpis();
    renderKeywordAnalysis();
    renderCharts();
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
    els.fFollowup.value = '';
    els.fRating.value = '';
    els.fDateFrom.value = '';
    els.fDateTo.value = '';
    els.fSource.value = '';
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
    if (total === 0) {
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

    let sumStars = 0;
    let sumPct = 0;
    let baru = 0;
    let diproses = 0;
    let selesai = 0;
    let webCount = 0;
    let legacyCount = 0;
    let urgentCount = 0;
    let waCount = 0;
    let npsCount = 0;
    let promoters = 0;
    let detractors = 0;

    rows.forEach(function (r) {
      sumStars += Number(r.ratingBintang) || 0;
      sumPct += Number(r.ratingPersen) || 0;
      if (r.status === 'Selesai') selesai++;
      else if (r.status === 'Diproses') diproses++;
      else baru++;

      if (r.status !== 'Selesai' && (r.urgensi === 'Darurat' || r.urgensi === 'Segera')) urgentCount++;
      if (r.perluDihubungi === 'Ya') waCount++;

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
    const npsScoreText = npsCount > 0
      ? (' • NPS: ' + Math.round(((promoters - detractors) / npsCount) * 100))
      : '';

    els.kpiTotal.textContent = String(total);
    els.kpiTotalSub.textContent = 'WebForm: ' + webCount + ' • AppSheet/Excel: ' + legacyCount;
    els.kpiRating.textContent = avgStars + ' ★';
    els.kpiRatingSub.textContent = avgPct + '% kepuasan' + npsScoreText;
    els.kpiPending.textContent = String(baru + diproses);
    els.kpiPendingSub.textContent = 'Baru: ' + baru + ' • Diproses: ' + diproses +
      (urgentCount ? (' • Mendesak/Segera: ' + urgentCount) : '');
    els.kpiDone.textContent = String(selesai);
    els.kpiDoneSub.textContent = donePct + '% selesai' + (waCount ? (' • Minta WA: ' + waCount) : '');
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
        '<button type="button" class="btn btn-secondary btn-sm">Tindak Lanjut</button>';
      rowEl.querySelector('button').addEventListener('click', function () {
        openTicketModal(ticket);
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

    // 1. Kategori Bar Chart
    const catMap = {};
    rows.forEach(function (r) {
      const k = r.content || 'Lainnya';
      if (!catMap[k]) catMap[k] = { count: 0, pctSum: 0 };
      catMap[k].count++;
      catMap[k].pctSum += Number(r.ratingPersen) || 0;
    });
    const catEntries = Object.keys(catMap).map(function (k) {
      return {
        label: k,
        count: catMap[k].count,
        avgPct: Math.round(catMap[k].pctSum / catMap[k].count)
      };
    }).sort(function (a, b) { return b.count - a.count; });

    upsertChart('chartKategori', {
      type: 'bar',
      data: {
        labels: catEntries.map(function (e) { return e.label; }),
        datasets: [{
          label: 'Jumlah Masukan',
          data: catEntries.map(function (e) { return e.count; }),
          backgroundColor: '#DC2626',
          borderRadius: 6
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              afterLabel: function (ctx) {
                const item = catEntries[ctx.dataIndex];
                return 'Rata-rata kepuasan: ' + item.avgPct + '%';
              }
            }
          }
        },
        scales: {
          x: { beginAtZero: true, ticks: { precision: 0, color: tickColor }, grid: { color: gridColor } },
          y: { ticks: { color: tickColor }, grid: { display: false } }
        }
      }
    });

    // 2. Monthly Trend Chart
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
          {
            label: 'Jumlah Masukan',
            data: monthKeys.map(function (k) { return monthMap[k].count; }),
            backgroundColor: 'rgba(220, 38, 38, 0.82)',
            borderRadius: 6,
            yAxisID: 'y'
          },
          {
            type: 'line',
            label: 'Kepuasan (%)',
            data: monthKeys.map(function (k) { return Math.round(monthMap[k].pctSum / monthMap[k].count); }),
            borderColor: '#D97706',
            backgroundColor: '#D97706',
            tension: 0.3,
            yAxisID: 'y1'
          }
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

    // 3. Lokasi x Program Grouped Bar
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

    // 4. Rating Distribution Doughnut
    const buckets = [0, 0, 0, 0, 0]; // 1..5 stars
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
        datasets: [{
          data: [buckets[4], buckets[3], buckets[2], buckets[1], buckets[0]],
          backgroundColor: ['#059669', '#34D399', '#F59E0B', '#E11D48', '#DC2626'],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'right', labels: { color: tickColor } } }
      }
    });

    // 5. Distribusi Tingkat Urgensi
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
        datasets: [{
          label: 'Jumlah Masukan',
          data: urgLevels.map(function (u) {
            return rows.filter(function (r) { return (r.urgensi || '') === u.key; }).length;
          }),
          backgroundColor: urgLevels.map(function (u) { return u.color; }),
          borderRadius: 6
        }]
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

    // 6. NPS Recommendation Breakdown
    let npsProm = 0;
    let npsPass = 0;
    let npsDet = 0;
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
        labels: npsTotal > 0
          ? ['Promoter (9–10)', 'Passive (7–8)', 'Detractor (0–6)']
          : ['Belum Ada Data NPS'],
        datasets: [{
          data: npsTotal > 0 ? [npsProm, npsPass, npsDet] : [1],
          backgroundColor: npsTotal > 0 ? ['#059669', '#F59E0B', '#DC2626'] : ['#CBD5E1'],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'right', labels: { color: tickColor } } }
      }
    });
  }

  function upsertChart(canvasId, config) {
    if (state.charts[canvasId]) {
      state.charts[canvasId].destroy();
    }
    const ctx = document.getElementById(canvasId).getContext('2d');
    state.charts[canvasId] = new Chart(ctx, config);
  }

  function urgencyRank(urg) {
    if (urg === 'Darurat') return 0;
    if (urg === 'Segera') return 1;
    if (urg === 'Biasa') return 2;
    return 3;
  }

  function urgencyBadgeHtml(urg) {
    if (urg === 'Darurat') return '<span class="badge badge-darurat">🔴 Mendesak</span>';
    if (urg === 'Segera') return '<span class="badge badge-segera">🟡 Segera</span>';
    return '';
  }

  function renderPriorityList() {
    const pending = state.filtered
      .filter(function (r) { return r.status !== 'Selesai'; })
      .slice()
      .sort(function (a, b) {
        const ua = urgencyRank(a.urgensi);
        const ub = urgencyRank(b.urgensi);
        if (ua !== ub) return ua - ub;
        if (a.ratingPersen !== b.ratingPersen) return a.ratingPersen - b.ratingPersen;
        return new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime();
      })
      .slice(0, 5);

    if (!pending.length) {
      els.priorityList.innerHTML = '<div style="font-size:13.5px; color:var(--text-subtle);">Tidak ada masukan yang menunggu tindak lanjut pada filter saat ini.</div>';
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
            (r.perluDihubungi === 'Ya' ? '<span class="badge badge-wa">📞 Minta WA</span>' : '') +
            '<span class="priority-context">' + escapeHtml(r.lokasi) + ' • ' + escapeHtml(r.program) + ' • Kelas ' + escapeHtml(r.kelas) + '</span>' +
            '<span class="stars-inline" style="font-size:12.5px;">★ ' + r.ratingBintang + ' (' + r.ratingPersen + '%)</span>' +
          '</div>' +
          '<div class="priority-text">' + escapeHtml(truncate(r.kritik, 200)) + '</div>' +
          '<div class="priority-meta">' + formatDateId(r.dateTime) + ' • ' + escapeHtml(r.nama || 'Anonim') + '</div>' +
        '</div>' +
        '<button type="button" class="btn btn-secondary btn-sm">Tindak Lanjut</button>';
      card.querySelector('button').addEventListener('click', function () {
        openTicketModal(r);
      });
      els.priorityList.appendChild(card);
    });
  }

  function getCurrentPageRows() {
    const start = (state.page - 1) * state.pageSize;
    return state.filtered.slice(start, start + state.pageSize);
  }

  function renderTable() {
    const total = state.filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;

    const rows = getCurrentPageRows();
    els.tableBody.innerHTML = '';

    if (!rows.length) {
      els.tableBody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding:28px; color:var(--text-subtle);">Tidak ada data sesuai filter.</td></tr>';
    } else {
      rows.forEach(function (r) {
        const tr = document.createElement('tr');
        const checked = state.selectedIds.has(r.id);
        const hasPhoto = Boolean(r.imageUrl || r.imageFileId);

        tr.innerHTML =
          '<td><input type="checkbox" class="row-check" ' + (checked ? 'checked' : '') + ' /></td>' +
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
            (r.perluDihubungi === 'Ya' ? ' <span class="badge badge-wa" style="font-size:11px; padding:2px 7px;">📞 WA</span>' : '') +
            (r.catatanAdmin ? '<div style="margin-top:4px; font-size:12px; color:var(--primary);"><em>Catatan: ' + escapeHtml(truncate(r.catatanAdmin, 90)) + '</em></div>' : '') +
          '</td>' +
          '<td><span class="stars-inline">★ ' + r.ratingBintang + '</span><div style="font-size:11.5px; color:var(--text-subtle);">' + r.ratingPersen + '%' + (r.npsScore !== null && r.npsScore !== undefined && r.npsScore !== '' ? ' • NPS ' + r.npsScore : '') + '</div></td>' +
          '<td>' + statusBadgeHtml(r.status) + '</td>' +
          '<td><button type="button" class="btn btn-secondary btn-sm btn-detail">Detail</button></td>';

        tr.querySelector('.row-check').addEventListener('change', function (e) {
          if (e.target.checked) state.selectedIds.add(r.id);
          else state.selectedIds.delete(r.id);
          updateBulkBar();
        });
        tr.querySelector('.btn-detail').addEventListener('click', function () {
          openTicketModal(r);
        });
        els.tableBody.appendChild(tr);
      });
    }

    const startIdx = total === 0 ? 0 : (state.page - 1) * state.pageSize + 1;
    const endIdx = Math.min(total, state.page * state.pageSize);
    els.pageInfo.textContent = 'Menampilkan ' + startIdx + ' - ' + endIdx + ' dari ' + total + ' data (Hal ' + state.page + '/' + totalPages + ')';
    els.btnPrevPage.disabled = state.page <= 1;
    els.btnNextPage.disabled = state.page >= totalPages;

    const allChecked = rows.length > 0 && rows.every(function (r) { return state.selectedIds.has(r.id); });
    els.checkAllRows.checked = allChecked;
    updateBulkBar();
  }

  function updateBulkBar() {
    const count = state.selectedIds.size;
    els.bulkBar.classList.toggle('hidden', count === 0);
    els.bulkCountLabel.textContent = count + ' tiket dipilih';
  }

  async function runBulkStatus(newStatus) {
    const ids = Array.from(state.selectedIds);
    if (!ids.length) return;
    try {
      const res = await API.call('bulkUpdateStatus', { ids: ids, status: newStatus });
      showGlobalAlert(res.updatedCount + ' tiket diperbarui menjadi "' + newStatus + '".', 'success');
      state.selectedIds.clear();
      await loadDashboardData();
    } catch (err) {
      showGlobalAlert(err.message, 'danger');
    }
  }

  function openTicketModal(ticket) {
    state.activeTicket = ticket;
    els.modalTitle.textContent = ticket.content || 'Masukan Wali Santri';
    const npsText = (ticket.npsScore !== null && ticket.npsScore !== undefined && ticket.npsScore !== '')
      ? (' • NPS ' + ticket.npsScore + '/10')
      : '';
    const waText = ticket.perluDihubungi === 'Ya'
      ? ('Ya (' + (ticket.noWhatsapp || '-') + ')')
      : (ticket.perluDihubungi || '-');

    els.modalMeta.innerHTML =
      '<div><span>Tanggal</span><strong>' + formatDateId(ticket.dateTime) + '</strong></div>' +
      '<div><span>Pengirim</span><strong>' + escapeHtml(ticket.nama || 'Anonim') + '</strong></div>' +
      '<div><span>Rating &amp; NPS</span><strong>★ ' + ticket.ratingBintang + ' (' + ticket.ratingPersen + '%)' + npsText + '</strong></div>' +
      '<div><span>Lokasi</span><strong>' + escapeHtml(ticket.lokasi) + '</strong></div>' +
      '<div><span>Program &amp; Kelas</span><strong>' + escapeHtml(ticket.program) + ' • ' + escapeHtml(ticket.kelas) + '</strong></div>' +
      '<div><span>Urgensi &amp; WA</span><strong>' + escapeHtml(ticket.urgensi || '-') + ' • ' + escapeHtml(waText) + '</strong></div>';

    if (ticket.noWhatsapp) {
      const cleanWa = String(ticket.noWhatsapp).replace(/\D+/g, '');
      const waMsg = encodeURIComponent(
        'Assalamu\'alaikum Bapak/Ibu' + (ticket.nama ? ' ' + ticket.nama : '') +
        ', kami dari tim pengelola SMP DAFI menindaklanjuti masukan DAFIcare terkait ' + ticket.content + '.'
      );
      els.modalWaBtn.href = 'https://wa.me/' + cleanWa + '?text=' + waMsg;
      els.modalWaBtn.classList.remove('hidden');
    } else {
      els.modalWaBtn.href = '#';
      els.modalWaBtn.classList.add('hidden');
    }

    els.modalKritik.textContent = ticket.kritik || '-';
    els.modalStatus.value = ticket.status || 'Baru';
    els.modalCatatan.value = ticket.catatanAdmin || '';

    if (ticket.imageFileId) {
      const thumbUrl = 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(ticket.imageFileId) + '&sz=w1000';
      const viewUrl = ticket.imageUrl || ('https://drive.google.com/file/d/' + encodeURIComponent(ticket.imageFileId) + '/view');
      els.modalImageBox.classList.remove('hidden');
      els.modalImageBox.innerHTML =
        '<div style="font-size:12.5px; font-weight:700; color:var(--text-subtle); margin-bottom:6px;">LAMPIRAN FOTO</div>' +
        '<img src="' + thumbUrl + '" alt="Lampiran foto tiket" />' +
        '<a href="' + escapeHtml(viewUrl) + '" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">Buka Foto di Google Drive ↗</a>';
    } else if (ticket.imageUrl) {
      els.modalImageBox.classList.remove('hidden');
      els.modalImageBox.innerHTML =
        '<div style="font-size:12.5px; font-weight:700; color:var(--text-subtle); margin-bottom:6px;">REFERENSI FOTO (APPSHEET LAMA)</div>' +
        '<div class="alert alert-warn" style="margin-bottom:0;">Path file AppSheet lama: <code>' + escapeHtml(ticket.imageUrl) + '</code></div>';
    } else {
      els.modalImageBox.classList.add('hidden');
      els.modalImageBox.innerHTML = '';
    }

    els.btnDeleteTicket.classList.toggle('hidden', state.user.role !== 'Admin');
    els.ticketModal.classList.remove('hidden');
  }

  function closeTicketModal() {
    els.ticketModal.classList.add('hidden');
    state.activeTicket = null;
  }

  async function saveTicketChanges() {
    if (!state.activeTicket) return;
    els.btnSaveTicket.disabled = true;
    els.btnSaveTicket.textContent = 'Menyimpan...';
    try {
      await API.call('updateTicket', {
        id: state.activeTicket.id,
        status: els.modalStatus.value,
        catatanAdmin: els.modalCatatan.value.trim()
      });
      closeTicketModal();
      showGlobalAlert('Perubahan tiket berhasil disimpan.', 'success');
      await loadDashboardData();
    } catch (err) {
      showGlobalAlert(err.message, 'danger');
    } finally {
      els.btnSaveTicket.disabled = false;
      els.btnSaveTicket.textContent = 'Simpan Perubahan';
    }
  }

  async function deleteActiveTicket() {
    if (!state.activeTicket) return;
    if (!window.confirm('Yakin ingin menghapus masukan "' + (state.activeTicket.content || '-') + '" (' + formatDateShort(state.activeTicket.dateTime) + ') secara permanen?')) {
      return;
    }
    try {
      await API.call('deleteTicket', { id: state.activeTicket.id });
      closeTicketModal();
      showGlobalAlert('Tiket berhasil dihapus.', 'success');
      await loadDashboardData();
    } catch (err) {
      showGlobalAlert(err.message, 'danger');
    }
  }

  // Excel Import (Keluhan Wali Santri.xlsx -> Google Sheets)
  function handleExcelFileSelect(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (typeof XLSX === 'undefined') {
      showGlobalAlert('Library Excel (SheetJS) belum termuat.', 'danger');
      return;
    }

    const reader = new FileReader();
    reader.onload = function (ev) {
      try {
        const wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' });
        const sheetName = wb.SheetNames.indexOf('Form Data 1') !== -1 ? 'Form Data 1' : wb.SheetNames[0];
        const ws = wb.Sheets[sheetName];
        const rawRows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        if (rawRows.length <= 1) {
          throw new Error('Sheet Excel kosong.');
        }

        const headers = rawRows[0].map(function (h) { return String(h || '').trim().toLowerCase(); });
        const idx = {
          id: findIdx(headers, ['id'], 1),
          content: findIdx(headers, ['content', 'kategori'], 2),
          dateTime: findIdx(headers, ['date time', 'datetime', 'tanggal'], 3),
          nama: findIdx(headers, ['nama', 'name'], 4),
          kelas: findIdx(headers, ['kelas', 'class'], 5),
          program: findIdx(headers, ['program'], 6),
          lokasi: findIdx(headers, ['lokasi'], 7),
          kritik: findIdx(headers, ['kritik', 'masukan', 'keluhan'], 9),
          image: findIdx(headers, ['image', 'foto'], 10),
          rating: findIdx(headers, ['rating', 'nilai'], 11)
        };

        const parsed = [];
        for (let i = 1; i < rawRows.length; i++) {
          const r = rawRows[i];
          const id = String(r[idx.id] || '').trim();
          const kritik = String(r[idx.kritik] || '').trim();
          const content = String(r[idx.content] || '').trim();
          if (!id && !kritik && !content) continue;
          parsed.push({
            id: id,
            content: content,
            dateTime: r[idx.dateTime],
            nama: r[idx.nama],
            kelas: r[idx.kelas],
            program: r[idx.program],
            lokasi: r[idx.lokasi],
            kritik: kritik,
            image: r[idx.image],
            rating: r[idx.rating],
            source: 'AppSheet'
          });
        }

        state.pendingImportRows = parsed;
        els.importPreviewBox.classList.remove('hidden');
        els.importPreviewBox.textContent =
          'Siap import ' + parsed.length + ' baris data dari sheet "' + sheetName + '". Klik tombol di bawah untuk mengirim ke Google Sheets.';
        els.btnRunImport.disabled = parsed.length === 0;
      } catch (err) {
        showGlobalAlert('Gagal membaca file Excel: ' + err.message, 'danger');
      }
    };
    reader.readAsArrayBuffer(file);
  }

  async function runExcelImport() {
    if (!state.pendingImportRows.length) return;
    els.btnRunImport.disabled = true;
    els.btnRunImport.textContent = 'Mengimpor...';

    try {
      const chunkSize = 60;
      let totalImported = 0;
      let totalSkipped = 0;
      for (let i = 0; i < state.pendingImportRows.length; i += chunkSize) {
        const chunk = state.pendingImportRows.slice(i, i + chunkSize);
        const res = await API.call('importLegacyRows', { rows: chunk });
        totalImported += res.importedCount || 0;
        totalSkipped += res.skippedCount || 0;
      }
      showGlobalAlert(
        'Import selesai: ' + totalImported + ' baris baru ditambahkan, ' + totalSkipped + ' baris dilewati (duplikat/kosong).',
        'success'
      );
      els.importPreviewBox.classList.add('hidden');
      els.importExcelInput.value = '';
      state.pendingImportRows = [];
      await loadDashboardData();
    } catch (err) {
      showGlobalAlert('Gagal import: ' + err.message, 'danger');
    } finally {
      els.btnRunImport.disabled = false;
      els.btnRunImport.textContent = 'Mulai Import ke Google Sheets';
    }
  }

  async function handleExportPdf() {
    const Pdf = window.DAFIcarePdfReport;
    if (!Pdf) {
      showGlobalAlert('Modul laporan PDF belum termuat.', 'danger');
      return;
    }
    if (!state.filtered.length) {
      showGlobalAlert('Tidak ada data sesuai filter untuk diunduh sebagai PDF.', 'warn');
      return;
    }

    els.btnExportPdf.disabled = true;
    const origText = els.btnExportPdf.textContent;
    els.btnExportPdf.textContent = '⏳ Membuat PDF...';

    try {
      const res = await Pdf.downloadSummaryPdf({
        title: 'Laporan Ringkasan Eksekutif',
        filenamePrefix: 'DAFIcare_Laporan_Ringkasan',
        responses: state.responses,
        filtered: state.filtered,
        filterLabel: buildActiveFilterLabel(),
        kwMode: state.kwMode,
        kwSentiment: state.kwSentiment,
        kwLimit: state.kwLimit,
        aiSummary: state.lastAiResult
      });
      showGlobalAlert('PDF berhasil diunduh: ' + res.filename + ' (' + res.pages + ' halaman).', 'success');
    } catch (err) {
      showGlobalAlert(err.message || 'Gagal membuat laporan PDF.', 'danger');
    } finally {
      els.btnExportPdf.disabled = false;
      els.btnExportPdf.textContent = origText;
    }
  }

  function exportToExcel() {
    if (typeof XLSX === 'undefined') {
      showGlobalAlert('Library Excel belum termuat.', 'danger');
      return;
    }
    const wb = XLSX.utils.book_new();

    // Sheet 1: Data mentah terfilter
    const exportRows = state.filtered.map(function (r) {
      return {
        ID: r.id,
        Tanggal: formatDateId(r.dateTime),
        Nama: r.nama || 'Anonim',
        Kelas: r.kelas,
        Program: r.program,
        Lokasi: r.lokasi,
        Kategori: r.content,
        Urgensi: r.urgensi,
        Sentimen_Teks: Analytics ? Analytics.classifySentiment(r.kritik, r.ratingPersen) : '',
        Kritik_Saran: r.kritik,
        Rating_Bintang: r.ratingBintang,
        Rating_Persen: r.ratingPersen,
        NPS_Skor: (r.npsScore !== null && r.npsScore !== undefined) ? r.npsScore : '',
        Perlu_Dihubungi: r.perluDihubungi,
        No_WhatsApp: r.noWhatsapp,
        Status: r.status,
        Catatan_Admin: r.catatanAdmin,
        Lampiran_Foto: r.imageUrl,
        Sumber: r.source
      };
    });
    const wsData = XLSX.utils.json_to_sheet(exportRows);
    XLSX.utils.book_append_sheet(wb, wsData, 'DAFIcare_Data');

    // Sheet 2: Ringkasan Statistik
    if (Analytics) {
      const st = Analytics.computeStatsSummary(state.filtered);
      const summaryRows = [
        { Bagian: 'Ringkasan', Metrik: 'Filter Aktif', Nilai: buildActiveFilterLabel() },
        { Bagian: 'Ringkasan', Metrik: 'Total Masukan', Nilai: st.total },
        { Bagian: 'Ringkasan', Metrik: 'Rata-rata Rating (Bintang)', Nilai: st.avgStars },
        { Bagian: 'Ringkasan', Metrik: 'Rata-rata Kepuasan (%)', Nilai: st.avgPct },
        { Bagian: 'Ringkasan', Metrik: 'Skor NPS', Nilai: st.npsScore !== null ? st.npsScore : '-' },
        { Bagian: 'Ringkasan', Metrik: 'Minta Dihubungi WA', Nilai: st.waCount }
      ];
      Object.keys(st.byStatus).forEach(function (k) {
        summaryRows.push({ Bagian: 'Status', Metrik: k, Nilai: st.byStatus[k] });
      });
      Object.keys(st.byUrgency).forEach(function (k) {
        summaryRows.push({ Bagian: 'Urgensi', Metrik: k, Nilai: st.byUrgency[k] });
      });
      Object.keys(st.byCategory).sort(function (a, b) { return st.byCategory[b].count - st.byCategory[a].count; }).forEach(function (k) {
        const c = st.byCategory[k];
        summaryRows.push({ Bagian: 'Kategori', Metrik: k, Nilai: c.count, Rata_Kepuasan_Persen: Math.round(c.pctSum / c.count) });
      });
      Object.keys(st.byLokasi).sort(function (a, b) { return st.byLokasi[b].count - st.byLokasi[a].count; }).forEach(function (k) {
        const l = st.byLokasi[k];
        summaryRows.push({ Bagian: 'Lokasi', Metrik: k, Nilai: l.count, Rata_Kepuasan_Persen: Math.round(l.pctSum / l.count) });
      });
      Object.keys(st.byProgram).sort(function (a, b) { return st.byProgram[b].count - st.byProgram[a].count; }).forEach(function (k) {
        const p = st.byProgram[k];
        summaryRows.push({ Bagian: 'Program', Metrik: k, Nilai: p.count, Rata_Kepuasan_Persen: Math.round(p.pctSum / p.count) });
      });
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), 'Ringkasan_Statistik');

      // Sheet 3: Keyword & Frasa Populer (Topik + Frasa 2-3 Kata)
      const kwTopics = Analytics.analyzeKeywords(state.filtered, { mode: 'topic', limit: 25, sentimentFilter: 'all' });
      const kwNgrams = Analytics.analyzeKeywords(state.filtered, { mode: 'ngram', limit: 25, sentimentFilter: 'all' });
      const kwRows = [];
      kwTopics.items.forEach(function (it) {
        kwRows.push({
          Mode: 'Frasa & Topik',
          Keyword_Frasa: it.label,
          Jumlah_Tiket: it.ticketCount,
          Persen_Masukan: it.percent,
          Total_Penyebutan: it.occurrenceCount,
          Sentimen_Dominan: it.sentiment,
          Rata_Rating_Persen: it.avgRatingPct
        });
      });
      kwNgrams.items.forEach(function (it) {
        kwRows.push({
          Mode: 'Frasa 2-3 Kata',
          Keyword_Frasa: it.label,
          Jumlah_Tiket: it.ticketCount,
          Persen_Masukan: it.percent,
          Total_Penyebutan: it.occurrenceCount,
          Sentimen_Dominan: it.sentiment,
          Rata_Rating_Persen: it.avgRatingPct
        });
      });
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(kwRows), 'Keyword_Populer');
    }

    // Sheet 4: Hasil Rangkuman AI (jika sudah pernah dijalankan)
    if (state.lastAiResult && state.lastAiResult.summary) {
      const s = state.lastAiResult.summary;
      const aiRows = [
        { Bagian: 'Info', Judul: 'Filter Analisis', Isi: state.lastAiResult.filterLabel || '-', Jumlah: state.lastAiResult.analyzedCount || 0 },
        { Bagian: 'Ringkasan Eksekutif', Judul: 'Ringkasan', Isi: s.ringkasanEksekutif || '-', Jumlah: '' }
      ];
      (s.klusterTopik || []).forEach(function (c) {
        aiRows.push({
          Bagian: 'Kluster Topik',
          Judul: c.topik || '-',
          Isi: (c.ringkasan || '') + (c.rekomendasiAksi ? (' | Rekomendasi: ' + c.rekomendasiAksi) : ''),
          Jumlah: c.jumlah || 0,
          Sentimen: c.sentimen || ''
        });
      });
      (s.keywordPopuler || []).forEach(function (kw) {
        aiRows.push({
          Bagian: 'Keyword AI',
          Judul: kw.keyword || '-',
          Isi: '',
          Jumlah: kw.jumlah || 0,
          Sentimen: kw.sentimen || ''
        });
      });
      (s.prioritasTindakLanjut || []).forEach(function (p, idx) {
        aiRows.push({ Bagian: 'Prioritas Tindak Lanjut', Judul: 'Prioritas ' + (idx + 1), Isi: p, Jumlah: '' });
      });
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(aiRows), 'Rangkuman_AI');
    }

    const stamp = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, 'DAFIcare_Laporan_' + stamp + '.xlsx');
  }

  async function handleChangePassword() {
    const oldPassword = els.oldPassInput.value;
    const newPassword = els.newPassInput.value;
    if (newPassword.length < 6) {
      showGlobalAlert('Password baru minimal 6 karakter.', 'danger');
      return;
    }
    try {
      await API.call('changePassword', { oldPassword: oldPassword, newPassword: newPassword });
      els.oldPassInput.value = '';
      els.newPassInput.value = '';
      showGlobalAlert('Password berhasil diperbarui.', 'success');
    } catch (err) {
      showGlobalAlert(err.message, 'danger');
    }
  }

  async function loadUsersList() {
    try {
      const res = await API.call('listUsers', {});
      const users = res.users || [];
      els.usersTableBody.innerHTML = '';
      users.forEach(function (u) {
        const tr = document.createElement('tr');
        tr.innerHTML =
          '<td><code>' + escapeHtml(u.username) + '</code></td>' +
          '<td>' + escapeHtml(u.nama) + '</td>' +
          '<td><span class="badge badge-cat">' + escapeHtml(u.role) + '</span></td>' +
          '<td>' + (u.active ? '<span class="badge badge-selesai">Aktif</span>' : '<span class="badge badge-baru">Nonaktif</span>') + '</td>' +
          '<td><button type="button" class="btn btn-secondary btn-sm">Edit</button></td>';
        tr.querySelector('button').addEventListener('click', function () {
          els.uUsername.value = u.username;
          els.uNama.value = u.nama;
          els.uRole.value = u.role === 'Admin' ? 'Admin' : 'Staff';
          els.uPassword.value = '';
          els.uPassword.placeholder = 'Kosongkan jika tidak ubah';
          els.uNama.focus();
        });
        els.usersTableBody.appendChild(tr);
      });
    } catch (e) {
      // ignore if not admin
    }
  }

  async function handleSaveUser() {
    try {
      await API.call('saveUser', {
        username: els.uUsername.value.trim(),
        nama: els.uNama.value.trim(),
        role: els.uRole.value,
        password: els.uPassword.value,
        active: true
      });
      els.uUsername.value = '';
      els.uNama.value = '';
      els.uPassword.value = '';
      showGlobalAlert('Akun pengguna berhasil disimpan.', 'success');
      loadUsersList();
    } catch (err) {
      showGlobalAlert(err.message, 'danger');
    }
  }

  // =========================================================================
  // AI Summary & Topic Clustering (Gemini API via GAS)
  // =========================================================================

  async function loadAiStatus() {
    try {
      const info = await API.call('getAiStatus', {});
      if (info.configured) {
        els.aiStatusBadge.className = 'badge badge-selesai';
        els.aiStatusBadge.textContent = 'Terhubung (' + info.maskedKey + ')';
      } else {
        els.aiStatusBadge.className = 'badge badge-diproses';
        els.aiStatusBadge.textContent = 'API Key Belum Diatur';
      }
      if (info.model && els.aiModelInput) {
        els.aiModelInput.value = info.model;
      }
      if (info.lastSummary) {
        renderAiSummary(info.lastSummary);
      }
    } catch (e) {
      // ignore if GAS not updated yet
    }
  }

  async function handleSaveAiConfig() {
    const apiKey = els.aiApiKeyInput.value.trim();
    const model = els.aiModelInput.value;
    els.btnSaveAiConfig.disabled = true;
    els.btnSaveAiConfig.textContent = 'Menyimpan...';
    try {
      const info = await API.call('saveAiConfig', { apiKey: apiKey, model: model });
      els.aiApiKeyInput.value = '';
      if (info.configured) {
        els.aiStatusBadge.className = 'badge badge-selesai';
        els.aiStatusBadge.textContent = 'Terhubung (' + info.maskedKey + ')';
      }
      showGlobalAlert('Konfigurasi AI Gemini berhasil disimpan di GAS.', 'success');
    } catch (err) {
      showGlobalAlert(err.message, 'danger');
    } finally {
      els.btnSaveAiConfig.disabled = false;
      els.btnSaveAiConfig.textContent = 'Simpan AI';
    }
  }

  async function loadViewerPinConfig() {
    try {
      const cfg = await API.call('getViewerPinConfig', {});
      els.viewerPinEnabled.value = cfg.enabled ? 'true' : 'false';
      els.viewerPinBadge.className = cfg.enabled ? 'badge badge-selesai' : 'badge badge-darurat';
      els.viewerPinBadge.textContent = cfg.enabled ? 'Akses PIN Aktif' : 'Akses PIN Nonaktif';
    } catch (e) {
      // ignore if older GAS
    }
  }

  async function handleSaveViewerPin() {
    const enabled = els.viewerPinEnabled.value === 'true';
    const pin = els.viewerPinInput.value.trim();
    els.btnSaveViewerPin.disabled = true;
    els.btnSaveViewerPin.textContent = 'Menyimpan...';
    try {
      const cfg = await API.call('saveViewerPinConfig', { enabled: enabled, pin: pin });
      els.viewerPinInput.value = '';
      els.viewerPinBadge.className = cfg.enabled ? 'badge badge-selesai' : 'badge badge-darurat';
      els.viewerPinBadge.textContent = cfg.enabled ? 'Akses PIN Aktif' : 'Akses PIN Nonaktif';
      showGlobalAlert('Pengaturan PIN Ringkasan Pimpinan berhasil disimpan.', 'success');
    } catch (err) {
      showGlobalAlert(err.message, 'danger');
    } finally {
      els.btnSaveViewerPin.disabled = false;
      els.btnSaveViewerPin.textContent = 'Simpan PIN';
    }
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
    if (els.fFollowup.value) parts.push('WA: ' + els.fFollowup.value);
    if (els.fRating.value) parts.push('Rating: ' + els.fRating.options[els.fRating.selectedIndex].text);
    if (els.fDateFrom.value || els.fDateTo.value) {
      parts.push('Tanggal: ' + (els.fDateFrom.value || '…') + ' s.d. ' + (els.fDateTo.value || '…'));
    }
    if (els.fSource.value) parts.push('Sumber: ' + els.fSource.value);
    return parts.length ? parts.join(' • ') : 'Semua data';
  }

  async function runAiSummary() {
    if (!state.filtered.length) {
      showGlobalAlert('Tidak ada data pada filter saat ini untuk dirangkum.', 'warn');
      return;
    }

    els.btnRunAiSummary.disabled = true;
    els.btnRunAiSummary.textContent = '⏳ Menganalisis AI...';
    els.aiSummaryBody.innerHTML =
      '<div style="font-size:13.5px; color:var(--text-muted); padding:8px 0;">Sedang merangkum ' +
      Math.min(300, state.filtered.length) + ' masukan wali santri menggunakan Gemini AI...</div>';

    try {
      const ids = state.filtered.map(function (r) { return r.id; });
      const res = await API.call('summarizeFeedback', {
        ids: ids,
        filterLabel: buildActiveFilterLabel()
      });
      renderAiSummary(res);
      showGlobalAlert('Rangkuman & kluster topik AI berhasil dibuat.', 'success');
    } catch (err) {
      els.aiSummaryBody.innerHTML =
        '<div class="alert alert-danger" style="margin-bottom:0;">' + escapeHtml(err.message) + '</div>';
      if (err.code === 'AI_NOT_CONFIGURED' && state.user && state.user.role === 'Admin') {
        showGlobalAlert('API Key Gemini belum diatur. Silakan isi di tab "Kelola & Import".', 'warn');
      }
    } finally {
      els.btnRunAiSummary.disabled = false;
      els.btnRunAiSummary.textContent = '✨ Rangkum dengan AI';
    }
  }

  function sentimentBadgeHtml(sentimen) {
    const s = String(sentimen || '').toLowerCase();
    if (s.indexOf('apresiasi') !== -1) return '<span class="badge badge-selesai">' + escapeHtml(sentimen) + '</span>';
    if (s.indexOf('keluhan') !== -1) return '<span class="badge badge-darurat">' + escapeHtml(sentimen) + '</span>';
    if (s.indexOf('saran') !== -1) return '<span class="badge badge-diproses">' + escapeHtml(sentimen) + '</span>';
    return '<span class="badge badge-cat">' + escapeHtml(sentimen || 'Campuran') + '</span>';
  }

  function renderAiSummary(result) {
    state.lastAiResult = result;
    const sum = result.summary || {};
    const clusters = Array.isArray(sum.klusterTopik) ? sum.klusterTopik : [];
    const aiKeywords = Array.isArray(sum.keywordPopuler) ? sum.keywordPopuler : [];
    const positives = Array.isArray(sum.sorotanPositif) ? sum.sorotanPositif : [];
    const priorities = Array.isArray(sum.prioritasTindakLanjut) ? sum.prioritasTindakLanjut : [];

    els.aiMetaLine.textContent =
      'Dianalisis: ' + (result.analyzedCount || 0) + ' masukan (' + (result.filterLabel || 'Semua data') +
      ') • Model: ' + (result.model || '-') + ' • ' + formatDateId(result.generatedAt);
    els.btnCopyAiSummary.classList.remove('hidden');

    let html =
      '<div class="ai-exec-box"><strong>Ringkasan Eksekutif:</strong><br/>' +
      escapeHtml(sum.ringkasanEksekutif || '-') + '</div>';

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
        if (found) openTicketModal(found);
        else showGlobalAlert('Masukan contoh tersebut tidak ditemukan di daftar saat ini.', 'warn');
      });
    });
  }

  function copyAiSummary() {
    if (!state.lastAiResult) return;
    const r = state.lastAiResult;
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
      showGlobalAlert('Laporan rangkuman AI disalin ke clipboard.', 'success');
    }
  }

  // Utilities
  function findIdx(headers, names, fallback) {
    for (let i = 0; i < names.length; i++) {
      const pos = headers.indexOf(names[i]);
      if (pos !== -1) return pos;
    }
    return fallback;
  }

  function uniqueSorted(arr) {
    return Array.from(new Set(arr.filter(Boolean))).sort();
  }

  function statusBadgeHtml(status) {
    if (status === 'Selesai') return '<span class="badge badge-selesai">● Selesai</span>';
    if (status === 'Diproses') return '<span class="badge badge-diproses">● Diproses</span>';
    return '<span class="badge badge-baru">● Baru</span>';
  }

  function formatDateId(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) +
      ' ' + d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  }

  function formatDateShort(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function truncate(str, max) {
    const s = String(str || '');
    return s.length > max ? s.slice(0, max) + '…' : s;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showLoginAlert(msg, type) {
    els.loginAlert.className = 'alert alert-' + (type || 'danger');
    els.loginAlert.textContent = msg;
    els.loginAlert.classList.remove('hidden');
  }

  function hideLoginAlert() {
    els.loginAlert.classList.add('hidden');
  }

  function showGlobalAlert(msg, type) {
    els.globalAlert.className = 'alert alert-' + (type || 'success');
    els.globalAlert.textContent = msg;
    els.globalAlert.classList.remove('hidden');
    setTimeout(function () {
      els.globalAlert.classList.add('hidden');
    }, 5500);
  }

  init();
})();
