# Kedai Tipu

Game gertak kartu + rusian roulette untuk 2-10 pemain, dimainkan di browser.

## Menjalankan di komputer sendiri
1. Pasang Node.js (versi 18 atau lebih baru) dari https://nodejs.org
2. Buka terminal di folder ini, lalu jalankan:

       npm install
       npm start

3. Buka http://localhost:3000

Teman yang satu WiFi bisa membuka http://ALAMAT-IP-KOMPUTERMU:3000 (cek IP dengan `ipconfig` di Windows).
Kalau tidak bisa, izinkan Node.js di firewall.

## Main online (beda jaringan)
Unggah folder ini (tanpa node_modules) ke GitHub, lalu buat "Web Service" di hosting Node seperti Render atau Railway.
Build command: `npm install`, start command: `npm start`.
Hosting statis (misalnya GitHub Pages) tidak bisa, karena game ini butuh server.

## Aturan
- Host membuat room dan membagikan kode 5 huruf. Pengaturan hanya bisa diubah sebelum mulai.
- Tiap ronde satu pemain mengocok (bergiliran), penjaga bar menentukan King, Queen, Jack, atau As.
- Pengocok jalan duluan. Lempar 1-3 kartu tertutup, atau tuduh pemain tepat sebelummu.
- Jumlah tiap kartu di dek terbatas: pemain yang masih hidup + 2 (4 orang = 6 As, 6 King, 6 Queen, 6 Jack), ditambah Joker.
- Game dibuka dengan cutscene cerita. Iuran per pemain bisa diatur host; hadiah = iuran x jumlah pemain.
- Joker berlaku sebagai kartu apa pun.
- Tuduhan benar: yang dituduh main roulette. Salah: penuduh yang main.
- Setelah roulette, ronde selesai. Pemain terakhir yang bertahan menang.
- Kalau hanya kamu yang masih punya kartu, kamu wajib menuduh.
- Waktu giliran habis: satu kartu acak dilempar otomatis.

## Ganti gambar kartu
Timpa file di `public/cards/` (A.jpg, K.jpg, Q.jpg, J.jpg, JOKER.jpg), ukuran ideal 340 x 488.

## Mode Ilegal (ada skill)
Dipilih saat membuat room (atau diubah host di lobi). Tiap pemain mulai dengan 2 skill acak, dan dapat 1 skill baru tiap ronde (simpan maksimal 3). Skill hanya bisa dipakai saat giliranmu, dan setiap skill sekali pakai.
- Mata Elang: lihat berapa kartu target dan Joker yang dipegang satu lawan.
- Tangan Dewa: satu kartu acakmu yang salah berubah jadi kartu yang diminta bartender.
- Rampas Takdir: tukar satu kartu acakmu dengan satu kartu acak lawan.
- Peluru Terkutuk: peluang lawan kena roulette ronde ini naik 30% dari sisa peluang amannya.
- Jimat Nasib: kalau kamu kena roulette ronde ini, 50% peluru meleset.
- Mata Ketiga: intip satu kartu acak dari lemparan terakhir lawan.
Angka-angka skill ada di bagian atas `server.js` (CURSE_BONUS, CHARM_SAVE, MAX_SKILLS).

Mode Ilegal punya cutscene pembuka sendiri (gambar `public/story/ilg1-4.jpg`).

### Kartu ekstra (Mode Ilegal)
Tiap ronde, tiap pemain mendapat beberapa "undian" kartu ekstra (Kartu Balik atau Kartu Lewati). Tiap undian belum tentu berhasil, jadi bisa dapat 2 kartu, 1 kartu, atau tidak sama sekali. Kartu ekstra tampil terpisah di kiri bawah dan hanya dipakai saat kamu harus roulette:
- Kartu Balik: pistol berpindah ke lawan dalam tuduhan itu. Lawan yang menerima boleh membalas dengan kartu miliknya.
- Kartu Lewati: kamu lolos, tidak ada yang menembak di ronde itu.
Kartu yang tidak terpakai hangus saat ronde berakhir. Pengaturannya (aktif/mati, peluang tiap undian, jumlah undian per ronde) ada di panel host sebelum game mulai. Gambar kartunya ada di `public/cards/` (rev_*.jpg dan skip_*.jpg).

Saat game selesai, pemenang dirayakan dengan cutscene 3 adegan (gambar `public/story/win1-3.jpg` untuk Standar, `winilg1-3.jpg` untuk Ilegal), lalu muncul layar pemenang.

### Boss fight (Mode Ilegal)
Kalau tinggal satu pemain hidup dan "Boss fight" aktif di pengaturan host, bartender menantangnya bermain blackjack, best of three (menang 2 kali). Tidak ada skill atau kartu ekstra di sini. Menang: pemain membawa hadiah, bartender menghadapi pelatuk, dan pemain jadi bartender berikutnya. Kalah: pemain pulang dengan tangan kosong. Cutscene pembuka, menang, dan kalah punya gambar sendiri (`public/story/boss*.jpg`).

## Penonton
Pemain yang sudah tersingkir bisa melihat tangan semua pemain yang masih hidup (juga kartu ekstra di Mode Ilegal), dan melihat kartu apa yang sedang dipilih pemain yang gilirannya sebelum dilempar. Pemain yang masih hidup tidak menerima data ini.


## Game 2: Sabotase Kapal Selam

Pilih tile **Sabotase Kapal Selam** di menu awal (4-10 pemain, kode room sama seperti Kedai Tipu).

