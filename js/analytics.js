/**
 * DAFIcare — Automated Keyword, Phrase & Sentiment Analytics Engine
 * Digunakan bersama oleh admin.html dan ringkasan.html (murni client-side).
 */
(function (global) {
  'use strict';

  // Normalisasi singkatan & variasi ejaan umum wali santri
  const SLANG_MAP = {
    'yg': 'yang',
    'dgn': 'dengan',
    'dg': 'dengan',
    'utk': 'untuk',
    'u': 'untuk',
    'krn': 'karena',
    'karna': 'karena',
    'klo': 'kalau',
    'kl': 'kalau',
    'jk': 'jika',
    'tdk': 'tidak',
    'gak': 'tidak',
    'gk': 'tidak',
    'ga': 'tidak',
    'nggak': 'tidak',
    'ndak': 'tidak',
    'blm': 'belum',
    'sdh': 'sudah',
    'udh': 'sudah',
    'lbh': 'lebih',
    'bgt': 'banget',
    'shg': 'sehingga',
    'shgga': 'sehingga',
    'spt': 'seperti',
    'sprt': 'seperti',
    'dr': 'dari',
    'dlm': 'dalam',
    'd': 'di',
    'k': 'ke',
    'jgn': 'jangan',
    'jd': 'jadi',
    'jg': 'juga',
    'lg': 'lagi',
    'sm': 'sama',
    'tp': 'tapi',
    'tsb': 'tersebut',
    'bbrp': 'beberapa',
    'mhn': 'mohon',
    'skali': 'sekali',
    'skrg': 'sekarang',
    'hrs': 'harus',
    'bs': 'bisa',
    'pd': 'pada',
    'sy': 'saya',
    'ortu': 'orang tua',
    'walsan': 'wali santri',
    'walisantri': 'wali santri',
    'walimurid': 'wali murid',
    'walas': 'wali kelas',
    'wamar': 'wali kamar',
    'walikamar': 'wali kamar',
    'bhs': 'bahasa',
    'kls': 'kelas',
    'kmr': 'kamar',
    'kmrn': 'kemarin',
    'dkt': 'dekat',
    'satpras': 'sarpras',
    'sarpra': 'sarpras',
    'tartib': 'tatib',
    'tantib': 'tatib',
    'billingual': 'bilingual',
    'bilinggual': 'bilingual',
    'pembulyan': 'bullying',
    'buly': 'bullying',
    'bully': 'bullying',
    'thumbler': 'tumbler',
    'hitter': 'heater',
    'almari': 'lemari',
    'rapot': 'raport',
    'dukha': 'dhuha',
    'penjemputan': 'jemput',
    'penjengukan': 'jenguk',
    'anget': 'hangat',
    'mcm': 'mandi',
    'felxsibel': 'fleksibel',
    'felxibel': 'fleksibel',
    'tekyeng': 'berkarat',
    'mbulet': 'lambat',
    'sdgkan': 'sedangkan',
    'sbg': 'sebagai',
    'sbntar': 'sebentar',
    'sklh': 'sekolah',
    'pbm': 'pembelajaran',
    'kbm': 'pembelajaran',
    'infak': 'infaq',
    'spp': 'ipp',
    'tf': 'transfer',
    'apk': 'aplikasi',
    'tbc': 'tbc',
    'pake': 'pakai',
    'pa': 'putra',
    'pi': 'putri',
    'ust': 'ustadz',
    'us': 'ustadz',
    'ustad': 'ustadz',
    'ustazah': 'ustadzah',
    'jazaakumullah': 'terima kasih',
    'jazakumullah': 'terima kasih',
    'trimakasih': 'terima kasih',
    'termksih': 'terima kasih',
    'terimakasih': 'terima kasih',
    'trima': 'terima',
    'matur': 'terima',
    'nuwun': 'kasih',
    'alhamdulilah': 'alhamdulillah',
    'hamdallah': 'alhamdulillah',
    'ass': 'assalamualaikum',
    'assalamu': 'assalamualaikum',
    'alaikum': '',
    'wassalamu': 'wassalamualaikum',
    'warahmatullahi': '',
    'wabarakatuh': '',
    'afwan': '',
    'nggih': '',
    'nggeh': '',
    'ngapunten': '',
    'aamiin': '',
    'aamiinn': '',
    'amin': '',
    'allah': '',
    'swt': '',
    'barokallahu': '',
    'fiik': '',
    'lho': '',
    'sih': '',
    'ya': '',
    'dong': '',
    'nih': '',
    'deh': '',
    'pun': '',
    'kok': '',
    'koq': '',
    'kan': '',
    'dsb': '',
    'dll': '',
    'dst': '',
    'etc': '',
    'dafi': '',
    'smp': '',
    'sidoarjo': '',
    'sda': '',
    'ananda': 'santri',
    'siswa': 'santri',
    'putra': 'anak',
    'putri': 'anak'
  };

  // Stopwords Bahasa Indonesia + kata pembuka/pengisi umum dalam formulir evaluasi
  const STOPWORDS = new Set([
    'yang', 'dan', 'di', 'ke', 'dari', 'untuk', 'pada', 'dengan', 'atau', 'juga',
    'ini', 'itu', 'adalah', 'sebagai', 'seperti', 'karena', 'sehingga', 'agar',
    'supaya', 'kalau', 'jika', 'bila', 'maka', 'tapi', 'tetapi', 'namun', 'serta',
    'oleh', 'dalam', 'akan', 'telah', 'sudah', 'belum', 'sedang', 'masih', 'bisa',
    'dapat', 'harus', 'perlu', 'boleh', 'mau', 'ingin', 'ada', 'tidak', 'bukan',
    'jangan', 'saya', 'kami', 'kita', 'kamu', 'anda', 'mereka', 'beliau', 'dia',
    'nya', 'sangat', 'sekali', 'lebih', 'kurang', 'paling', 'banyak', 'sedikit',
    'semua', 'setiap', 'beberapa', 'para', 'satu', 'dua', 'tiga', 'lagi', 'saja',
    'hanya', 'bahwa', 'saat', 'waktu', 'hari', 'bulan', 'tahun', 'sering', 'kadang',
    'jarang', 'selalu', 'biasa', 'biasanya', 'sebelum', 'sesudah', 'setelah', 'antara',
    'samapi', 'sampai', 'lain', 'lainnya', 'sendiri', 'masing', 'sama', 'apa', 'mana',
    'bagaimana', 'kenapa', 'mengapa', 'kapan', 'siapa', 'berapa', 'mohon', 'tolong',
    'semoga', 'harap', 'berharap', 'saran', 'kritik', 'masukan', 'maaf', 'terima',
    'kasih', 'alhamdulillah', 'assalamualaikum', 'wassalamualaikum', 'pihak', 'bagian',
    'tentang', 'terkait', 'mengenai', 'supaya', 'sebaiknya', 'seharusnya', 'mungkin',
    'terutama', 'khusus', 'khususnya', 'umum', 'memang', 'mulai', 'tetap', 'terus',
    'jadi', 'buat', 'bikin', 'hal', 'sebuah', 'salah', 'benar', 'baik', 'bagus',
    'cukup', 'besar', 'kecil', 'lama', 'baru', 'dulu', 'sekarang', 'nanti', 'kemarin',
    'tadi', 'depan', 'belakang', 'atas', 'bawah', 'luar', 'sana', 'sini', 'situ',
    'punya', 'memberi', 'memberikan', 'diberi', 'diberikan', 'dilakukan', 'melakukan',
    'menjadi', 'membuat', 'melihat', 'merasa', 'tahu', 'bilang', 'kata', 'info',
    'kabar', 'soal', 'misal', 'misalnya', 'contoh', 'contohnya', 'tersebut', 'yaitu',
    'yakni', 'maupun', 'bahkan', 'justru', 'malah', 'langsung', 'sendiri', 'selama',
    'ketika', 'apabila', 'walau', 'walaupun', 'meski', 'meskipun', 'tanpa', 'melalui',
    'terhadap', 'bagi', 'sampai', 'hingga', 'sekitar', 'ikut', 'bawa', 'pakai', 'ambil',
    'lihat', 'dengar', 'bilang', 'sebut', 'tanya', 'jawab', 'jalan', 'masuk', 'keluar',
    'pulang', 'datang', 'kembali', 'ulang', 'kali', 'macam', 'buah', 'orang', 'anak',
    'santri', 'murid', 'ustadz', 'ustadzah', 'asatidz', 'pondok', 'pesantren', 'wali',
    'tua', 'teman', 'sesama', 'lain', 'keadaan', 'kondisi', 'masalah', 'cara', 'rasa',
    'bapak', 'ibu', 'pak', 'bu', 'hormat', 'perkenankan', 'demikian', 'terlalu', 'amat',
    'agak', 'banget', 'semakin', 'makin', 'biar', 'paling', 'sangatlah', 'hendaknya',
    'kiranya', 'sekiranya', 'sebelumnya', 'sesuai', 'adanya', 'menjaga', 'meningkatkan',
    'ditingkatkan', 'diperhatikan', 'perhatikan', 'diperbaiki', 'dibetulkan', 'mohon',
    'semua', 'seluruh', 'terjadi', 'kejadian', 'tempat', 'area', 'lingkungan', 'sekitar',
    'akhir', 'awal', 'penjelasan', 'pemberitahuan', 'menyampaikan', 'disampaikan', 'atas',
    'termasuk', 'terlihat', 'tampak', 'mendapatkan', 'mendukung', 'mengingat',
    'kepada', 'pernah', 'tentu', 'ternyata', 'sebenarnya', 'begitu', 'segera',
    'kegiatan', 'sempat', 'menggunakan', 'meminta', 'mengatakan', 'menurut',
    'diambil', 'dilihat', 'dipakai', 'diletakkan', 'disediakan', 'diberikan',
    'berikut', 'biasa', 'bagian', 'bidang', 'bentuk', 'butuh', 'utama',
    'kebutuhan', 'alasan', 'tujuan', 'hasil', 'proses', 'semangat', 'nyaman',
    'perhatian', 'kerjasamanya', 'sehat', 'lancar', 'yaa', 'wah', 'nya', 'tampaknya'
  ]);

  // Kata sifat / kondisi negatif yang penting untuk mendeteksi frasa keluhan otomatis
  const ISSUE_WORDS = new Set([
    'kotor', 'bau', 'keruh', 'kuning', 'rusak', 'patah', 'jebol', 'bocor', 'macet',
    'mati', 'kosong', 'mampet', 'panas', 'gerah', 'gelap', 'redup', 'hilang', 'dicuri',
    'pencurian', 'kabur', 'berkarat', 'berdebu', 'tikus', 'kecoa', 'kotoran', 'sawang',
    'sampah', 'mahal', 'berat', 'keberatan', 'lambat', 'lama', 'minim', 'kurang',
    'sulit', 'susah', 'kaku', 'kasar', 'marah', 'dimarahi', 'kekerasan', 'bullying',
    'pacaran', 'misuh', 'gosob', 'menumpuk', 'terganggu', 'kecewa', 'miris', 'shock',
    'tidak', 'belum', 'menggenang', 'berantakan', 'sempit', 'bising', 'berisik', 'asin',
    'pedas', 'hambar', 'basi', 'dingin', 'gatal', 'scabies', 'sakit', 'bahaya', 'rawan',
    'dibobol', 'terbuka', 'berkurang', 'jelek', 'buruk', 'parah', 'terlambat', 'ribet',
    'mepet', 'berlebihan', 'diskriminasi', 'menakutkan', 'kesepian', 'tertekan'
  ]);

  // Frasa filler yang tidak informatif pada mode N-gram
  const FILLER_PHRASE_WORDS = new Set([
    'karena', 'supaya', 'agar', 'mohon', 'harap', 'semoga', 'tolong', 'terima', 'kasih',
    'alhamdulillah', 'assalamualaikum', 'wassalamualaikum', 'terlalu', 'sudah', 'sangat',
    'lebih', 'lagi', 'bisa', 'harus', 'tidak', 'belum', 'ada', 'baik', 'bagus', 'kurang',
    'anak', 'santri', 'pondok', 'pesantren', 'wali', 'orang', 'tua', 'ustadz', 'ustadzah'
  ]);

  // Kamus kluster topik eksekutif kepesantrenan (judul deskriptif, ramah dibaca pemangku kebijakan).
  // Juga menangkap variasi ejaan dan tetap dilengkapi ekstraksi frasa otomatis untuk isu baru.
  const TOPIC_RULES = [
    {
      key: 'fasilitas_kamar_kelas',
      label: 'Fasilitas Kenyamanan Kamar & Ruang Kelas (AC, Kipas & Furnitur)',
      patterns: [
        /\b(ac|kipas(\s+angin)?|exhaust(\s+fan)?|panas(nya)?|gerah|pendingin)\b/i,
        /\b(dipan|lemari|almari|loker|engsel|tekyeng|berkarat|tangga\s+tempat\s+tidur|laptop)\b/i,
        /\b(bocor|kebocoran|menggenang|lampu|penerangan|pencahayaan|pengecatan|cat\s+kembali|kabel\s+exhaust)\b/i,
        /\bfasilitas\s+kelas\b/i
      ],
      highlightTerms: ['ac', 'kipas angin', 'kipas', 'exhaust', 'panas', 'panasnya', 'gerah', 'dipan', 'lemari', 'almari', 'loker', 'engsel', 'berkarat', 'laptop', 'bocor', 'kebocoran', 'lampu', 'penerangan', 'pencahayaan', 'pengecatan', 'rusak', 'tidak kokoh']
    },
    {
      key: 'air_bersih_dispenser',
      label: 'Kualitas & Ketersediaan Air Bersih (Mandi, Wudhu, Minum & Dispenser)',
      patterns: [
        /\bair\s*(bersih|keruh|kuning|kotor|bau|macet|mati|kosong|wudhu|minum|tandon|filter|mandi|kamar|yang\s+macet|di\s+asrama|kurang\s+lancar|hangat|anget)/i,
        /\b(kualitas|kejernihan|prasarana|fasilitas|gangguan)\s+air\b/i,
        /\buntuk\s+air\b/i,
        /\btandon(\s*air)?\b/i,
        /\bpengeboran\b/i,
        /\bfilter\s*air\b/i,
        /\b(airnya|scabies|dispenser|rebus\s+air|kompor)\b/i
      ],
      highlightTerms: ['air bersih', 'air keruh', 'air kuning', 'air bau', 'air macet', 'air mati', 'air wudhu', 'air minum', 'air mandi', 'kualitas air', 'kejernihan air', 'tandon', 'filter', 'scabies', 'dispenser', 'air hangat', 'air anget', 'airnya']
    },
    {
      key: 'kebersihan_sanitasi_hama',
      label: 'Kebersihan Lingkungan, Kamar & Sanitasi (Kamar Mandi & Hama)',
      patterns: [
        /\b(kebersihan|kotor|kotoran|berserakan|sampah|berdebu|sawang|piket|kerapian|bau\s+tanah|tidak\s+terawat)\b/i,
        /\b(kamar\s*mandi|toilet|wc|mcm)\b/i,
        /\b(tikus|kecoa|rak\s+piring|kapur\s+barus)\b/i
      ],
      highlightTerms: ['kebersihan', 'kotor', 'sampah', 'berdebu', 'sawang', 'piket', 'kerapian', 'kamar mandi', 'toilet', 'wc', 'mcm', 'tikus', 'kecoa', 'rak piring', 'kapur barus']
    },
    {
      key: 'keamanan_kehilangan_cctv',
      label: 'Keamanan Barang, Pengawasan Asrama & Sistem CCTV',
      patterns: [
        /\b(hilang|kehilangan|pencurian|dicuri|dibobol|gosob|menggosob|mencuri)\b/i,
        /\b(cctv|keamanan|pengawasan|kabur|operasi|penggeledahan|pendampingan\s+musyrif|kehadiran\s+ustadz|safety)\b/i
      ],
      highlightTerms: ['hilang', 'kehilangan', 'pencurian', 'dicuri', 'dibobol', 'gosob', 'cctv', 'keamanan', 'pengawasan', 'kabur', 'operasi', 'penggeledahan', 'musyrif', 'pendampingan']
    },
    {
      key: 'pembelajaran_akademik_progres',
      label: 'Kualitas Pembelajaran, Akademik & Laporan Progres Santri',
      patterns: [
        /\b(pembelajaran|kurikulum|materi\s+pelajaran|\bles\b|jadwal\s+pembelajaran|laporan\s+progres|raport|kitab|pego|ekstrakurikuler|extrakurikuler|jam\s+kosong|wifi|mengajar)\b/i,
        /\b(berprestasi|prestasi|kemampuan\s+di\s+bidang|latihan\s+khusus|non\s+akademik)\b/i
      ],
      highlightTerms: ['pembelajaran', 'kurikulum', 'materi pelajaran', 'les', 'jadwal pembelajaran', 'laporan progres', 'raport', 'kitab', 'pego', 'ekstrakurikuler', 'jam kosong', 'wifi', 'prestasi', 'latihan khusus']
    },
    {
      key: 'komunikasi_responsivitas',
      label: 'Komunikasi & Responsivitas Layanan (Wali Kelas, Wali Kamar & Info)',
      patterns: [
        /\b(komunikasi|komunikatif|respon|merespon|fast\s*respon|konfirmasi|tidak\s+dua\s+arah|operator|dokumentasi)\b/i,
        /\bwalas\b.*(jarang|kurang|tidak)/i,
        /\bwali\s+kamar\b.*(tidak|jarang|kurang)/i
      ],
      highlightTerms: ['komunikasi', 'komunikatif', 'respon', 'fast respon', 'konfirmasi', 'walas', 'wali kelas', 'wali kamar', 'operator', 'dokumentasi']
    },
    {
      key: 'kebijakan_kunjungan_tatib',
      label: 'Kebijakan Penjengukan, Perpulangan & Penegakan Tata Tertib',
      patterns: [
        /\b(penjengukan|menjenguk|jenguk|jam\s+kunjung|kunjungan|perpulangan)\b/i,
        /\b(satpam|post\s+satpam)\b/i,
        /\b(sholat\s+(duha|dukha|dhuha|malam)|puasa\s+sunnah|al\s+mulk|muhasabah|kerudung|rambut|barang\s+elektronik|heater|hitter|tata\s+tertib|tatib)\b/i
      ],
      highlightTerms: ['penjengukan', 'menjenguk', 'jam kunjung', 'kunjungan', 'perpulangan', 'satpam', 'fleksibel', 'sholat', 'puasa sunnah', 'kerudung', 'rambut', 'elektronik', 'tatib', 'tata tertib']
    },
    {
      key: 'adab_karakter_bullying',
      label: 'Pembinaan Adab, Karakter & Pencegahan Bullying (Pola Asuh & Sanksi)',
      patterns: [
        /\b(bullying|pembulyan|bully|buly|kekerasan|hukuman|sanksi|tabayun|coaching|profiling|fitrah|misuh|pertikaian|dikerasi|dikerasin|dimarahi|gundul|pacaran)\b/i
      ],
      highlightTerms: ['bullying', 'pembulyan', 'kekerasan', 'hukuman', 'sanksi', 'tabayun', 'coaching', 'profiling', 'misuh', 'pertikaian', 'dimarahi', 'gundul', 'pacaran']
    },
    {
      key: 'biaya_transparansi_buku',
      label: 'Transparansi Biaya, Daftar Ulang & Pengadaan (IPP, IKT, Buku & Seragam)',
      patterns: [
        /\b(daftar\s+ulang|rincian|iuran|ikt|ipp|komite|biaya|cicil|infaq|tagih|beyond|bsi\s*mobile|ksu)\b/i,
        /\b(seragam\s+olahraga|iuran\s+buku|pengadaan\s+buku|buku\s+belum\s+ada|judul\s+buku|koperasi|wisuda|akhirussanah)\b/i
      ],
      highlightTerms: ['daftar ulang', 'rincian', 'iuran', 'ikt', 'ipp', 'komite', 'biaya', 'cicil', 'infaq', 'beyond', 'ksu', 'seragam olahraga', 'buku', 'koperasi']
    },
    {
      key: 'program_bilingual_bahasa',
      label: 'Penguatan Program Bilingual & Praktik Bahasa (Arab & Inggris)',
      patterns: [
        /\b(bilingual|billingual|bahasa\s+(arab|inggris)|dua\s+bahasa|percakapan\s+sehari|lab\s+bahasa)\b/i
      ],
      highlightTerms: ['bilingual', 'billingual', 'bahasa arab', 'bahasa inggris', 'dua bahasa', 'percakapan']
    },
    {
      key: 'konsumsi_menu_kantin',
      label: 'Kualitas Konsumsi, Variasi Menu Makan & Jajanan Kantin',
      patterns: [
        /\b(menu\s+makan|makanan|kantin|masakan|pedas|variatif|minuman\s+kemasan|teh\s+pucuk|jajan)\b/i
      ],
      highlightTerms: ['menu makanan', 'makanan', 'kantin', 'masakan', 'pedas', 'variatif', 'jajan']
    },
    {
      key: 'kesehatan_santri',
      label: 'Penanganan Kesehatan & Layanan Medis Santri Sakit',
      patterns: [
        /\b(sakit|kesehatan|dokter|penyakit\s+kulit|upacara.*puasa)\b/i
      ],
      highlightTerms: ['sakit', 'kesehatan', 'dokter', 'penyakit kulit', 'upacara']
    },
    {
      key: 'sarana_olahraga_pendukung',
      label: 'Fasilitas Olahraga, Perpustakaan & Sarana Tamu / Informasi PPDB',
      patterns: [
        /\b(futsal|sport\s*center|olahraga|perpustakaan|sarpras\s+olahraga|ruang\s+tersendiri|info\s+ppdb)\b/i
      ],
      highlightTerms: ['futsal', 'sport center', 'olahraga', 'perpustakaan', 'ruang tersendiri', 'ppdb']
    },
    {
      key: 'apresiasi_umum',
      label: 'Apresiasi Layanan, Kurikulum & Pembinaan Guru (Sudah Baik)',
      patterns: [
        /\b(alhamdulillah|hamdallah|terima\s+kasih|sangat\s+bagus|sangat\s+baik|sudah\s+bagus|sudah\s+sesuai|mudah\s+diakses|cukup\s+terjangkau|dafi\s+sukses|fast\s+respon\s+dan\s+bagus)\b/i
      ],
      highlightTerms: ['alhamdulillah', 'terima kasih', 'sangat bagus', 'sangat baik', 'sudah bagus', 'sudah sesuai', 'mudah diakses', 'terjangkau', 'fast respon']
    }
  ];

  // Cue sentimen berbasis teks (agar data AppSheet lama yang ratingnya 100% tetap terbaca akurat)
  const NEGATIVE_CUES = [
    /\b(hilang|kehilangan|dicuri|pencurian|dibobol|gosob|menggosob)\b/i,
    /\b(kotor|kotoran|bau|keruh|kuning|berkarat|tekyeng|berdebu|sawang|menumpuk|tikus|kecoa)\b/i,
    /\b(rusak|patah|jebol|bocor|kebocoran|menggenang|macet|sering\s+mati|tidak\s+kokoh|tidak\s+layak)\b/i,
    /\b(panas(\s+sekali|\s+banget)?|sangat\s+panas|cukup\s+panas|gerah)\b/i,
    /\b(tidak\s+ada|belum\s+ada|belum\s+tersedia|belum\s+terlihat|belum\s+jelas|belum\s+muncul|belum\s+terealisasi)\b/i,
    /\b(kurang\s+(bersih|jernih|lancar|terang|variatif|komunikatif|optimal|fleksibel|fair|baik|bagus|nyaman|kokoh|menyenangkan|memuaskan|memenuhi|tegas|jelas|cepat|aman))\b/i,
    /\b(terlalu\s+(besar|lama|pedas|cepat|panas|pendek|mahal|kecil|sedikit))\b/i,
    /\b(keberatan|kecewa|kekecewaan|miris|shock|memprihatinkan|mengkhawatirkan|kawatir|khawatir|mengeluh|bullying|pembulyan|kekerasan|misuh|dimarahi|kabur|pertikaian|diskriminasi|sanksi\s+tegas|scabies|penyakit\s+kulit|jam\s+kosong|mbulet|ndak\s+menghargai|tidak\s+sesuai|tidak\s+nyaman|tidak\s+dua\s+arah|tidak\s+pernah\s+(menemui|tahu|ada))\b/i,
    /\b(sangat\s+(minim|kurang))\b/i,
    /😡/
  ];

  const SUGGESTION_CUES = [
    /\b(mohon|saran|usulan|sebaiknya|seharusnya|diharapkan|berharap|harapan|apakah\s+bisa|klo\s+bisa|kalau\s+bisa|bisa\s+di|perlu\s+di|ditingkatkan|ditambah|diadakan|dipasang|diperbaiki|dibetulkan|dibuatkan|dirinci|dipertegas|diberi|diwajibkan|diluaskan|dijadwalkan|diagendakan|dibikin|tolong|lebih\s+baik\s+lagi|semoga\s+(tetap|ke\s+depan|bisa))\b/i
  ];

  const POSITIVE_CUES = [
    /\b(alhamdulillah|hamdallah|terima\s+kasih|trimakasih|termksih|matur\s+nuwun|jazaakumullah|sukses)\b/i,
    /\b(sudah\s+(sangat\s+)?(bagus|baik|sesuai)|sangat\s+(bagus|baik)|mudah\s+diakses|cukup\s+terjangkau|fast\s+respon|seimbang)\b/i,
    /^\s*(baik|bagus|mantap|oke|ok|puas|sudah\s+bagus|sudah\s+baik|sangat\s+bagus)\s*[.!🙏]*\s*$/i
  ];

  const EMPTY_TEXT_RE = /^\s*(-+|tidak\s+ada|tdk\s+ada|tdk\s+mass?lah|tidak\s+masalah|nihil|kosong|none|no|\.+)\s*$/i;

  function normalizeForNgram(raw) {
    let s = String(raw || '').toLowerCase();
    // Hapus emoji, tanda baca selain spasi & tanda hubung dalam kata
    s = s.replace(/[\r\n\t]+/g, ' . ')
      .replace(/[•*]+/g, ' . ')
      .replace(/[^a-z0-9\s.,;!?/()'-]/g, ' ');
    // Pisah kalimat berdasarkan tanda baca kuat
    const clauses = s.split(/[.,;!?()]+/);
    const tokenClauses = [];

    clauses.forEach(function (clause) {
      const rawWords = clause.replace(/[/\-]+/g, ' ').replace(/'/g, '').trim().split(/\s+/);
      const out = [];
      rawWords.forEach(function (w) {
        // Hilangkan penanda reduplikasi angka/superskrip ("anak2", "barang²")
        w = w.replace(/2an$/i, '').replace(/2$/i, '').replace(/²$/g, '');
        if (!w || /^\d+$/.test(w) || w.length < 2) return;
        const mapped = Object.prototype.hasOwnProperty.call(SLANG_MAP, w) ? SLANG_MAP[w] : w;
        if (!mapped) return;
        mapped.split(/\s+/).forEach(function (sub) {
          if (sub && sub.length >= 2) out.push(sub);
        });
      });
      if (out.length) tokenClauses.push(out);
    });

    return tokenClauses;
  }

  function classifySentiment(rawText, ratingPersen) {
    const text = String(rawText || '').trim();
    if (!text || EMPTY_TEXT_RE.test(text)) {
      return 'Netral';
    }

    let negHits = 0;
    NEGATIVE_CUES.forEach(function (re) {
      if (re.test(text)) negHits++;
    });

    let sugHits = 0;
    SUGGESTION_CUES.forEach(function (re) {
      if (re.test(text)) sugHits++;
    });

    // Untuk positif, kurangi false-positive jika kalimat panjang berisi keluhan/saran
    let posHits = 0;
    POSITIVE_CUES.forEach(function (re) {
      if (re.test(text)) posHits++;
    });

    // Cek pola "tidak ada kritik" atau "tidak masalah" sebagai positif/netral
    if (/\b(tidak\s+ada\s+kritik|nggak\s+ada\s+kritik|ga\s+ada\s+kritik)\b/i.test(text)) {
      return 'Apresiasi';
    }

    // Jika teks sangat pendek seperti "Alhamdulillah sudah bagus" atau "Sudah sangat bagus"
    if (negHits === 0 && posHits > 0 && text.length < 180) {
      // Kalau juga ada permintaan/saran eksplisit -> Saran
      if (sugHits > 0 || /\b(namun|tapi|tetapi|kecuali|mohon|kurang|ditingkatkan|ditambah|diperbaiki|difasilitasi)\b/i.test(text)) {
        return 'Saran';
      }
      return 'Apresiasi';
    }

    // Jika ada keluhan jelas
    if (negHits > 0) {
      if (posHits > 0 && text.length > 260) {
        // Tetap prioritaskan Keluhan jika indikator negatif >= 2
        return negHits >= 2 ? 'Keluhan' : 'Campuran';
      }
      return 'Keluhan';
    }

    if (sugHits > 0) {
      return 'Saran';
    }

    if (posHits > 0) {
      return 'Apresiasi';
    }

    // Fallback ringan ke rating jika tersedia & rendah (< 60%)
    const pct = Number(ratingPersen);
    if (Number.isFinite(pct) && pct > 0 && pct < 60) {
      return 'Keluhan';
    }

    return 'Saran';
  }

  function isValidContentWord(w) {
    if (!w || w.length < 3) return false;
    if (STOPWORDS.has(w)) return false;
    if (/^\d+$/.test(w)) return false;
    return true;
  }

  function isInterestingNgram(tokens) {
    if (!tokens || tokens.length < 2) return false;
    // Token pertama dan terakhir harus kata bermakna (bukan stopword / kata pengisi)
    const first = tokens[0];
    const last = tokens[tokens.length - 1];
    if (STOPWORDS.has(first) && !ISSUE_WORDS.has(first)) return false;
    if (STOPWORDS.has(last) && !ISSUE_WORDS.has(last)) return false;
    if (first === 'tidak' || first === 'belum' || first === 'sangat') return false;
    if (last === 'tidak' || last === 'belum' || last === 'kurang') return false;
    if (first === last) return false;
    // Harus ada minimal 2 kata bermakna yang tidak semuanya filler
    let meaningful = 0;
    let nonFiller = 0;
    tokens.forEach(function (t) {
      if (isValidContentWord(t) || ISSUE_WORDS.has(t)) meaningful++;
      if (!FILLER_PHRASE_WORDS.has(t) && !STOPWORDS.has(t)) nonFiller++;
    });
    if (meaningful < 2 || nonFiller < 1) return false;
    // Hindari frasa umum yang tidak spesifik
    const joined = tokens.join(' ');
    const blockedPhrases = new Set([
      'orang tua', 'wali santri', 'wali murid', 'terima kasih', 'kurang lebih',
      'tidak ada', 'belum ada', 'sudah ada', 'anak anak', 'bisa lebih',
      'sudah bagus', 'sangat bagus', 'sangat baik', 'sudah baik', 'baik baik',
      'sekolah umum', 'bapak ibu', 'mohon maaf', 'saat ini', 'kali ini',
      'tahun lalu', 'bulan lalu', 'hari ini', 'pagi hari', 'malam hari',
      'semua sudah', 'segera di', 'bisa jadi', 'ikut serta', 'selama ini',
      'akhir akhir', 'keadaan anak', 'dengan baik', 'lebih baik', 'lebih bagus',
      'saling menjaga', 'saling curiga', 'kelas bilingual', 'kelas tahfidz',
      'pihak sekolah', 'pihak pondok', 'pihak asrama', 'lingkungan pondok',
      'lingkungan asrama', 'lingkungan sekolah', 'kelas kelas', 'teman teman',
      'guru guru', 'kegiatan anak', 'kegiatan santri', 'hak orang', 'barang milik',
      'orang lain', 'milik orang', 'tidak tahu', 'tidak pernah', 'sudah pernah',
      'pernah bilang', 'kata anak', 'cerita anak', 'info anak', 'putra kami',
      'putri kami', 'anak kami', 'anak saya', 'kebutuhan utama', 'aman dan nyaman',
      'arab dan bahasa', 'nilai nilai', 'nilai adab', 'adab dan amanah',
      'tindak lanjut', 'lebih jelas', 'lebih tegas', 'lebih baik', 'kurang jelas'
    ]);
    if (blockedPhrases.has(joined)) return false;
    // Hindari potongan "X dan Y" jika salah satu tokennya juga muncul parsial atau sangat umum
    if (tokens.length === 3 && (tokens[1] === 'dan' || tokens[1] === 'atau')) {
      if (STOPWORDS.has(tokens[0]) || STOPWORDS.has(tokens[2])) return false;
      if (tokens[0] === 'arab' && tokens[2] === 'bahasa') return false;
    }
    // Hindari pola kata berulang ganda ("kamar kamar", "nilai nilai adab")
    if (new Set(tokens).size === 1) return false;
    for (let j = 0; j < tokens.length - 1; j++) {
      if (tokens[j] === tokens[j + 1]) return false;
    }
    return true;
  }

  function extractDynamicNgrams(rows, opts) {
    const minTickets = (opts && opts.minTickets) || 2;
    const phraseMap = {};

    rows.forEach(function (row) {
      const text = String(row.kritik || '').trim();
      if (!text || EMPTY_TEXT_RE.test(text)) return;

      const clauses = normalizeForNgram(text);
      const seenInTicket = new Set();

      clauses.forEach(function (tokens) {
        // Bangun 2-gram dan 3-gram (boleh mengandung 'kurang'/'tidak'/'terlalu' di tengah!)
        for (let size = 2; size <= 3; size++) {
          for (let i = 0; i <= tokens.length - size; i++) {
            const slice = tokens.slice(i, i + size);
            if (!isInterestingNgram(slice)) continue;
            // Untuk 3-gram, pastikan token tengah bukan kata sambung random
            if (size === 3) {
              const mid = slice[1];
              const allowedMid = new Set(['kurang', 'tidak', 'belum', 'terlalu', 'dan', 'di', 'mandi', 'air', 'angin', 'ulang', 'kamar', 'kelas', 'uang', 'barang', 'wali', 'sering', 'sangat', 'sudah', 'harus', 'mata', 'kegiatan', 'orang', 'anak', 'ruang', 'tempat']);
              if (STOPWORDS.has(mid) && !allowedMid.has(mid) && !ISSUE_WORDS.has(mid)) continue;
            }
            const key = slice.join(' ');
            if (!phraseMap[key]) {
              phraseMap[key] = {
                key: 'ng_' + key,
                label: key,
                size: size,
                occurrenceCount: 0,
                ticketIds: new Set(),
                tickets: [],
                ratingPctSum: 0,
                ratingCount: 0,
                sentimentCounts: { keluhan: 0, saran: 0, apresiasi: 0, campuran: 0 }
              };
            }
            const entry = phraseMap[key];
            entry.occurrenceCount++;
            if (!seenInTicket.has(key)) {
              seenInTicket.add(key);
              entry.ticketIds.add(row.id);
              const sent = row._sentiment || classifySentiment(text, row.ratingPersen);
              if (sent === 'Keluhan') entry.sentimentCounts.keluhan++;
              else if (sent === 'Apresiasi') entry.sentimentCounts.apresiasi++;
              else if (sent === 'Campuran') entry.sentimentCounts.campuran++;
              else entry.sentimentCounts.saran++;

              const pct = Number(row.ratingPersen);
              if (Number.isFinite(pct) && pct > 0) {
                entry.ratingPctSum += pct;
                entry.ratingCount++;
              }
              entry.tickets.push({
                id: row.id,
                snippet: buildSnippet(text, slice),
                matchTerms: slice.concat([key])
              });
            }
          }
        }
      });
    });

    let candidates = Object.keys(phraseMap)
      .map(function (k) { return phraseMap[k]; })
      .filter(function (e) { return e.ticketIds.size >= minTickets; });

    // Urutkan: jumlah tiket unik terbanyak, preferensi 3-gram jika sama, lalu occurrenceCount
    candidates.sort(function (a, b) {
      if (b.ticketIds.size !== a.ticketIds.size) return b.ticketIds.size - a.ticketIds.size;
      if (b.size !== a.size) return b.size - a.size;
      return b.occurrenceCount - a.occurrenceCount;
    });

    // Subsumption: buang 2-gram jika selalu muncul bersama 3-gram yang sudah dipilih (>= 80% overlap)
    const kept = [];
    candidates.forEach(function (cand) {
      if (cand.size === 2) {
        const subsumed = kept.some(function (k) {
          if (k.size !== 3) return false;
          if (k.label.indexOf(cand.label) === -1) return false;
          return k.ticketIds.size >= Math.ceil(cand.ticketIds.size * 0.75);
        });
        if (subsumed) return;
      }
      // Jangan tampilkan 3-gram "kamar mandi kotor" + "mandi kotor santri" yang overlap > 85%
      const nearDup = kept.some(function (k) {
        if (k.label.indexOf(cand.label) !== -1 || cand.label.indexOf(k.label) !== -1) {
          let overlap = 0;
          cand.ticketIds.forEach(function (id) { if (k.ticketIds.has(id)) overlap++; });
          return overlap / Math.min(k.ticketIds.size, cand.ticketIds.size) >= 0.8;
        }
        return false;
      });
      if (nearDup) return;
      kept.push(cand);
    });

    return kept;
  }

  function extractSingleWords(rows, minTickets) {
    const min = minTickets || 2;
    const wordMap = {};
    // Pertahankan istilah domain penting walau kadang singkat
    const keepShort = new Set(['ac', 'wc', 'hp', 'wa', 'ig']);

    rows.forEach(function (row) {
      const text = String(row.kritik || '').trim();
      if (!text || EMPTY_TEXT_RE.test(text)) return;

      const clauses = normalizeForNgram(text);
      const seenInTicket = new Set();

      clauses.forEach(function (tokens) {
        tokens.forEach(function (w) {
          if (!keepShort.has(w) && !isValidContentWord(w)) return;
          if (w === 'tidak' || w === 'belum' || w === 'bukan' || w === 'jangan' || w === 'kurang') return;
          if (w === 'kamar') { /* valid domain word */ }
          if (!wordMap[w]) {
            wordMap[w] = {
              key: 'wd_' + w,
              label: w,
              occurrenceCount: 0,
              ticketIds: new Set(),
              tickets: [],
              ratingPctSum: 0,
              ratingCount: 0,
              sentimentCounts: { keluhan: 0, saran: 0, apresiasi: 0, campuran: 0 }
            };
          }
          const entry = wordMap[w];
          entry.occurrenceCount++;
          if (!seenInTicket.has(w)) {
            seenInTicket.add(w);
            entry.ticketIds.add(row.id);
            const sent = row._sentiment || classifySentiment(text, row.ratingPersen);
            if (sent === 'Keluhan') entry.sentimentCounts.keluhan++;
            else if (sent === 'Apresiasi') entry.sentimentCounts.apresiasi++;
            else if (sent === 'Campuran') entry.sentimentCounts.campuran++;
            else entry.sentimentCounts.saran++;

            const pct = Number(row.ratingPersen);
            if (Number.isFinite(pct) && pct > 0) {
              entry.ratingPctSum += pct;
              entry.ratingCount++;
            }
            entry.tickets.push({
              id: row.id,
              snippet: buildSnippet(text, [w]),
              matchTerms: [w]
            });
          }
        });
      });
    });

    return Object.keys(wordMap)
      .map(function (k) { return wordMap[k]; })
      .filter(function (e) { return e.ticketIds.size >= min; })
      .sort(function (a, b) {
        if (b.ticketIds.size !== a.ticketIds.size) return b.ticketIds.size - a.ticketIds.size;
        return b.occurrenceCount - a.occurrenceCount;
      });
  }

  function extractTopicKeywords(rows, options) {
    const excludePraise = Boolean(options && options.sentimentFilter === 'actionable');
    const results = [];
    const coveredByTopic = new Set();

    TOPIC_RULES.forEach(function (rule) {
      if (excludePraise && rule.key === 'apresiasi_umum') return;
      const ticketIds = new Set();
      const tickets = [];
      let occurrenceCount = 0;
      let ratingPctSum = 0;
      let ratingCount = 0;
      const sentimentCounts = { keluhan: 0, saran: 0, apresiasi: 0, campuran: 0 };

      rows.forEach(function (row) {
        const text = String(row.kritik || '').trim();
        if (!text || EMPTY_TEXT_RE.test(text)) return;

        // Hanya masukkan "apresiasi_umum" jika sentimen tiket memang Apresiasi
        if (rule.key === 'apresiasi_umum' && row._sentiment !== 'Apresiasi') return;

        let matched = false;
        rule.patterns.forEach(function (re) {
          const flags = re.flags.indexOf('g') === -1 ? (re.flags + 'g') : re.flags;
          const gre = new RegExp(re.source, flags);
          const m = text.match(gre);
          if (m && m.length) {
            matched = true;
            occurrenceCount += m.length;
          }
        });

        if (matched && !ticketIds.has(row.id)) {
          ticketIds.add(row.id);
          if (rule.key !== 'apresiasi_umum') coveredByTopic.add(row.id);
          const sent = row._sentiment || classifySentiment(text, row.ratingPersen);
          if (sent === 'Keluhan') sentimentCounts.keluhan++;
          else if (sent === 'Apresiasi') sentimentCounts.apresiasi++;
          else if (sent === 'Campuran') sentimentCounts.campuran++;
          else sentimentCounts.saran++;

          const pct = Number(row.ratingPersen);
          if (Number.isFinite(pct) && pct > 0) {
            ratingPctSum += pct;
            ratingCount++;
          }
          tickets.push({
            id: row.id,
            snippet: buildSnippet(text, rule.highlightTerms),
            matchTerms: rule.highlightTerms
          });
        }
      });

      if (ticketIds.size > 0) {
        results.push({
          key: rule.key,
          label: rule.label,
          occurrenceCount: occurrenceCount,
          ticketIds: ticketIds,
          tickets: tickets,
          ratingPctSum: ratingPctSum,
          ratingCount: ratingCount,
          sentimentCounts: sentimentCounts,
          source: 'topik'
        });
      }
    });

    // Tambahkan frasa otomatis baru yang muncul >= 2 tiket dan TIDAK terwakili penuh oleh topik di atas
    const dynamic = extractDynamicNgrams(rows, { minTickets: 2 });
    const topicTokens = new Set();
    results.forEach(function (res) {
      res.label.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).forEach(function (w) {
        if (w.length >= 3) topicTokens.add(w);
      });
    });

    dynamic.forEach(function (ng) {
      // Cek apakah frasa dinamis ini sudah diwakili oleh 1 topik dengan overlap >= 70%
      const redundant = results.some(function (existing) {
        let overlap = 0;
        ng.ticketIds.forEach(function (id) { if (existing.ticketIds.has(id)) overlap++; });
        const ratio = overlap / ng.ticketIds.size;
        return ratio >= 0.7;
      });
      if (redundant) return;
      // Juga cek jika semua kata pada frasa dinamis merupakan kata generik
      if (ng.ticketIds.size < 2) return;
      ng.source = 'otomatis';
      ng.label = 'Masukan Terkait: ' + toDisplayPhrase(ng.label);
      results.push(ng);
    });

    results.sort(function (a, b) {
      if (b.ticketIds.size !== a.ticketIds.size) return b.ticketIds.size - a.ticketIds.size;
      if (a.source !== b.source) return a.source === 'topik' ? -1 : 1;
      return b.occurrenceCount - a.occurrenceCount;
    });

    return results;
  }

  const ACRONYMS = new Set(['ac', 'wc', 'hp', 'wa', 'ig', 'ipp', 'ikt', 'ksu', 'bsi', 'cctv', 'ppdb', 'pbm', 'kbm', 'nps', 'lcd', 'sd', 'smp', 'sma']);

  function toDisplayPhrase(str) {
    const s = String(str || '').trim();
    if (!s) return '';
    const words = s.split(/\s+/).map(function (w) {
      return ACRONYMS.has(w.toLowerCase()) ? w.toUpperCase() : w;
    });
    const joined = words.join(' ');
    return joined.charAt(0).toUpperCase() + joined.slice(1);
  }

  function buildSnippet(rawText, terms) {
    const clean = String(rawText || '').replace(/\s+/g, ' ').trim();
    if (clean.length <= 210) return clean;
    const lower = clean.toLowerCase();
    let bestPos = -1;
    const arr = Array.isArray(terms) ? terms : [];
    for (let i = 0; i < arr.length; i++) {
      const t = String(arr[i] || '').toLowerCase().trim();
      if (!t || t.length < 2) continue;
      const idx = lower.indexOf(t);
      if (idx !== -1) {
        bestPos = idx;
        break;
      }
    }
    if (bestPos === -1) return clean.slice(0, 200) + '…';
    const start = Math.max(0, bestPos - 65);
    const end = Math.min(clean.length, start + 210);
    return (start > 0 ? '…' : '') + clean.slice(start, end).trim() + (end < clean.length ? '…' : '');
  }

  function dominantSentiment(counts) {
    const k = counts.keluhan || 0;
    const s = counts.saran || 0;
    const a = counts.apresiasi || 0;
    const c = counts.campuran || 0;
    if (k > 0 && a > 0 && k === a) return 'Campuran';
    if (k >= s && k >= a && k >= c && k > 0) return 'Keluhan';
    if (a > k && a >= s && a > 0) return 'Apresiasi';
    if (c > k && c > s && c > a) return 'Campuran';
    return 'Saran';
  }

  function finalizeItems(rawItems, analyzedRows, limit) {
    const maxItems = limit || 12;
    const denom = Math.max(1, analyzedRows);
    return rawItems.slice(0, maxItems).map(function (it) {
      const ticketCount = it.ticketIds ? it.ticketIds.size : 0;
      const avgRatingPct = it.ratingCount > 0 ? Math.round(it.ratingPctSum / it.ratingCount) : 0;
      const avgRatingStars = it.ratingCount > 0 ? Math.round((avgRatingPct / 20) * 10) / 10 : 0;
      const sent = dominantSentiment(it.sentimentCounts || {});
      return {
        key: it.key,
        label: it.label,
        source: it.source || 'otomatis',
        ticketCount: ticketCount,
        occurrenceCount: it.occurrenceCount || ticketCount,
        percent: Math.round((ticketCount / denom) * 100),
        avgRatingPct: avgRatingPct,
        avgRatingStars: avgRatingStars,
        sentiment: sent,
        sentimentCounts: it.sentimentCounts || { keluhan: 0, saran: 0, apresiasi: 0, campuran: 0 },
        tickets: it.tickets || [],
        topExamples: (it.tickets || []).slice(0, 3).map(function (t) { return t.id; })
      };
    });
  }

  /**
   * Analisis kata kunci & frasa otomatis.
   * @param {Array} rows Daftar respons (sudah terfilter)
   * @param {Object} options { mode: 'topic'|'ngram'|'word', limit: 12, sentimentFilter: 'all'|'actionable'|'apresiasi' }
   */
  function analyzeKeywords(rows, options) {
    const opts = options || {};
    const mode = opts.mode || 'topic';
    const limit = Number(opts.limit) || 12;
    const sentimentFilter = opts.sentimentFilter || 'all';
    const list = Array.isArray(rows) ? rows : [];

    // Annotate sentiment sementara (tanpa memutasi objek asli)
    const enriched = [];
    list.forEach(function (r) {
      const text = String(r.kritik || '').trim();
      if (!text || EMPTY_TEXT_RE.test(text)) return;
      const sent = classifySentiment(text, r.ratingPersen);
      if (sentimentFilter === 'actionable' && sent === 'Apresiasi') return;
      if (sentimentFilter === 'keluhan' && sent !== 'Keluhan' && sent !== 'Campuran') return;
      if (sentimentFilter === 'apresiasi' && sent !== 'Apresiasi') return;
      enriched.push(Object.assign({}, r, { _sentiment: sent }));
    });

    const minTickets = enriched.length <= 5 ? 1 : 2;
    let rawItems = [];
    if (mode === 'ngram') {
      rawItems = extractDynamicNgrams(enriched, { minTickets: minTickets }).map(function (it) {
        it.label = toDisplayPhrase(it.label);
        it.source = 'otomatis';
        return it;
      });
    } else if (mode === 'word') {
      rawItems = extractSingleWords(enriched, minTickets).map(function (it) {
        it.label = toDisplayPhrase(it.label);
        it.source = 'otomatis';
        return it;
      });
    } else {
      rawItems = extractTopicKeywords(enriched, { sentimentFilter: sentimentFilter });
    }

    // Ringkasan sentimen teks seluruh data yang dianalisis
    const sentimentTotals = { keluhan: 0, saran: 0, apresiasi: 0, campuran: 0 };
    enriched.forEach(function (r) {
      if (r._sentiment === 'Keluhan') sentimentTotals.keluhan++;
      else if (r._sentiment === 'Apresiasi') sentimentTotals.apresiasi++;
      else if (r._sentiment === 'Campuran') sentimentTotals.campuran++;
      else sentimentTotals.saran++;
    });

    return {
      mode: mode,
      sentimentFilter: sentimentFilter,
      totalRows: list.length,
      analyzedRows: enriched.length,
      sentimentTotals: sentimentTotals,
      items: finalizeItems(rawItems, enriched.length, limit)
    };
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function highlightText(rawText, matchTerms) {
    const safe = escapeHtml(rawText || '');
    const terms = Array.isArray(matchTerms) ? matchTerms : [];
    const cleaned = Array.from(new Set(
      terms.map(function (t) { return String(t || '').trim(); })
        .filter(function (t) { return t.length >= 2; })
    )).sort(function (a, b) { return b.length - a.length; });

    if (!cleaned.length) return safe;
    const escaped = cleaned.map(function (t) {
      return escapeHtml(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    });
    const re = new RegExp('(' + escaped.join('|') + ')', 'gi');
    return safe.replace(re, '<mark class="kw-mark">$1</mark>');
  }

  function sentimentColor(sentiment, isDark) {
    if (sentiment === 'Keluhan') return isDark ? '#F87171' : '#DC2626';
    if (sentiment === 'Apresiasi') return isDark ? '#34D399' : '#059669';
    if (sentiment === 'Campuran') return isDark ? '#FB923C' : '#EA580C';
    return isDark ? '#FBBF24' : '#D97706';
  }

  function computeStatsSummary(rows) {
    const list = Array.isArray(rows) ? rows : [];
    const total = list.length;
    const byStatus = { Baru: 0, Diproses: 0, Selesai: 0 };
    const byUrgency = { Darurat: 0, Segera: 0, Biasa: 0, 'Data Lama': 0 };
    const byCategory = {};
    const byLokasi = {};
    const byProgram = {};
    const bySource = {};
    let starSum = 0;
    let pctSum = 0;
    let npsCount = 0;
    let promoters = 0;
    let passives = 0;
    let detractors = 0;
    let waCount = 0;

    list.forEach(function (r) {
      const s = Number(r.ratingBintang);
      const p = Number(r.ratingPersen);
      if (Number.isFinite(s)) starSum += s;
      if (Number.isFinite(p)) pctSum += p;

      if (r.status === 'Selesai') byStatus.Selesai++;
      else if (r.status === 'Diproses') byStatus.Diproses++;
      else byStatus.Baru++;

      if (r.urgensi === 'Darurat') byUrgency.Darurat++;
      else if (r.urgensi === 'Segera') byUrgency.Segera++;
      else if (r.urgensi === 'Biasa') byUrgency.Biasa++;
      else byUrgency['Data Lama']++;

      if (r.perluDihubungi === 'Ya') waCount++;

      const cat = r.content || 'Lainnya';
      if (!byCategory[cat]) byCategory[cat] = { count: 0, pctSum: 0 };
      byCategory[cat].count++;
      if (Number.isFinite(p)) byCategory[cat].pctSum += p;

      const lok = r.lokasi || 'Tidak diisi';
      if (!byLokasi[lok]) byLokasi[lok] = { count: 0, pctSum: 0 };
      byLokasi[lok].count++;
      if (Number.isFinite(p)) byLokasi[lok].pctSum += p;

      const prog = r.program || 'Tidak diisi';
      if (!byProgram[prog]) byProgram[prog] = { count: 0, pctSum: 0 };
      byProgram[prog].count++;
      if (Number.isFinite(p)) byProgram[prog].pctSum += p;

      const src = r.source || 'Lainnya';
      bySource[src] = (bySource[src] || 0) + 1;

      if (r.npsScore !== null && r.npsScore !== undefined && r.npsScore !== '') {
        const n = Number(r.npsScore);
        if (Number.isFinite(n)) {
          npsCount++;
          if (n >= 9) promoters++;
          else if (n >= 7) passives++;
          else detractors++;
        }
      }
    });

    const npsScore = npsCount > 0 ? Math.round(((promoters - detractors) / npsCount) * 100) : null;

    return {
      total: total,
      avgStars: total ? Math.round((starSum / total) * 100) / 100 : 0,
      avgPct: total ? Math.round(pctSum / total) : 0,
      npsCount: npsCount,
      npsScore: npsScore,
      promoters: promoters,
      passives: passives,
      detractors: detractors,
      waCount: waCount,
      byStatus: byStatus,
      byUrgency: byUrgency,
      byCategory: byCategory,
      byLokasi: byLokasi,
      byProgram: byProgram,
      bySource: bySource
    };
  }

  function wrapChartLabel(label, maxChars) {
    const s = String(label || '').trim();
    const limit = maxChars || 40;
    if (s.length <= limit) return s;

    // Prioritaskan potong rapi sebelum tanda kurung "(" agar sub-detail turun baris dengan estetik
    const parenIdx = s.indexOf(' (');
    if (parenIdx > 8 && parenIdx <= limit + 8 && (s.length - parenIdx - 1) <= limit + 8) {
      return [s.slice(0, parenIdx).trim(), s.slice(parenIdx + 1).trim()];
    }

    const words = s.split(/\s+/);
    const lines = [];
    let current = '';
    words.forEach(function (w) {
      const candidate = current ? (current + ' ' + w) : w;
      if (candidate.length <= limit || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = w;
      }
    });
    if (current) lines.push(current);
    return lines.length > 2 ? [lines[0], lines.slice(1).join(' ')] : lines;
  }

  global.DAFIcareAnalytics = {
    analyzeKeywords: analyzeKeywords,
    classifySentiment: classifySentiment,
    highlightText: highlightText,
    sentimentColor: sentimentColor,
    computeStatsSummary: computeStatsSummary,
    wrapChartLabel: wrapChartLabel
  };
})(window);
