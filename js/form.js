(function () {
  'use strict';

  const TOTAL_QUESTIONS = 9;

  const KATEGORI_META = {
    'Asrama (umum)': { icon: '🏠', desc: 'Pengasuhan, kamar, makan & keseharian asrama' },
    'Sekolah (umum)': { icon: '📚', desc: 'KBM, guru, kurikulum & kegiatan belajar' },
    'Tatib': { icon: '📋', desc: 'Kedisiplinan, perizinan & tata tertib santri' },
    'Sarpra': { icon: '🛠️', desc: 'Fasilitas kelas, asrama, AC, Wi-Fi & kebersihan' },
    'Keuangan': { icon: '💳', desc: 'SPP, administrasi pembayaran & tagihan' },
    'PPDB': { icon: '🎓', desc: 'Penerimaan santri baru & informasi pendaftaran' },
    'Mutasi': { icon: '🔄', desc: 'Kepindahan santri & administrasi mutasi' }
  };

  const LOKASI_META = {
    'Anggaswangi': { icon: '🕌', desc: 'Kampus Anggaswangi, Sukodono' },
    'Sarirogo': { icon: '🏫', desc: 'Kampus Sarirogo, Sidoarjo' }
  };

  const UNIT_META = {
    'Putra (Banin)': { icon: '👦', desc: 'Unit Asrama & Kelas Santri Putra' },
    'Putri (Banat)': { icon: '👧', desc: 'Unit Asrama & Kelas Santri Putri' }
  };

  const PROGRAM_META = {
    'Bilingual': { icon: '🌐', desc: 'Program Penguatan Bahasa Arab & Inggris' },
    'Tahfidz': { icon: '📖', desc: 'Program Akselerasi Hafalan Al-Qur\'an' },
    'Umum (Khusus Kelas IX)': { icon: '🎯', desc: 'Program Reguler / Persiapan Kelulusan Kelas IX' }
  };

  const RATING_LABELS = {
    1: '1 Bintang (20%) — Sangat Kurang',
    2: '2 Bintang (40%) — Kurang',
    3: '3 Bintang (60%) — Cukup',
    4: '4 Bintang (80%) — Baik',
    5: '5 Bintang (100%) — Sangat Puas'
  };

  const state = {
    step: 0,
    config: {
      lokasiOptions: ['Anggaswangi', 'Sarirogo'],
      unitOptions: ['Putra (Banin)', 'Putri (Banat)'],
      programOptions: ['Bilingual', 'Tahfidz', 'Umum (Khusus Kelas IX)'],
      kelasOptions: ['VII', 'VIII', 'IX'],
      kategoriOptions: [
        'Asrama (umum)',
        'Sekolah (umum)',
        'Tatib',
        'Sarpra',
        'Keuangan',
        'PPDB',
        'Mutasi'
      ],
      allowImageUpload: true
    },
    form: {
      lokasi: '',
      unit: '',
      program: '',
      kelas: '',
      content: '',
      kritik: '',
      urgensi: 'Biasa',
      ratingBintang: 0,
      npsScore: null,
      nama: '',
      perluDihubungi: 'Tidak',
      noWhatsapp: '',
      imageBase64: '',
      imageName: '',
      imageMimeType: '',
      imageSizeLabel: ''
    },
    submitting: false
  };

  const els = {
    progressBarWrap: document.getElementById('progressBarWrap'),
    progressFill: document.getElementById('progressFill'),
    btnStart: document.getElementById('btnStart'),
    lokasiChoices: document.getElementById('lokasiChoices'),
    unitChoices: document.getElementById('unitChoices'),
    programChoices: document.getElementById('programChoices'),
    kelasChoices: document.getElementById('kelasChoices'),
    kategoriChoices: document.getElementById('kategoriChoices'),
    kritikHeading: document.getElementById('kritikHeading'),
    kritikSub: document.getElementById('kritikSub'),
    kritikInput: document.getElementById('kritikInput'),
    charCount: document.getElementById('charCount'),
    urgencyChoices: document.getElementById('urgencyChoices'),
    starsRow: document.getElementById('starsRow'),
    ratingCaption: document.getElementById('ratingCaption'),
    imageUploadSection: document.getElementById('imageUploadSection'),
    uploadDropZone: document.getElementById('uploadDropZone'),
    imageInput: document.getElementById('imageInput'),
    uploadPreview: document.getElementById('uploadPreview'),
    previewThumb: document.getElementById('previewThumb'),
    previewName: document.getElementById('previewName'),
    previewSize: document.getElementById('previewSize'),
    btnRemoveImg: document.getElementById('btnRemoveImg'),
    npsScale: document.getElementById('npsScale'),
    npsCaption: document.getElementById('npsCaption'),
    namaInput: document.getElementById('namaInput'),
    followupChoices: document.getElementById('followupChoices'),
    waBox: document.getElementById('waBox'),
    waInput: document.getElementById('waInput'),
    summaryGrid: document.getElementById('summaryGrid'),
    summaryKritik: document.getElementById('summaryKritik'),
    btnSubmit: document.getElementById('btnSubmit'),
    submitLabel: document.getElementById('submitLabel'),
    receiptId: document.getElementById('receiptId'),
    receiptMeta: document.getElementById('receiptMeta'),
    btnCopyId: document.getElementById('btnCopyId'),
    btnSubmitAnother: document.getElementById('btnSubmitAnother')
  };

  function init() {
    if (window.DAFIcareAPI.getApiUrl()) {
      loadRemoteConfig();
    }

    renderAllChoices();
    renderStars();
    renderNpsScale();
    bindEvents();
    goToStep(0);
  }

  async function loadRemoteConfig() {
    try {
      const remote = await window.DAFIcareAPI.call('getPublicConfig', {}, { noAuth: true });
      if (remote && typeof remote === 'object') {
        Object.assign(state.config, remote);
        if (remote.schoolName) {
          document.getElementById('brandSchool').textContent = remote.schoolName;
        }
        if (remote.allowImageUpload === false) {
          els.imageUploadSection.style.display = 'none';
        }
        renderAllChoices();
      }
    } catch (err) {
      // Gunakan opsi default
    }
  }

  function renderAllChoices() {
    renderChoiceGroup(els.lokasiChoices, state.config.lokasiOptions, 'lokasi', LOKASI_META, true);
    renderChoiceGroup(els.unitChoices, state.config.unitOptions, 'unit', UNIT_META, true);
    renderChoiceGroup(els.programChoices, state.config.programOptions, 'program', PROGRAM_META, true);
    renderChoiceGroup(
      els.kelasChoices,
      state.config.kelasOptions,
      'kelas',
      {},
      true,
      function (val) {
        return { icon: '🎒', title: 'Kelas ' + val, desc: 'Jenjang ' + val + ' SMP' };
      }
    );
    renderChoiceGroup(els.kategoriChoices, state.config.kategoriOptions, 'content', KATEGORI_META, true);
  }

  function renderChoiceGroup(container, options, fieldKey, metaMap, autoAdvance, customMapper) {
    container.innerHTML = '';
    options.forEach(function (val, idx) {
      const custom = customMapper ? customMapper(val) : null;
      const meta = metaMap[val] || {};
      const title = (custom && custom.title) || val;
      const icon = (custom && custom.icon) || meta.icon || '📌';
      const desc = (custom && custom.desc) || meta.desc || '';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-card' + (state.form[fieldKey] === val ? ' selected' : '');
      btn.innerHTML =
        '<span class="choice-icon">' + escapeHtml(icon) + '</span>' +
        '<span class="choice-body">' +
          '<span class="choice-title">' + escapeHtml(title) + '</span>' +
          (desc ? '<span class="choice-sub">' + escapeHtml(desc) + '</span>' : '') +
        '</span>' +
        '<span class="choice-key">' + (idx + 1) + '</span>';

      btn.addEventListener('click', function () {
        state.form[fieldKey] = val;
        Array.from(container.children).forEach(function (el) {
          el.classList.remove('selected');
        });
        btn.classList.add('selected');
        hideStepError(state.step);

        if (autoAdvance) {
          setTimeout(function () {
            if (validateStep(state.step)) {
              goToStep(state.step + 1);
            }
          }, 190);
        }
      });

      container.appendChild(btn);
    });
  }

  function renderStars() {
    els.starsRow.innerHTML = '';
    for (let i = 1; i <= 5; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'star-btn';
      btn.dataset.val = String(i);
      btn.setAttribute('aria-label', i + ' Bintang');
      btn.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true">' +
          '<path d="M12 2.25l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.15l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.25z"/>' +
        '</svg>';

      btn.addEventListener('mouseenter', function () { highlightStars(i, true); });
      btn.addEventListener('mouseleave', function () { highlightStars(state.form.ratingBintang, false); });
      btn.addEventListener('click', function () {
        state.form.ratingBintang = i;
        highlightStars(i, false);
        els.ratingCaption.textContent = RATING_LABELS[i];
        els.ratingCaption.classList.remove('empty');
        hideStepError(7);
      });
      els.starsRow.appendChild(btn);
    }
  }

  function highlightStars(count, isHover) {
    const buttons = els.starsRow.querySelectorAll('.star-btn');
    buttons.forEach(function (btn, idx) {
      const active = idx < count;
      btn.classList.toggle('active', !isHover && active);
      btn.classList.toggle('hovered', isHover && active);
    });
  }

  function renderNpsScale() {
    els.npsScale.innerHTML = '';
    for (let n = 0; n <= 10; n++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nps-btn';
      btn.textContent = String(n);
      btn.dataset.nps = String(n);

      btn.addEventListener('click', function () {
        state.form.npsScore = n;
        Array.from(els.npsScale.children).forEach(function (el) {
          el.classList.remove('selected', 'detractor', 'passive', 'promoter');
        });
        const tier = n >= 9 ? 'promoter' : (n >= 7 ? 'passive' : 'detractor');
        btn.classList.add('selected', tier);

        const label = n >= 9
          ? (n + '/10 — Sangat Merekomendasikan')
          : (n >= 7 ? (n + '/10 — Cukup Puas') : (n + '/10 — Perlu Banyak Perbaikan'));
        els.npsCaption.textContent = label;
        els.npsCaption.classList.remove('empty');
        hideStepError(8);
      });

      els.npsScale.appendChild(btn);
    }
  }

  function bindEvents() {
    els.btnStart.addEventListener('click', function () {
      goToStep(1);
    });

    document.querySelectorAll('[data-prev]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (state.step > 0) goToStep(state.step - 1);
      });
    });

    document.querySelectorAll('[data-next]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (validateStep(state.step)) {
          goToStep(state.step + 1);
        }
      });
    });

    els.kritikInput.addEventListener('input', function () {
      state.form.kritik = els.kritikInput.value;
      els.charCount.textContent = els.kritikInput.value.length + ' / 2000';
      if (state.form.kritik.trim().length >= 5) {
        hideStepError(6);
      }
    });

    els.urgencyChoices.querySelectorAll('.urgency-pill').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.form.urgensi = btn.dataset.urgency || 'Biasa';
        els.urgencyChoices.querySelectorAll('.urgency-pill').forEach(function (b) {
          b.classList.remove('selected');
        });
        btn.classList.add('selected');
      });
    });

    els.namaInput.addEventListener('input', function () {
      state.form.nama = els.namaInput.value;
      renderSummary();
    });

    els.followupChoices.querySelectorAll('[data-followup]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const val = btn.dataset.followup === 'Ya' ? 'Ya' : 'Tidak';
        state.form.perluDihubungi = val;
        els.followupChoices.querySelectorAll('[data-followup]').forEach(function (b) {
          b.classList.remove('selected');
        });
        btn.classList.add('selected');

        const showWa = val === 'Ya';
        els.waBox.classList.toggle('show', showWa);
        if (showWa) {
          setTimeout(function () { els.waInput.focus(); }, 150);
        } else {
          state.form.noWhatsapp = '';
          els.waInput.value = '';
        }
        hideStepError(9);
        renderSummary();
      });
    });

    els.waInput.addEventListener('input', function () {
      state.form.noWhatsapp = els.waInput.value;
      hideStepError(9);
      renderSummary();
    });

    // Image upload events
    els.uploadDropZone.addEventListener('click', function () { els.imageInput.click(); });
    els.uploadDropZone.addEventListener('dragover', function (e) {
      e.preventDefault();
      els.uploadDropZone.classList.add('dragover');
    });
    els.uploadDropZone.addEventListener('dragleave', function () {
      els.uploadDropZone.classList.remove('dragover');
    });
    els.uploadDropZone.addEventListener('drop', function (e) {
      e.preventDefault();
      els.uploadDropZone.classList.remove('dragover');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleImageFile(e.dataTransfer.files[0]);
      }
    });
    els.imageInput.addEventListener('change', function () {
      if (els.imageInput.files && els.imageInput.files[0]) {
        handleImageFile(els.imageInput.files[0]);
      }
    });
    els.btnRemoveImg.addEventListener('click', function (e) {
      e.stopPropagation();
      clearImage();
    });

    els.btnSubmit.addEventListener('click', submitForm);

    els.btnCopyId.addEventListener('click', function () {
      const txt = els.receiptId.textContent.replace(/^#/, '');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt);
        els.btnCopyId.textContent = 'Disalin!';
        setTimeout(function () { els.btnCopyId.textContent = 'Salin'; }, 1800);
      }
    });

    els.btnSubmitAnother.addEventListener('click', resetForm);

    // Keyboard shortcuts
    document.addEventListener('keydown', function (e) {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'TEXTAREA' || tag === 'INPUT') {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && state.step === 6) {
          e.preventDefault();
          if (validateStep(6)) goToStep(7);
        }
        return;
      }

      if (e.key === 'Enter') {
        if (state.step === 0) {
          e.preventDefault();
          goToStep(1);
        } else if (state.step >= 1 && state.step <= 8) {
          e.preventDefault();
          if (validateStep(state.step)) goToStep(state.step + 1);
        }
        return;
      }

      if (state.step >= 1 && state.step <= 5 && /^[1-7]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        const pane = document.querySelector('.step-pane[data-step="' + state.step + '"]');
        const cards = pane ? pane.querySelectorAll('.choice-card') : [];
        if (cards[idx]) cards[idx].click();
      }
    });
  }

  function handleImageFile(file) {
    if (!file.type || !file.type.startsWith('image/')) {
      showStepError(7, 'File harus berupa gambar (JPG, PNG, atau WebP).');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      showStepError(7, 'Ukuran file terlalu besar (maksimal 15 MB sebelum kompresi).');
      return;
    }

    hideStepError(7);
    compressImage(file, 1280, 0.78)
      .then(function (result) {
        state.form.imageBase64 = result.dataUrl;
        state.form.imageName = file.name;
        state.form.imageMimeType = 'image/jpeg';
        state.form.imageSizeLabel = Math.max(1, Math.round(result.byteSize / 1024)) + ' KB';

        els.previewThumb.src = result.dataUrl;
        els.previewName.textContent = file.name;
        els.previewSize.textContent = state.form.imageSizeLabel + ' (siap unggah)';
        els.uploadPreview.classList.add('show');
      })
      .catch(function () {
        showStepError(7, 'Gagal memproses foto. Silakan pilih foto lain.');
      });
  }

  function compressImage(file, maxDim, quality) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = function (ev) {
        const img = new Image();
        img.onerror = reject;
        img.onload = function () {
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);

          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          const base64Len = dataUrl.split(',')[1].length;
          const byteSize = Math.round((base64Len * 3) / 4);
          resolve({ dataUrl: dataUrl, byteSize: byteSize });
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function clearImage() {
    state.form.imageBase64 = '';
    state.form.imageName = '';
    state.form.imageMimeType = '';
    state.form.imageSizeLabel = '';
    els.imageInput.value = '';
    els.previewThumb.src = '';
    els.uploadPreview.classList.remove('show');
  }

  function goToStep(stepNum) {
    state.step = stepNum;
    document.querySelectorAll('.step-pane').forEach(function (pane) {
      pane.classList.toggle('active', Number(pane.dataset.step) === stepNum);
    });

    if (stepNum === 0) {
      els.progressBarWrap.classList.add('hidden');
      els.progressBarWrap.setAttribute('aria-valuenow', '0');
      els.progressFill.style.width = '0%';
    } else if (stepNum >= 1 && stepNum <= TOTAL_QUESTIONS) {
      const pct = Math.round((stepNum / TOTAL_QUESTIONS) * 100);
      els.progressBarWrap.classList.remove('hidden');
      els.progressBarWrap.setAttribute('aria-valuenow', String(pct));
      els.progressFill.style.width = pct + '%';
    } else {
      els.progressBarWrap.classList.remove('hidden');
      els.progressBarWrap.setAttribute('aria-valuenow', '100');
      els.progressFill.style.width = '100%';
    }

    if (stepNum === 6) {
      if (state.form.content) {
        els.kritikHeading.textContent = 'Masukan untuk bidang ' + state.form.content;
        els.kritikSub.textContent =
          'Sampaikan kritik, saran, atau apresiasi terkait ' + state.form.content +
          (state.form.lokasi ? ' di kampus ' + state.form.lokasi : '') +
          (state.form.unit ? ' (' + state.form.unit + ')' : '') + '.';
      }
      setTimeout(function () { els.kritikInput.focus(); }, 180);
    }

    if (stepNum === 9) {
      renderSummary();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function validateStep(stepNum) {
    hideStepError(stepNum);
    if (stepNum === 1 && !state.form.lokasi) {
      showStepError(1, 'Silakan pilih lokasi pesantren terlebih dahulu.');
      return false;
    }
    if (stepNum === 2 && !state.form.unit) {
      showStepError(2, 'Silakan pilih unit santri Putra atau Putri.');
      return false;
    }
    if (stepNum === 3 && !state.form.program) {
      showStepError(3, 'Silakan pilih program pendidikan ananda.');
      return false;
    }
    if (stepNum === 4 && !state.form.kelas) {
      showStepError(4, 'Silakan pilih jenjang kelas ananda.');
      return false;
    }
    if (stepNum === 5 && !state.form.content) {
      showStepError(5, 'Silakan pilih bidang layanan yang ingin disampaikan.');
      return false;
    }
    if (stepNum === 6) {
      const text = els.kritikInput.value.trim();
      state.form.kritik = text;
      if (text.length < 5) {
        showStepError(6, 'Mohon tulis masukan atau keluhan minimal 5 karakter.');
        els.kritikInput.focus();
        return false;
      }
    }
    if (stepNum === 7 && (!state.form.ratingBintang || state.form.ratingBintang < 1)) {
      showStepError(7, 'Silakan pilih rating bintang 1 sampai 5 terlebih dahulu.');
      return false;
    }
    if (stepNum === 8 && (state.form.npsScore === null || state.form.npsScore < 0)) {
      showStepError(8, 'Silakan pilih angka 0 sampai 10 untuk rekomendasi SMP DAFI.');
      return false;
    }
    if (stepNum === 9 && state.form.perluDihubungi === 'Ya') {
      const digits = els.waInput.value.replace(/\D+/g, '');
      if (digits.length < 9) {
        showStepError(9, 'Mohon isi nomor WhatsApp yang valid (minimal 9 digit).');
        els.waInput.focus();
        return false;
      }
    }
    return true;
  }

  function showStepError(stepNum, msg) {
    const el = document.getElementById('errStep' + stepNum);
    if (el) {
      el.textContent = msg;
      el.classList.add('show');
    }
  }

  function hideStepError(stepNum) {
    const el = document.getElementById('errStep' + stepNum);
    if (el) {
      el.textContent = '';
      el.classList.remove('show');
    }
  }

  function renderSummary() {
    const starsText = '★'.repeat(state.form.ratingBintang) + '☆'.repeat(5 - state.form.ratingBintang);
    const pct = state.form.ratingBintang * 20;
    const namaText = state.form.nama.trim() || 'Anonim';
    const fotoText = state.form.imageBase64 ? ('Terlampir (' + state.form.imageSizeLabel + ')') : 'Tidak ada';
    const waText = state.form.perluDihubungi === 'Ya'
      ? ('Ya (' + (els.waInput.value.trim() || '-') + ')')
      : 'Tidak perlu';

    els.summaryGrid.innerHTML =
      '<div class="summary-item"><span>Lokasi &amp; Unit</span><strong>' + escapeHtml(state.form.lokasi) + ' • ' + escapeHtml(state.form.unit) + '</strong></div>' +
      '<div class="summary-item"><span>Program &amp; Kelas</span><strong>' + escapeHtml(state.form.program) + ' • Kelas ' + escapeHtml(state.form.kelas) + '</strong></div>' +
      '<div class="summary-item"><span>Kategori &amp; Urgensi</span><strong>' + escapeHtml(state.form.content) + ' (' + escapeHtml(state.form.urgensi) + ')</strong></div>' +
      '<div class="summary-item"><span>Penilaian &amp; NPS</span><strong>' + starsText + ' (' + pct + '%) • NPS ' + state.form.npsScore + '/10</strong></div>' +
      '<div class="summary-item"><span>Pengirim</span><strong>' + escapeHtml(namaText) + '</strong></div>' +
      '<div class="summary-item"><span>Tindak Lanjut WA</span><strong>' + escapeHtml(waText) + '</strong></div>' +
      '<div class="summary-item"><span>Lampiran Foto</span><strong>' + escapeHtml(fotoText) + '</strong></div>';

    const previewKritik = state.form.kritik.trim();
    els.summaryKritik.innerHTML = '<strong>Isi Masukan:</strong><br/>' + escapeHtml(previewKritik).replace(/\n/g, '<br/>');
  }

  async function submitForm() {
    if (state.submitting) return;
    if (!validateStep(9)) return;

    state.submitting = true;
    els.btnSubmit.disabled = true;
    els.submitLabel.innerHTML = '<span class="spinner"></span> Mengirim Masukan...';

    try {
      const payload = {
        lokasi: state.form.lokasi,
        unit: state.form.unit,
        program: state.form.program,
        kelas: state.form.kelas,
        content: state.form.content,
        kritik: state.form.kritik.trim(),
        urgensi: state.form.urgensi,
        ratingBintang: state.form.ratingBintang,
        npsScore: state.form.npsScore,
        nama: els.namaInput.value.trim(),
        perluDihubungi: state.form.perluDihubungi,
        noWhatsapp: state.form.perluDihubungi === 'Ya' ? els.waInput.value.trim() : '',
        imageBase64: state.form.imageBase64 || '',
        imageName: state.form.imageName || '',
        imageMimeType: state.form.imageMimeType || ''
      };

      const res = await window.DAFIcareAPI.call('submitFeedback', payload, { noAuth: true });
      els.receiptId.textContent = '#' + (res.id || '--------');
      const dt = res.dateTime ? new Date(res.dateTime).toLocaleString('id-ID') : new Date().toLocaleString('id-ID');
      els.receiptMeta.textContent =
        'Tercatat pada ' + dt + ' • Rating: ' + res.ratingBintang + '/5 (' + res.ratingPersen + '%) • NPS: ' + res.npsScore + '/10';

      goToStep(10);
    } catch (err) {
      showStepError(9, err.message || 'Gagal mengirim masukan. Silakan coba lagi.');
    } finally {
      state.submitting = false;
      els.btnSubmit.disabled = false;
      els.submitLabel.textContent = 'Kirim Masukan Sekarang';
    }
  }

  function resetForm() {
    state.form = {
      lokasi: '',
      unit: '',
      program: '',
      kelas: '',
      content: '',
      kritik: '',
      urgensi: 'Biasa',
      ratingBintang: 0,
      npsScore: null,
      nama: '',
      perluDihubungi: 'Tidak',
      noWhatsapp: '',
      imageBase64: '',
      imageName: '',
      imageMimeType: '',
      imageSizeLabel: ''
    };
    els.kritikInput.value = '';
    els.charCount.textContent = '0 / 2000';
    els.namaInput.value = '';
    els.waInput.value = '';
    els.waBox.classList.remove('show');
    els.urgencyChoices.querySelectorAll('.urgency-pill').forEach(function (b) {
      b.classList.toggle('selected', b.dataset.urgency === 'Biasa');
    });
    els.followupChoices.querySelectorAll('[data-followup]').forEach(function (b) {
      b.classList.toggle('selected', b.dataset.followup === 'Tidak');
    });
    clearImage();
    highlightStars(0, false);
    els.ratingCaption.textContent = 'Ketuk bintang untuk memberi nilai';
    els.ratingCaption.classList.add('empty');
    els.npsScale.querySelectorAll('.nps-btn').forEach(function (b) {
      b.classList.remove('selected', 'detractor', 'passive', 'promoter');
    });
    els.npsCaption.textContent = 'Pilih angka 0 sampai 10';
    els.npsCaption.classList.add('empty');
    renderAllChoices();
    goToStep(0);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  init();
})();