- Kru memperbaiki 5 sistem inti: Oksigen, Sonar, Kemudi, Reaktor, Lambung, sebelum daya kapal habis.
- 1-2 pemain diam-diam jadi penyabot (otomatis 1 untuk 4-6 pemain, 2 untuk 7+; bisa diatur host). Penyabot saling kenal.
- Kapten bergilir sesuai urutan pemain. Kapten memilih 1 sistem rusak dan 2-3 kru (boleh dirinya sendiri).
- Kru terpilih masuk ke ruangan kapal yang rusak (panorama lebar: Oksigen, Sonar, Kemudi, Reaktor, Lambung). Geser kiri-kanan dengan seret, tombol ◀ ▶, atau panah keyboard, lalu cari titik yang berkilau emas dan ketuk untuk membuka tugasnya. Benda lain di ruangan hanya hiasan. Penyabot juga melihat satu titik merah untuk sabotase.
- Tugas yang dikerjakan adalah mini-game sungguhan sesuai sistemnya: Oksigen (timing tekanan), Sonar (ketuk sinyal radar), Kemudi (hafalkan pola kompas), Reaktor (sambung kabel), Lambung (tambal kebocoran).
- Penyabot melihat tombol rahasia "Sabotase diam-diam" selama mengerjakan tugasnya. Hasil tiap anggota (Perbaikan atau Sabotase) dimasukkan ke tumpukan, dikocok, lalu dibuka satu per satu tanpa memperlihatkan siapa pemiliknya.
- Tugas yang tidak selesai saat waktu habis dihitung sebagai Perbaikan.
- Reaktor dan Lambung butuh 2 kartu sabotase agar gagal (hanya jika masih ada 2 penyabot). Sistem lain cukup 1.
- Daya: -10 tiap misi, tambahan -10 jika gagal (bisa diatur). Kru menang bila 5 sistem pulih; penyabot menang bila daya 0.
- Setelah tiap misi ada diskusi di lobi kapal: chat, alibi, dan tuduhan (ketuk pemain). Lalu kapten pindah ke pemain berikutnya.
- Kode: `sub.js` (server), `public/sub.js` + `public/sub.css` (klien).

Boss blackjack memakai gambar kartu remi dari `public/cards/bj_*.jpg` (A/K/Q/J hanya tersedia untuk Spade, sisanya digambar lewat CSS).

Gambar ruangan ada di `public/scenes/` (dibuat lewat skrip, titik klik ada di `meta.js`).

### Peran khusus Kapal Selam (bisa dimatikan host)

- **Kepala Teknisi** (kubu baik): pemegang Kunci Cadangan dan Kunci Master. Mendapat sinyal sandi: dua nama, salah satunya penyabot.
- **Dalang** (kubu jahat): penanam program sabotase. Penyabot lain mengetahui siapa Dalangnya.
- **Daya habis (kubu baik hampir kalah):** Mode Darurat. Kepala Teknisi punya satu kesempatan mengunci sang Dalang. Tebakan benar: kubu baik menang. Salah atau waktu habis: kubu jahat menang.
- **Semua sistem pulih (kubu jahat hampir kalah):** sang Dalang punya satu kesempatan memutus Kunci Master milik Kepala Teknisi. Tebakan benar: kubu jahat menang. Salah atau waktu habis: kubu baik menang.
- Cutscene baru: Mode Darurat, Naik ke permukaan, kemenangan lewat Kunci Cadangan, dan kemenangan lewat kabel Kunci Master.


## Wanderland (game ke-4 di menu)

Board game petualangan online 4-8 pemain (UI bahasa Inggris sesuai spesifikasi). Dibangun di stack project ini
(Node + Express + Socket.IO + JS biasa), bukan React/Firebase seperti di prompt asli, supaya satu server melayani semua game.

- `wander/config.js` angka game (ekonomi, item, misi, event) terpisah dari mekanik.
- `wander/board.js` papan sebagai graph terarah: 84 tile, id unik, `next`, 6 wilayah, jalur aman/ekonomi/eksplorasi, shortcut, slide.
- `wander/engine.js` giliran, gerak, persimpangan, ekonomi, properti/bisnis, trade, timer, reconnect. `tiles.js` (12 tipe tile), `items.js`, `events.js`, `missions.js`, `minigames.js`, `scoring.js`.
- Klien: `public/wander.js` (lobi, papan SVG geser/zoom, HUD), `wander-ui.js` (panel & dialog), `wander-mini.js` (minigame & hasil), `wander.css`.
- Server-authoritative: dadu, gerak, semua transaksi (dicatat di transaction history), Stars, hadiah minigame, skor akhir. Setiap aksi giliran membawa `seq`, aksi ganda/basi ditolak.
- Aturan penting: Coins tidak pernah negatif dan tidak ada eliminasi (biaya operasional bisnis dipotong dari pendapatan, bayar visitor fee maksimal sebesar saldo). Bonus Start 150 hanya saat benar-benar melangkah ke Start. Shield menahan efek negatif dari item, Chaos, Slide dan pajak, bukan visitor fee.
- Tes otomatis: `WL_TEST=1` mengaktifkan aksi `dbg` untuk memicu minigame (hanya untuk tes, jangan diaktifkan di produksi).

Batasan jujur: skor Platform Panic dihitung ulang server dari input yang dikirim klien (ada validasi waktu, tapi bot yang sempurna tetap mungkin); Quick Reaction memakai waktu terima di server sehingga latensi ikut berpengaruh; room disimpan di memori (satu instance, restart server menghapus room); tidak ada karakter animasi frame-by-frame (pion statis dengan animasi gerak); aset visual semuanya digambar dengan kode.
