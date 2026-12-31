/**
 * DAFIcare — Executive PDF Report Generator
 * Menggunakan jsPDF + jsPDF-AutoTable + offscreen Chart.js (selalu mode terang A4).
 * Dipakai bersama oleh ringkasan.html dan admin.html.
 */
(function (global) {
  'use strict';

  const PRIMARY_RGB = [220, 38, 38];   // #DC2626
  const TEXT_RGB = [15, 23, 42];       // #0F172A
  const MUTED_RGB = [71, 85, 105];     // #475569
  const SUBTLE_RGB = [100, 116, 139];  // #64748B
  const BORDER_RGB = [226, 232, 240];  // #E2E8F0
  const SOFT_BG_RGB = [248, 250, 252]; // #F8FAFC
  const GREEN_RGB = [5, 150, 105];     // #059669
  const AMBER_RGB = [217, 119, 6];     // #D97706

  // Plugin putih untuk canvas chart agar tidak transparan/hitam pada PDF
  const WHITE_BG_PLUGIN = {
    id: 'daficarePdfWhiteBg',
    beforeDraw: function (chart) {
      const ctx = chart.canvas.getContext('2d');
      ctx.save();
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, chart.width, chart.height);
      ctx.restore();
    }
  };

  // Bersihkan karakter non-Latin-1 (emoji dll.) agar tidak rusak pada font Helvetica jsPDF
  function cleanPdfText(input) {
    if (input === null || input === undefined) return '';
    return String(input)
      .replace(/[\r\n\t]+/g, ' ')
      .replace(/[•·]/g, ' | ')
      .replace(/[–—]/g, '-')
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/…/g, '...')
      .replace(/★/g, ' bintang')
      // Hapus emoji & karakter di luar kisaran Latin-1 dasar
      .replace(/[^\x20-\x7E\xA0-\xFF]/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  function truncate(str, max) {
    const s = cleanPdfText(str);
    return s.length > max ? (s.slice(0, max - 3).trim() + '...') : s;
  }

  function limitWords(str, maxWords) {
    const s = cleanPdfText(str);
    const words = s.split(/\s+/).filter(Boolean);
    if (words.length <= maxWords) return s;

    let sliced = words.slice(0, maxWords).join(' ');
    // Jangan biarkan tanda kurung "(" terbuka tanpa penutup ")"
    const openIdx = sliced.lastIndexOf('(');
    const closeIdx = sliced.lastIndexOf(')');
    if (openIdx !== -1 && openIdx > closeIdx) {
      sliced = sliced.slice(0, openIdx).trim();
    }
    // Jika terpotong di tengah bagian setelah " / ", potong sebelum " / "
    const slashIdx = sliced.lastIndexOf(' / ');
    if (slashIdx > 8) {
      sliced = sliced.slice(0, slashIdx).trim();
    }
    // Bersihkan tanda baca atau kata hubung menggantung di akhir
    sliced = sliced.replace(/[\s,;:\/\-&]+$/, '');
    sliced = sliced.replace(/\s+(dan|atau|serta|di|ke|dari|yang|untuk|&|\/)$/i, '');
    return sliced.trim();
  }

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

  function uniqueSorted(arr) {
    return Array.from(new Set(arr.filter(Boolean))).sort();
  }

  function loadLogoDataUrl(src) {
    return new Promise(function (resolve) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || img.width || 128;
          canvas.height = img.naturalHeight || img.height || 128;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL('image/png'));
        } catch (e) {
          resolve(null);
        }
      };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function renderOffscreenChart(config, widthPx, heightPx) {
    if (typeof Chart === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = widthPx;
    canvas.height = heightPx;
    canvas.style.position = 'fixed';
    canvas.style.left = '-10000px';
    canvas.style.top = '0';
    canvas.style.width = widthPx + 'px';
    canvas.style.height = heightPx + 'px';
    document.body.appendChild(canvas);

    const clonedOpts = Object.assign({}, config.options || {}, {
      responsive: false,
      animation: false,
      devicePixelRatio: 2
    });

    let instance = null;
    try {
      instance = new Chart(canvas.getContext('2d'), {
        type: config.type,
        data: config.data,
        options: clonedOpts,
        plugins: [WHITE_BG_PLUGIN]
      });
      return canvas.toDataURL('image/png', 1.0);
    } catch (e) {
      return null;
    } finally {
      if (instance) instance.destroy();
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    }
  }

  function buildLightChartImages(rows, kwResult) {
    const tickColor = '#334155';
    const gridColor = 'rgba(203, 213, 225, 0.75)';
    const Analytics = global.DAFIcareAnalytics;
    const images = {};

    // 0. Keyword horizontal bar chart
    if (kwResult && kwResult.items && kwResult.items.length) {
      const kwItems = kwResult.items;
      const isTopicMode = kwResult.mode === 'topic';
      const kwHeight = Math.max(280, kwItems.length * (isTopicMode ? 40 : 28) + 64);
      images.keywords = {
        dataUrl: renderOffscreenChart({
          type: 'bar',
          data: {
            labels: kwItems.map(function (it) {
              const lbl = cleanPdfText(it.label);
              return Analytics && Analytics.wrapChartLabel ? Analytics.wrapChartLabel(lbl, 40) : lbl;
            }),
            datasets: [{
              label: 'Jumlah Masukan',
              data: kwItems.map(function (it) { return it.ticketCount; }),
              backgroundColor: kwItems.map(function (it) {
                return Analytics ? Analytics.sentimentColor(it.sentiment, false) : '#DC2626';
              }),
              borderRadius: 4,
              maxBarThickness: 20
            }]
          },
          options: {
            indexAxis: 'y',
            plugins: { legend: { display: false } },
            layout: { padding: { top: 8, right: 20, bottom: 6, left: 6 } },
            scales: {
              x: {
                beginAtZero: true,
                ticks: { precision: 0, color: tickColor, font: { size: 11 } },
                grid: { color: gridColor },
                title: { display: true, text: 'Jumlah Masukan Unik', color: tickColor, font: { size: 11, weight: 'bold' } }
              },
              y: {
                ticks: { color: tickColor, font: { size: 10.5, weight: '600' }, autoSkip: false },
                grid: { display: false }
              }
            }
          }
        }, 900, kwHeight),
        aspect: kwHeight / 900
      };
    }

    // 1. Kategori
    const catMap = {};
    rows.forEach(function (r) {
      const k = r.content || 'Lainnya';
      catMap[k] = (catMap[k] || 0) + 1;
    });
    const catKeys = Object.keys(catMap).sort(function (a, b) { return catMap[b] - catMap[a]; });
    images.kategori = renderOffscreenChart({
      type: 'bar',
      data: {
        labels: catKeys.map(cleanPdfText),
        datasets: [{
          label: 'Jumlah',
          data: catKeys.map(function (k) { return catMap[k]; }),
          backgroundColor: '#DC2626',
          borderRadius: 4
        }]
      },
      options: {
        indexAxis: 'y',
        plugins: { legend: { display: false } },
        scales: {
          x: { beginAtZero: true, ticks: { precision: 0, color: tickColor, font: { size: 11 } }, grid: { color: gridColor } },
          y: { ticks: { color: tickColor, font: { size: 11 }, autoSkip: false }, grid: { display: false } }
        }
      }
    }, 520, 340);

    // 2. Trend bulanan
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
    images.trend = renderOffscreenChart({
      type: 'bar',
      data: {
        labels: monthKeys,
        datasets: [
          { label: 'Jumlah', data: monthKeys.map(function (k) { return monthMap[k].count; }), backgroundColor: 'rgba(220,38,38,0.82)', borderRadius: 4, yAxisID: 'y' },
          { type: 'line', label: 'Kepuasan (%)', data: monthKeys.map(function (k) { return Math.round(monthMap[k].pctSum / monthMap[k].count); }), borderColor: '#D97706', backgroundColor: '#D97706', tension: 0.3, yAxisID: 'y1' }
        ]
      },
      options: {
        plugins: { legend: { labels: { color: tickColor, font: { size: 11 } } } },
        scales: {
          x: { ticks: { color: tickColor, font: { size: 10 } }, grid: { display: false } },
          y: { beginAtZero: true, position: 'left', ticks: { precision: 0, color: tickColor, font: { size: 10 } }, grid: { color: gridColor } },
          y1: { min: 0, max: 100, position: 'right', ticks: { color: tickColor, font: { size: 10 } }, grid: { drawOnChartArea: false } }
        }
      }
    }, 520, 340);

    // 3. Lokasi x Program
    const lokList = uniqueSorted(rows.map(function (r) { return r.lokasi; }));
    const progList = uniqueSorted(rows.map(function (r) { return r.program; }));
    const palette = ['#DC2626', '#E11D48', '#D97706', '#475569'];
    images.lokasiProgram = renderOffscreenChart({
      type: 'bar',
      data: {
        labels: lokList.map(cleanPdfText),
        datasets: progList.map(function (prog, idx) {
          return {
            label: cleanPdfText(prog),
            data: lokList.map(function (lok) {
              return rows.filter(function (r) { return r.lokasi === lok && r.program === prog; }).length;
            }),
            backgroundColor: palette[idx % palette.length],
            borderRadius: 4
          };
        })
      },
      options: {
        plugins: { legend: { labels: { color: tickColor, font: { size: 10 } } } },
        scales: {
          x: { ticks: { color: tickColor, font: { size: 11 } }, grid: { display: false } },
          y: { beginAtZero: true, ticks: { precision: 0, color: tickColor, font: { size: 10 } }, grid: { color: gridColor } }
        }
      }
    }, 520, 340);

    // 4. Rating doughnut
    const buckets = [0, 0, 0, 0, 0];
    rows.forEach(function (r) {
      const rawStar = Number(r.ratingBintang);
      if (!Number.isFinite(rawStar) || rawStar <= 0) return;
      buckets[Math.max(1, Math.min(5, Math.round(rawStar))) - 1]++;
    });
    images.rating = renderOffscreenChart({
      type: 'doughnut',
      data: {
        labels: ['5 Bintang (90-100%)', '4 Bintang (70-89%)', '3 Bintang (50-69%)', '2 Bintang (30-49%)', '1 Bintang (<30%)'],
        datasets: [{
          data: [buckets[4], buckets[3], buckets[2], buckets[1], buckets[0]],
          backgroundColor: ['#059669', '#34D399', '#F59E0B', '#E11D48', '#DC2626'],
          borderWidth: 1,
          borderColor: '#FFFFFF'
        }]
      },
      options: {
        plugins: { legend: { position: 'right', labels: { color: tickColor, font: { size: 10 }, boxWidth: 12 } } }
      }
    }, 520, 340);

    // 5. Urgensi
    const urgLevels = [
      { key: 'Darurat', label: 'Mendesak / Darurat', color: '#DC2626' },
      { key: 'Segera', label: 'Segera', color: '#D97706' },
      { key: 'Biasa', label: 'Biasa', color: '#059669' },
      { key: '', label: 'Tidak Tercantum', color: '#94A3B8' }
    ];
    images.urgensi = renderOffscreenChart({
      type: 'bar',
      data: {
        labels: urgLevels.map(function (u) { return u.label; }),
        datasets: [{
          label: 'Jumlah',
          data: urgLevels.map(function (u) {
            return rows.filter(function (r) { return (r.urgensi || '') === u.key; }).length;
          }),
          backgroundColor: urgLevels.map(function (u) { return u.color; }),
          borderRadius: 4
        }]
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: tickColor, font: { size: 10 } }, grid: { display: false } },
          y: { beginAtZero: true, ticks: { precision: 0, color: tickColor, font: { size: 10 } }, grid: { color: gridColor } }
        }
      }
    }, 520, 340);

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
    images.nps = renderOffscreenChart({
      type: 'doughnut',
      data: {
        labels: npsTotal > 0 ? ['Sangat Puas (9-10)', 'Cukup (7-8)', 'Kurang (0-6)'] : ['Belum Ada Data'],
        datasets: [{
          data: npsTotal > 0 ? [npsProm, npsPass, npsDet] : [1],
          backgroundColor: npsTotal > 0 ? ['#059669', '#F59E0B', '#DC2626'] : ['#CBD5E1'],
          borderWidth: 1,
          borderColor: '#FFFFFF'
        }]
      },
      options: {
        plugins: { legend: { position: 'right', labels: { color: tickColor, font: { size: 10 }, boxWidth: 12 } } }
      }
    }, 520, 340);

    return images;
  }

  function drawSectionTitle(doc, text, x, y, width) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor.apply(doc, TEXT_RGB);
    doc.text(cleanPdfText(text), x, y);
    doc.setDrawColor.apply(doc, PRIMARY_RGB);
    doc.setLineWidth(0.7);
    doc.line(x, y + 2.2, x + 26, y + 2.2);
    doc.setDrawColor.apply(doc, BORDER_RGB);
    doc.setLineWidth(0.25);
    doc.line(x + 26, y + 2.2, x + width, y + 2.2);
    return y + 7.5;
  }

  function drawKpiCard(doc, x, y, w, h, label, value, sub, valueColor, accentColor) {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor.apply(doc, BORDER_RGB);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, w, h, 2.5, 2.5, 'FD');

    // Aksen garis tipis di bagian atas kartu
    doc.setFillColor.apply(doc, accentColor || PRIMARY_RGB);
    doc.rect(x + 2.5, y, w - 5, 1.1, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor.apply(doc, SUBTLE_RGB);
    doc.text(cleanPdfText(label).toUpperCase(), x + 4, y + 6.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15.5);
    doc.setTextColor.apply(doc, valueColor || TEXT_RGB);
    doc.text(cleanPdfText(value), x + 4, y + 14.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.9);
    doc.setTextColor.apply(doc, MUTED_RGB);
    const lines = doc.splitTextToSize(cleanPdfText(sub), w - 8);
    doc.text(lines.slice(0, 2), x + 4, y + 19.2);
  }

  function sentimentTextRgb(val) {
    const s = String(val || '').toLowerCase();
    if (s.indexOf('keluhan') !== -1) return PRIMARY_RGB;
    if (s.indexOf('campuran') !== -1) return [234, 88, 12];
    if (s.indexOf('apresiasi') !== -1) return GREEN_RGB;
    if (s.indexOf('saran') !== -1) return AMBER_RGB;
    return TEXT_RGB;
  }

  function statusTextRgb(val) {
    const s = String(val || '').toLowerCase();
    if (s === 'selesai') return GREEN_RGB;
    if (s === 'diproses') return AMBER_RGB;
    if (s === 'baru') return [37, 99, 235];
    return TEXT_RGB;
  }

  function drawCenteredLegend(doc, items, x, y, width) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    const swatchSize = 3;
    const labelGap = 1.8;
    const itemGap = 7.5;

    const widths = items.map(function (it) {
      return swatchSize + labelGap + doc.getTextWidth(it.label);
    });
    const totalW = widths.reduce(function (a, b) { return a + b; }, 0) + itemGap * (items.length - 1);

    let lx = x + (width - totalW) / 2;
    items.forEach(function (it, idx) {
      doc.setFillColor.apply(doc, it.rgb);
      doc.roundedRect(lx, y - 2.4, swatchSize, swatchSize, 0.7, 0.7, 'F');
      doc.setTextColor.apply(doc, MUTED_RGB);
      doc.text(it.label, lx + swatchSize + labelGap, y);
      lx += widths[idx] + itemGap;
    });
  }

  function addFooters(doc, generatedLabel) {
    const pageCount = doc.internal.getNumberOfPages();
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    for (let p = 1; p <= pageCount; p++) {
      doc.setPage(p);
      doc.setDrawColor.apply(doc, BORDER_RGB);
      doc.setLineWidth(0.25);
      doc.line(14, pageH - 11, pageW - 14, pageH - 11);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor.apply(doc, SUBTLE_RGB);
      doc.text('DAFIcare - SMP DAFI Pesantren Al Qur\'an  |  ' + generatedLabel, 14, pageH - 6.5);
      doc.text('Halaman ' + p + ' dari ' + pageCount, pageW - 14, pageH - 6.5, { align: 'right' });
    }
  }

  /**
   * Menghasilkan dan mengunduh PDF Laporan Ringkasan Eksekutif A4.
   */
  async function downloadSummaryPdf(options) {
    const opts = options || {};
    if (!global.jspdf || !global.jspdf.jsPDF) {
      throw new Error('Library PDF (jsPDF) belum termuat. Periksa koneksi internet lalu muat ulang halaman.');
    }

    const { jsPDF } = global.jspdf;
    const rows = Array.isArray(opts.filtered) ? opts.filtered : [];
    const totalAll = Array.isArray(opts.responses) ? opts.responses.length : rows.length;
    const Analytics = global.DAFIcareAnalytics;

    if (!rows.length) {
      throw new Error('Tidak ada data pada filter saat ini untuk diekspor ke PDF.');
    }

    const kwMode = opts.kwMode || 'topic';
    const kwSentiment = opts.kwSentiment || 'all';
    const kwLimit = Number(opts.kwLimit) || 12;
    const kwResult = Analytics
      ? Analytics.analyzeKeywords(rows, { mode: kwMode, limit: kwLimit, sentimentFilter: kwSentiment })
      : null;

    const stats = Analytics ? Analytics.computeStatsSummary(rows) : null;
    const baru = stats ? stats.byStatus.Baru : 0;
    const diproses = stats ? stats.byStatus.Diproses : 0;
    const selesai = stats ? stats.byStatus.Selesai : 0;
    const donePct = rows.length ? Math.round((selesai / rows.length) * 100) : 0;

    const logoDataUrl = await loadLogoDataUrl('assets/logo-dafi.png');
    const charts = buildLightChartImages(rows, kwResult);

    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const M = 14;
    const CW = pageW - M * 2;
    const now = new Date();
    const generatedLabel = formatDateId(now.toISOString());

    // =========================================================================
    // HALAMAN 1: HEADER, KPI, STATUS & TOPIK UTAMA
    // =========================================================================
    doc.setFillColor.apply(doc, PRIMARY_RGB);
    doc.rect(0, 0, pageW, 4, 'F');

    let headerTextX = M;
    if (logoDataUrl) {
      doc.addImage(logoDataUrl, 'PNG', M, 8.5, 14, 14);
      headerTextX = M + 17.5;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16.5);
    doc.setTextColor.apply(doc, TEXT_RGB);
    doc.text(cleanPdfText(opts.title || 'Laporan Ringkasan Eksekutif'), headerTextX, 14.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor.apply(doc, MUTED_RGB);
    doc.text('DAFIcare - SMP DAFI Pesantren Al Qur\'an  |  Aspirasi & Evaluasi Wali Santri', headerTextX, 19.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor.apply(doc, SUBTLE_RGB);
    doc.text(formatDateShort(now.toISOString()), pageW - M, 14.5, { align: 'right' });
    doc.text(rows.length + ' masukan', pageW - M, 19.5, { align: 'right' });

    // Garis pemisah header
    doc.setDrawColor.apply(doc, BORDER_RGB);
    doc.setLineWidth(0.35);
    doc.line(M, 25.5, pageW - M, 25.5);

    let y = 30.5;

    // Tampilkan cakupan data hanya bila laporan disaring (tidak menampilkan "Filter aktif: Semua data")
    const rawFilter = cleanPdfText(opts.filterLabel || '');
    const isFiltered = rawFilter && rawFilter.toLowerCase() !== 'semua data';
    if (isFiltered) {
      const scopeText = 'Cakupan Data: ' + rawFilter;
      const scopeLines = doc.splitTextToSize(scopeText, CW - 8);
      const scopeBoxH = Math.max(7, scopeLines.length * 3.8 + 2.8);
      doc.setFillColor.apply(doc, SOFT_BG_RGB);
      doc.setDrawColor.apply(doc, BORDER_RGB);
      doc.setLineWidth(0.25);
      doc.roundedRect(M, y - 1.5, CW, scopeBoxH, 2, 2, 'FD');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor.apply(doc, MUTED_RGB);
      doc.text(scopeLines, M + 4, y + 3);
      y += scopeBoxH + 3.5;
    }

    // 4 KPI Cards
    const gap = 4;
    const cardW = (CW - gap * 3) / 4;
    const cardH = 22;
    const avgStars = stats ? stats.avgStars.toFixed(2) : '0.00';
    const avgPct = stats ? stats.avgPct : 0;
    const totalSub = isFiltered ? ('Dari total ' + totalAll + ' masukan') : 'Seluruh masukan tercatat';

    drawKpiCard(doc, M, y, cardW, cardH, 'Total Masukan', String(rows.length), totalSub, TEXT_RGB, [51, 65, 85]);
    drawKpiCard(doc, M + (cardW + gap), y, cardW, cardH, 'Rata-rata Kepuasan', avgStars + ' / 5', avgPct + '% tingkat kepuasan', TEXT_RGB, PRIMARY_RGB);
    drawKpiCard(doc, M + (cardW + gap) * 2, y, cardW, cardH, 'Perlu Tindak Lanjut', String(baru + diproses), 'Baru: ' + baru + ' | Diproses: ' + diproses, AMBER_RGB, AMBER_RGB);
    drawKpiCard(doc, M + (cardW + gap) * 3, y, cardW, cardH, 'Selesai Ditangani', String(selesai), donePct + '% tingkat penyelesaian', GREEN_RGB, GREEN_RGB);
    y += cardH + 7;

    // Topik Utama & Kata Kunci Section (dirancang pas 1 halaman bersama Kop & KPI)
    if (kwResult && kwResult.items.length) {
      const kwCount = kwResult.items.length;
      const maxKwH = kwCount > 15
        ? (isFiltered ? 58 : 66)
        : (kwCount > 12 ? (isFiltered ? 68 : 78) : (isFiltered ? 76 : 86));
      const tblFont = kwCount > 15 ? 6.8 : (kwCount > 12 ? 7.2 : 7.5);
      const tblPad = kwCount > 15 ? 1.05 : (kwCount > 12 ? 1.35 : 1.7);

      const sectionHeading = kwMode === 'ngram'
        ? 'Frasa yang Paling Sering Disebut'
        : (kwMode === 'word' ? 'Kata Kunci yang Paling Sering Disebut' : 'Topik Utama Aspirasi & Masukan');
      y = drawSectionTitle(doc, sectionHeading, M, y, CW);

      const st = kwResult.sentimentTotals;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor.apply(doc, MUTED_RGB);
      doc.text(
        kwResult.analyzedRows + ' masukan  |  Keluhan: ' + st.keluhan +
        '  |  Saran: ' + st.saran +
        (st.campuran ? ('  |  Campuran: ' + st.campuran) : '') +
        '  |  Apresiasi: ' + st.apresiasi,
        M + CW / 2, y, { align: 'center' }
      );
      y += 3.5;

      if (charts.keywords && charts.keywords.dataUrl) {
        let drawW = CW;
        let drawH = drawW * charts.keywords.aspect;
        if (drawH > maxKwH) {
          drawH = maxKwH;
          drawW = drawH / charts.keywords.aspect;
        }
        const drawX = M + (CW - drawW) / 2;
        doc.addImage(charts.keywords.dataUrl, 'PNG', drawX, y, drawW, drawH);
        y += drawH + 4;
      }

      // Legend warna sentimen rata tengah (center)
      drawCenteredLegend(doc, [
        { label: 'Keluhan', rgb: PRIMARY_RGB },
        { label: 'Campuran', rgb: [234, 88, 12] },
        { label: 'Saran', rgb: AMBER_RGB },
        { label: 'Apresiasi', rgb: GREEN_RGB }
      ], M, y, CW);
      y += 5;

      // Tabel rincian topik utama (selalu pas di halaman 1)
      doc.autoTable({
        startY: y,
        margin: { left: M, right: M, bottom: 14 },
        head: [['No.', 'Topik Utama', 'Jumlah', 'Persentase', 'Sifat Dominan', 'Rata-rata Rating']],
        body: kwResult.items.map(function (it, idx) {
          return [
            String(idx + 1),
            limitWords(it.label, 8),
            String(it.ticketCount),
            it.percent + '%',
            cleanPdfText(it.sentiment),
            it.avgRatingPct > 0 ? (it.avgRatingPct + '%') : '-'
          ];
        }),
        styles: { font: 'helvetica', fontSize: tblFont, cellPadding: tblPad, textColor: TEXT_RGB, lineColor: BORDER_RGB, lineWidth: 0.15, valign: 'middle' },
        headStyles: { fillColor: PRIMARY_RGB, textColor: 255, fontStyle: 'bold', fontSize: tblFont + 0.2, halign: 'center', cellPadding: tblPad + 0.5 },
        alternateRowStyles: { fillColor: SOFT_BG_RGB },
        columnStyles: {
          0: { cellWidth: 10, halign: 'center' },
          1: { halign: 'left' },
          2: { cellWidth: 16, halign: 'center', fontStyle: 'bold' },
          3: { cellWidth: 20, halign: 'center' },
          4: { cellWidth: 26, halign: 'center' },
          5: { cellWidth: 25, halign: 'center' }
        },
        didParseCell: function (data) {
          if (data.section === 'head' && data.column.index === 1) {
            data.cell.styles.halign = 'left';
          }
          if (data.section === 'body' && data.column.index === 4) {
            data.cell.styles.textColor = sentimentTextRgb(data.cell.raw);
            data.cell.styles.fontStyle = 'bold';
          }
        }
      });
    }

    // =========================================================================
    // HALAMAN 2: VISUALISASI STATISTIK MASUKAN (6 GRAFIK + REKAP KATEGORI)
    // =========================================================================
    doc.addPage();
    doc.setFillColor.apply(doc, PRIMARY_RGB);
    doc.rect(0, 0, pageW, 2.5, 'F');
    let cy = 14;
    cy = drawSectionTitle(doc, 'Visualisasi Statistik Masukan', M, cy, CW);

    const chartBoxW = (CW - 6) / 2;
    const chartBoxH = 57.5;
    const chartGapY = 4;
    const gridDefs = [
      { title: 'Distribusi Kategori Masukan', img: charts.kategori },
      { title: 'Tren Masukan & Kepuasan Bulanan', img: charts.trend },
      { title: 'Perbandingan Lokasi & Program', img: charts.lokasiProgram },
      { title: 'Sebaran Penilaian (Rating)', img: charts.rating },
      { title: 'Distribusi Tingkat Urgensi', img: charts.urgensi },
      { title: 'Tingkat Rekomendasi (Skala 0-10)', img: charts.nps }
    ];

    gridDefs.forEach(function (g, idx) {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = M + col * (chartBoxW + 6);
      const by = cy + row * (chartBoxH + chartGapY);

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor.apply(doc, BORDER_RGB);
      doc.setLineWidth(0.3);
      doc.roundedRect(bx, by, chartBoxW, chartBoxH, 2.5, 2.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor.apply(doc, TEXT_RGB);
      doc.text(cleanPdfText(g.title), bx + chartBoxW / 2, by + 5.8, { align: 'center' });

      doc.setDrawColor.apply(doc, BORDER_RGB);
      doc.setLineWidth(0.2);
      doc.line(bx + 3.5, by + 7.6, bx + chartBoxW - 3.5, by + 7.6);

      if (g.img) {
        const innerW = chartBoxW - 5;
        const innerH = chartBoxH - 11;
        const aspect = 520 / 340;
        let drawW = innerW;
        let drawH = drawW / aspect;
        if (drawH > innerH) {
          drawH = innerH;
          drawW = drawH * aspect;
        }
        const drawX = bx + 2.5 + (innerW - drawW) / 2;
        const drawY = by + 9 + (innerH - drawH) / 2;
        doc.addImage(g.img, 'PNG', drawX, drawY, drawW, drawH);
      } else {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor.apply(doc, SUBTLE_RGB);
        doc.text('Grafik tidak tersedia', bx + chartBoxW / 2, by + chartBoxH / 2, { align: 'center' });
      }
    });

    // Rekap ringkas per Kategori di bawah 6 grafik jika ruang cukup
    if (stats) {
      const catRows = Object.keys(stats.byCategory)
        .sort(function (a, b) { return stats.byCategory[b].count - stats.byCategory[a].count; })
        .map(function (k) {
          const item = stats.byCategory[k];
          return [
            cleanPdfText(k),
            String(item.count),
            Math.round((item.count / Math.max(1, stats.total)) * 100) + '%',
            Math.round(item.pctSum / Math.max(1, item.count)) + '%'
          ];
        });

      const afterGridY = cy + 3 * (chartBoxH + chartGapY) + 4.5;
      if (pageH - afterGridY > 46) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor.apply(doc, TEXT_RGB);
        doc.text('Rekap per Kategori', M, afterGridY);

        doc.autoTable({
          startY: afterGridY + 2.8,
          margin: { left: M, right: M, bottom: 16 },
          head: [['Kategori', 'Jumlah', 'Persentase', 'Rata-rata Kepuasan']],
          body: catRows,
          styles: { font: 'helvetica', fontSize: 7.5, cellPadding: 1.55, textColor: TEXT_RGB, lineColor: BORDER_RGB, lineWidth: 0.15, valign: 'middle' },
          headStyles: { fillColor: [51, 65, 85], textColor: 255, fontStyle: 'bold', halign: 'center' },
          alternateRowStyles: { fillColor: SOFT_BG_RGB },
          columnStyles: {
            0: { halign: 'left' },
            1: { cellWidth: 22, halign: 'center', fontStyle: 'bold' },
            2: { cellWidth: 24, halign: 'center' },
            3: { cellWidth: 36, halign: 'center' }
          },
          didParseCell: function (data) {
            if (data.section === 'head' && data.column.index === 0) data.cell.styles.halign = 'left';
          }
        });
      }
    }

    // =========================================================================
    // HALAMAN 3: RANGKUMAN EKSEKUTIF & PEMETAAN TOPIK (DEDICATED PAGE)
    // =========================================================================
    const ai = opts.aiSummary;
    if (ai && ai.summary) {
      doc.addPage();
      doc.setFillColor.apply(doc, PRIMARY_RGB);
      doc.rect(0, 0, pageW, 2.5, 'F');
      let py = 14;
      const s = ai.summary;
      py = drawSectionTitle(doc, 'Rangkuman Eksekutif & Pemetaan Topik', M, py, CW);

      const savedFilter = cleanPdfText(ai.filterLabel || 'Semua data');
      const curFilter = cleanPdfText(opts.filterLabel || 'Semua data');
      const meta = (ai.analyzedCount || 0) + ' masukan  |  ' + formatDateShort(ai.generatedAt);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor.apply(doc, SUBTLE_RGB);
      doc.text(meta, M, py);
      py += 4.5;

      if (savedFilter !== curFilter) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.5);
        doc.setTextColor.apply(doc, MUTED_RGB);
        doc.text('Catatan: Ringkasan naratif ini disusun untuk cakupan data: ' + savedFilter + '.', M, py);
        py += 4.2;
      }

      // Ringkasan Eksekutif box (gaya editorial dengan aksen garis kiri)
      const execText = cleanPdfText(s.ringkasanEksekutif || '-');
      const execLines = doc.splitTextToSize(execText, CW - 10);
      const execH = execLines.length * 4.2 + 9.5;
      doc.setFillColor.apply(doc, SOFT_BG_RGB);
      doc.setDrawColor.apply(doc, BORDER_RGB);
      doc.setLineWidth(0.25);
      doc.roundedRect(M, py, CW, execH, 2, 2, 'FD');
      doc.setFillColor.apply(doc, PRIMARY_RGB);
      doc.rect(M, py, 1.5, execH, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.4);
      doc.setTextColor.apply(doc, PRIMARY_RGB);
      doc.text('Ringkasan Eksekutif', M + 5, py + 5.3);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor.apply(doc, TEXT_RGB);
      doc.text(execLines, M + 5, py + 9.8);
      py += execH + 4.5;

      if (Array.isArray(s.keywordPopuler) && s.keywordPopuler.length) {
        const kwLine = 'Isu yang Sering Disebut: ' + s.keywordPopuler.map(function (k) {
          return cleanPdfText(k.keyword || '-') + ' (' + (k.jumlah || 0) + ')';
        }).join(', ');
        const kwLines = doc.splitTextToSize(kwLine, CW);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.6);
        doc.setTextColor.apply(doc, MUTED_RGB);
        doc.text(kwLines, M, py);
        py += kwLines.length * 3.8 + 2.5;
      }

      if (Array.isArray(s.klusterTopik) && s.klusterTopik.length) {
        const kPad = s.klusterTopik.length > 7 ? 1.8 : 2.2;
        const kFont = s.klusterTopik.length > 7 ? 7.2 : 7.5;
        doc.autoTable({
          startY: py,
          margin: { left: M, right: M, bottom: 16 },
          head: [['Topik Kluster', 'Jumlah', 'Sifat', 'Temuan & Rekomendasi Tindak Lanjut']],
          body: s.klusterTopik.map(function (c) {
            const desc = cleanPdfText(c.ringkasan || '') +
              (c.rekomendasiAksi ? ('\nAksi: ' + cleanPdfText(c.rekomendasiAksi)) : '');
            return [
              cleanPdfText(c.topik || '-'),
              String(c.jumlah || 0),
              cleanPdfText(c.sentimen || '-'),
              desc
            ];
          }),
          styles: { font: 'helvetica', fontSize: kFont, cellPadding: kPad, textColor: TEXT_RGB, lineColor: BORDER_RGB, lineWidth: 0.15, valign: 'top' },
          headStyles: { fillColor: PRIMARY_RGB, textColor: 255, fontStyle: 'bold', fontSize: kFont + 0.1, cellPadding: kPad + 0.4, halign: 'center' },
          alternateRowStyles: { fillColor: SOFT_BG_RGB },
          columnStyles: {
            0: { cellWidth: 38, fontStyle: 'bold', halign: 'left' },
            1: { cellWidth: 14, halign: 'center', fontStyle: 'bold' },
            2: { cellWidth: 21, halign: 'center' },
            3: { halign: 'left' }
          },
          didParseCell: function (data) {
            if (data.section === 'head' && (data.column.index === 0 || data.column.index === 3)) {
              data.cell.styles.halign = 'left';
            }
            if (data.section === 'body' && data.column.index === 2) {
              data.cell.styles.textColor = sentimentTextRgb(data.cell.raw);
              data.cell.styles.fontStyle = 'bold';
            }
          }
        });
        py = doc.lastAutoTable.finalY + 5.5;
      }

      const posList = Array.isArray(s.sorotanPositif) ? s.sorotanPositif : [];
      const priList = Array.isArray(s.prioritasTindakLanjut) ? s.prioritasTindakLanjut : [];
      if (posList.length || priList.length) {
        const maxLen = Math.max(posList.length, priList.length);
        const hiRows = [];
        for (let i = 0; i < maxLen; i++) {
          hiRows.push([
            posList[i] ? ('- ' + cleanPdfText(posList[i])) : '',
            priList[i] ? ('- ' + cleanPdfText(priList[i])) : ''
          ]);
        }
        doc.autoTable({
          startY: py,
          margin: { left: M, right: M, bottom: 16 },
          pageBreak: 'auto',
          head: [['Apresiasi Wali Santri', 'Prioritas Tindak Lanjut']],
          body: hiRows,
          styles: { font: 'helvetica', fontSize: 7.4, cellPadding: 2, textColor: TEXT_RGB, lineColor: BORDER_RGB, lineWidth: 0.15, valign: 'top' },
          headStyles: { fillColor: [51, 65, 85], textColor: 255, fontStyle: 'bold', cellPadding: 2.2 },
          alternateRowStyles: { fillColor: SOFT_BG_RGB }
        });
      }
    }

    // =========================================================================
    // HALAMAN TERAKHIR: DAFTAR MASUKAN PRIORITAS (PAS 1 HALAMAN)
    // =========================================================================
    doc.addPage();
    doc.setFillColor.apply(doc, PRIMARY_RGB);
    doc.rect(0, 0, pageW, 2.5, 'F');
    let ly = 14;

    const urgRank = function (u) { return u === 'Darurat' ? 0 : (u === 'Segera' ? 1 : (u === 'Biasa' ? 2 : 3)); };
    const pending = rows
      .filter(function (r) { return r.status !== 'Selesai'; })
      .slice()
      .sort(function (a, b) {
        const ua = urgRank(a.urgensi), ub = urgRank(b.urgensi);
        if (ua !== ub) return ua - ub;
        if (a.ratingPersen !== b.ratingPersen) return a.ratingPersen - b.ratingPersen;
        return new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime();
      })
      .slice(0, 15);

    ly = drawSectionTitle(doc, 'Daftar Masukan Prioritas', M, ly, CW);

    if (!pending.length) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor.apply(doc, MUTED_RGB);
      doc.text('Seluruh masukan telah ditindaklanjuti.', M, ly + 2);
    } else {
      doc.autoTable({
        startY: ly,
        margin: { left: M, right: M, bottom: 15 },
        head: [['Tanggal', 'Lokasi / Program', 'Kategori', 'Rating', 'Status', 'Isi Masukan']],
        body: pending.map(function (r) {
          return [
            formatDateShort(r.dateTime),
            cleanPdfText(r.lokasi) + '\n' + cleanPdfText(r.program) + ' | Kls ' + cleanPdfText(r.kelas),
            cleanPdfText(r.content) + (r.urgensi ? ('\n(' + cleanPdfText(r.urgensi) + ')') : ''),
            r.ratingPersen + '%\n(' + r.ratingBintang + '/5)',
            cleanPdfText(r.status),
            truncate(r.kritik, 175)
          ];
        }),
        styles: { font: 'helvetica', fontSize: 7.1, cellPadding: 1.9, textColor: TEXT_RGB, lineColor: BORDER_RGB, lineWidth: 0.15, valign: 'top' },
        headStyles: { fillColor: PRIMARY_RGB, textColor: 255, fontStyle: 'bold', fontSize: 7.3, cellPadding: 2.3, halign: 'center' },
        alternateRowStyles: { fillColor: SOFT_BG_RGB },
        columnStyles: {
          0: { cellWidth: 21, halign: 'left' },
          1: { cellWidth: 28, halign: 'left' },
          2: { cellWidth: 24, halign: 'left' },
          3: { cellWidth: 16, halign: 'center' },
          4: { cellWidth: 16, halign: 'center' },
          5: { halign: 'left' }
        },
        didParseCell: function (data) {
          if (data.section === 'head' && (data.column.index === 0 || data.column.index === 1 || data.column.index === 2 || data.column.index === 5)) {
            data.cell.styles.halign = 'left';
          }
          if (data.section === 'body' && data.column.index === 4) {
            data.cell.styles.textColor = statusTextRgb(data.cell.raw);
            data.cell.styles.fontStyle = 'bold';
          }
        }
      });
    }

    addFooters(doc, generatedLabel);

    const stamp = now.toISOString().slice(0, 10);
    const filename = (opts.filenamePrefix || 'DAFIcare_Ringkasan') + '_' + stamp + '.pdf';
    doc.save(filename);
    return { filename: filename, pages: doc.internal.getNumberOfPages() };
  }

  global.DAFIcarePdfReport = {
    downloadSummaryPdf: downloadSummaryPdf,
    cleanPdfText: cleanPdfText
  };
})(window);
