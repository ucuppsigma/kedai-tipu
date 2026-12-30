'use strict';
// Si Kecil AwAw - data bersama (dipakai server dan klien).
// Urutan MEANS dan CLUES sama dengan nomor gambar kecil/means/NN.webp dan kecil/clue/NN.webp (NN = indeks + 1).
(function (root) {
  const MEANS = ['Isolasi', 'Batu Bata', 'Insulin', 'Kawat Baja', 'Tali Sepatu',
    'Meriam Mini', 'Pistol', 'Obeng', 'Lilin Besar', 'Waduk',
    'Sianida', 'Jembatan Rapuh', 'Selang', 'Pisau Dapur', 'Senapan',
    'Gas Beracun', 'Tombak', 'Petasan Rakitan', 'Ember Air', 'Bisa Ular',
    'Busur Silang', 'Panah', 'Pedang', 'Balkon Rapuh', 'Senjata Rakitan',
    'Kembang Api', 'Jarum', 'Jamur Beracun', 'Gembok', 'Rantai Besi',
    'Botol Kaca', 'Palu', 'Gunting', 'Linggis', 'Kunci Inggris',
    'Labu Kimia', 'Jam Saku', 'Senter Besar', 'Lonceng', 'Lentera'];
  const CLUES = ['Kertas Sembahyang', 'Sushi', 'Tiket Bioskop', 'Kursi', 'Perban',
    'Lilin', 'Serpihan Cat', 'Koper', 'Karpet', 'Jam Tangan',
    'Bubur', 'Gorden', 'Bantal', 'Sate', 'Charger',
    'Klip Kertas', 'Foto Polaroid', 'Gelas Kopi', 'Nota Belanja', 'Botol Air Mineral',
    'Kunci Cadangan', 'Surat Cinta', 'Buku Harian', 'Bunga Layu', 'Payung Basah',
    'Kalender Sobek', 'Kartu Nama', 'Struk Restoran', 'Koran Lama', 'Sepatu Hak Tinggi',
    'Kalender', 'Topi', 'Boneka', 'Piring Pecah', 'Kacamata',
    'Tas Belanja', 'Remote TV', 'Botol Parfum', 'Foto Keluarga', 'Helm'];

  // keluarga barang yang mirip (nomor gambar 1-40). Dipakai untuk membuat kartu Accomplice mirip milik Murderer.
  const FAM_M = [
    [3, 11, 16, 20, 28, 36], // racun
    [8, 14, 17, 22, 23, 27, 33], // benda tajam
    [6, 7, 15, 21, 25], // senjata api dan jarak jauh
    [2, 31, 32, 34, 35, 37, 38, 39], // benda tumpul
    [1, 4, 5, 13, 29, 30], // jerat dan pengikat
    [9, 18, 26, 40], // api dan ledakan
    [10, 12, 19, 24], // lingkungan dan jatuh
  ].map((f) => f.map((n) => n - 1));
  const FAM_C = [
    [2, 11, 14, 18, 20], // makanan dan minuman
    [1, 3, 19, 22, 23, 26, 27, 28, 29, 31], // kertas dan dokumen
    [4, 6, 8, 9, 12, 13, 34], // perabot dan rumah
    [10, 30, 32, 35, 36, 40], // pakaian dan aksesori
    [5, 7, 15, 16, 17, 21, 24, 25, 33, 37, 38, 39], // barang pribadi
  ].map((f) => f.map((n) => n - 1));

  // 6 kategori petunjuk Forensic, masing-masing 10 pilihan
  const CATS = [
    { n: 'Penyebab Kejadian', c: '#e0604f', o: ['Kondisi Medis', 'Kecelakaan', 'Faktor Lingkungan', 'Keadaan Tidak Wajar', 'Kejadian Mendadak', 'Riwayat Sebelumnya', 'Faktor Eksternal', 'Belum Diketahui', 'Dugaan Keterlibatan Pihak Lain', 'Dua Peristiwa Berkaitan'] },
    { n: 'Lokasi Kejadian', c: '#4fa3e0', o: ['Area Pribadi', 'Area Publik', 'Tempat Tertutup', 'Area Terbuka', 'Dekat Pintu Masuk', 'Dekat Jendela', 'Area Penyimpanan', 'Tempat Pertemuan', 'Area Transit', 'Lokasi Tidak Sesuai Dugaan'] },
    { n: 'Kondisi Barang Bukti', c: '#e0b43a', o: ['Barang Masih Utuh', 'Barang Mengalami Kerusakan', 'Barang Berpindah Tempat', 'Barang Tertinggal', 'Barang Tidak Lengkap', 'Barang Tidak Dikenal', 'Barang Milik Korban', 'Barang Milik Orang Lain', 'Barang Ditemukan Terlambat', 'Barang Tidak Sesuai Tempatnya'] },
    { n: 'Kondisi Ruangan', c: '#5fbf7a', o: ['Ruangan Sangat Rapi', 'Ruangan Berantakan', 'Pencahayaan Minim', 'Ruangan Kosong', 'Ada Benda yang Bergeser', 'Ruangan Terkunci', 'Terdapat Barang Pribadi', 'Ruangan Sedang Digunakan', 'Ada Bagian yang Tidak Biasa', 'Ruangan Baru Dibersihkan'] },
    { n: 'Kondisi Korban', c: '#b27be0', o: ['Korban Tinggal Sendiri', 'Korban Memiliki Riwayat Medis', 'Korban Memiliki Rutinitas Tertentu', 'Korban Baru Tiba', 'Korban Memiliki Agenda', 'Korban Memiliki Barang Khusus', 'Korban Mengenal Lokasi', 'Korban Memiliki Hubungan Sosial', 'Identitas Korban Belum Lengkap', 'Aktivitas Terakhir Tidak Diketahui'] },
    { n: 'Hubungan Kejadian', c: '#e07fa8', o: ['Ada Janji Pertemuan', 'Ada Perselisihan Sebelumnya', 'Ada Hubungan Keluarga', 'Ada Hubungan Pekerjaan', 'Ada Komunikasi Terakhir', 'Ada Saksi Tidak Langsung', 'Ada Barang yang Dipinjam', 'Ada Informasi yang Disembunyikan', 'Ada Keterkaitan dengan Kejadian Lama', 'Ada Orang yang Memberikan Informasi Keliru'] },
  ];

  const ROLES = {
    forensic: { n: 'Forensic Scientist', side: 'good', d: 'Kamu tahu segalanya: siapa pelakunya dan kartu pilihannya. Kamu hanya boleh memberi petunjuk lewat papan kategori, dan dilarang bicara spesifik.' },
    witness: { n: 'Witness', side: 'good', d: 'Saksi mata. Kamu melihat dua orang jahat (pelaku dan kaki tangannya), tapi tidak tahu mana yang mana. Rahasiakan dirimu, atau Murderer akan memburumu di akhir.' },
    investigator: { n: 'Investigator', side: 'good', d: 'Tanpa kemampuan khusus. Analisis petunjuk Forensic dan cocokkan dengan kartu di meja untuk menemukan pelaku, Alat, dan Barang Buktinya.' },
    labtech: { n: 'Lab Technician', side: 'good', d: 'Punya satu kesempatan rahasia: memeriksa satu kartu milik pemain lain ke Forensic untuk memastikan apakah kartu itu barang bukti kejahatan.' },
    murderer: { n: 'Murderer', side: 'evil', d: 'Pelaku utama. Pilih 1 Alat Pembunuh dan 1 Barang Bukti dari kartumu. Berbaurlah dan belokkan arah diskusi. Kalau kasus terpecahkan, tebak siapa Witness untuk membalikkan keadaan.' },
    accomplice: { n: 'Accomplice', side: 'evil', d: 'Kaki tangan. Kamu tahu siapa Murderer dan kartu pilihannya. Pecah fokus Investigator dan alihkan tuduhan.' },
    insideman: { n: 'Inside Man', side: 'evil', d: 'Penyusup. Kamu tidak tahu siapa Murderer dan Accomplice. Sekali dalam game, kamu mencuri Police Badge milik orang lain supaya ia tak bisa menuduh.' },
  };

  const D = { MEANS, CLUES, FAM_M, FAM_C, CATS, ROLES };
  if (typeof module !== 'undefined' && module.exports) module.exports = D; else root.KD = D;
}(typeof self !== 'undefined' ? self : this));
