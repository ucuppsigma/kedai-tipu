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


## UNO (game ke-4 di menu)
Kartu klasik 2-10 pemain. Tujuan: habiskan semua kartu lebih dulu. Dek tak terbatas (kartu dibuat acak saat diambil).

Mode (dipilih host di lobi):
- **Classic**: 0-9, Lewati, Balik, +2, Wild, Wild +4.
- **Flip**: dua sisi. Sisi terang = Classic + Draw One (+1), Wild +2, Flip. Sisi gelap = Tosca/Oranye/Ungu/Pink dengan Draw Five (+5), Lewati Semua, Wild Draw Color. Kartu Flip membalik semuanya.
- **No Mercy**: tumpuk denda (+2/+4/+6/+10, nilai sama atau lebih besar), 7 tukar tangan, 0 oper tangan, Buang Semua, Lewati Semua, Wild Balik +4, Wild +6, Wild +10, Roulette Warna, ambil kartu sampai cocok, 25 kartu = tersingkir (bisa dimatikan).
- **Mix**: pilih jenis kartu yang ikut. Kartu No Mercy tidak berubah saat Flip.

Aturan umum: kartu berwarna/berangka sama boleh ditumpuk sekaligus (Wild, Flip, Buang Semua, Lewati Semua hanya boleh paling atas; 7 dan 0 hanya berlaku untuk kartu terakhir). Tumpuk +2/+4 bisa dimatikan di Classic/Flip/Mix.
Mode Classic dan Flip memakai gambar kartu dari `public/cards/uno/` (dipotong dari gambar yang kamu kirim; Skip Everyone gelap warna Pink/Tosca/Oranye diwarnai ulang dari versi ungu karena tidak ada di gambarmu). No Mercy masih digambar dengan CSS/SVG. Tampilan meja memakai latar bar yang sama dengan Kedai Tipu. Kode: `uno/engine.js` (server), `public/uno.js` dan `public/uno.css` (klien).

## Cara main
Tombol "Cara main" ada di menu awal, lobi, dan di dalam game (isi di `public/help.js`).

## Catatan tes
`WL_TEST=1` mengaktifkan aksi debug untuk tes otomatis saja (jangan dipakai di produksi). `SPEED=n` mempercepat timer.

### UNO, DORR dan UNO GAME
- Sisa 1 kartu: tombol **UNO!** muncul untuk pemainnya, dan tombol **DORR!** muncul di kursinya untuk pemain lain. Siapa yang menekan lebih dulu menang. Kena DORR = +1 kartu.
- Kartu habis: tombol **UNO GAME!**. Kalau ada yang DORR duluan, pemain itu +2 kartu dan game lanjut. Kalau tidak ada yang DORR dalam jendela waktu, dia menang.
- Pengaturan host: `unoBtn` (aktif/nonaktif) dan `unoWin` (3/4/6 detik).
- Gambar kartu No Mercy ada di `public/cards/uno/nm/`. Semua gambar kartu berformat WebP (ringan).

### Menumpuk kartu
- Kartu pertama harus cocok dengan kartu di meja (warna atau angka/simbol sama).
- Kartu berikutnya dalam satu tumpukan harus **berangka/bernilai sama** (warna bebas). Kartu terpilih naik ke baris di atas tangan dan kartu yang bisa ditumpuk menyala hijau.
- Render permainan memakai diff per bagian (tidak membangun ulang seluruh layar), jadi lebih ringan.

### Juara berurutan, penonton, konfirmasi, tumpuk + bebas
- Pemain yang kartunya habis (setelah UNO GAME lolos) mendapat juara 1, 2, 3, ... dan game **terus berjalan** sampai tersisa satu pemain.
- Pemain yang sudah juara atau tersingkir menjadi **penonton**: layarnya menampilkan HUD kartu semua pemain yang masih main.
- Semua kartu harus dikonfirmasi: pilih kartu, lalu tekan **Mainkan**. Tap kartu terpilih untuk membatalkan. Tidak ada kartu yang terkirim otomatis.
- Pengaturan host baru `stackAny` ("Tumpuk + : boleh kartu + apa saja"): saat ada denda tertumpuk, kartu + apa pun boleh ditaruh tanpa harus sama atau lebih besar.
- HUD penonton menghitung ukuran dan tumpang-tindih kartu otomatis (berdasarkan jumlah pemain, jumlah kartu, dan ukuran layar) sehingga semua kartu selalu terlihat di dalam HUD tanpa gulir; dihitung ulang saat layar diubah ukurannya.
- Penonton bisa menyembunyikan/menampilkan HUD kartu dengan tombol toggle (pilihan diingat di browser).
- Kartu + (draw) bisa ditumpuk beruntun dalam satu giliran: dengan aturan normal nilainya harus sama atau lebih besar (+2 lalu +4), dengan "Tumpuk + bebas" nilai apa saja.
- Pilihan warna Wild saat menaruh kartu punya tombol **Batal** (kartu kembali ke pilihan). Pilihan warna Roulette oleh korban tidak bisa dibatalkan.
- Daftar target kartu 7 hanya memuat pemain yang masih bermain (bukan yang sudah juara, tersingkir, atau keluar).

### Skin karakter & seruan
- 8 skin: Bimu, Upuc, Faild, Fairs, Iskan, Raysa, Raggna, Ankar (`public/skins/s0..s7.webp`, latar sudah dibuat transparan) dipilih di menu awal; di lobi ada tombol 🎭 Skin untuk menggantinya. Berlaku di semua game.
- Saat bermain ada tombol 💬 Seru: 5 seruan per karakter (semua skin selain Faild punya "CHUDD LUUU!"). Muncul sebagai gelembung di atas karakter dan dibacakan suara bawaan browser (bisa dimatikan di menu seruan). Jeda 1,4 detik per seruan.
- UNO: pemain yang kena denda (+), dilewati (Skip / Skip Everyone), atau kena Reverse menangis: air mata menetes dan emoji 😭/😢 muncul.
- Tombol DORR melayang dan posisinya diacak setiap jendela DORR baru (tidak bisa dihafal).


## UNO mode Ilegal
Mode kelima setelah Mix. Dasarnya No Mercy, ditambah: Escape (lempar denda), Reverse Galaksi (pantul denda ke pengirim), Batal+ (hapus denda), Imun (kebal 1 hukuman), Bomb (acak kartu semua pemain dan kartu meja), Challenge (tebak kartu rahasia, benar/salah = buang 5), +All (roda +), +8, +20, +50, dan Skip-Reverse. Aturan ada di `uno/engine.js` (`illegalCard`), efek di `public/uno_il.js`, gambar kartu di `public/cards/uno/nm/`.

Mode Ilegal: Last Chance v3 (panel sendiri, `lastChance`): di 100 kartu pemain wajib membuang minimal 80 kartu dalam 5 giliran sendiri untuk langsung menang, gagal = tersingkir. Tiap giliran = satu rangkaian buangan (kartu pertama cocok meja; berikutnya cocok kartu sebelumnya: warna sama bebas, ganti warna angka sama) dengan batas jumlah per warna yang diacak tiap giliran (`CAPW`, `rollCaps` di engine; simulasi bot optimal menang sekitar 0,7%). Tanpa efek, Wild tak bisa dibuang, giliran otomatis selesai. Mercy Rule mati otomatis. 7 dan 0 tidak berlaku. Logika: `checkMercy`, `dump`, `lcTick`, `lcWin` di `uno/engine.js`.


Mode Ilegal: BAN CARD. `BN` (berwarna, Color Ban: larang satu angka/simbol berwarna; kartu Wild tidak bisa dilarang) dan `BW` (wild, Wild Color Ban: larang satu warna). Peluang keluar sangat kecil (bobot 0.5 per kartu; sampler mendukung bobot pecahan). Larangan permanen untuk semua pemain; kartu terlarang tetap di tangan. Pemain berperisai Imun saat BAN keluar kebal dari BAN itu (perisai habis, disimpan di `U.bans[].ex`). Kartu terakhir dikecualikan, BAN BREAK (`banbreak`) membuang 1 kartu per giliran bila seluruh tangan kena BAN, pemain Last Chance tidak terkena BAN. Logika: `banHit`, `banBlocked`, `banResolve`, `banBreak` di `uno/engine.js`; efek `banpick`, `ban`, `banbreak` di `public/uno_il.js`; gambar `public/cards/uno/nm/{BW,RBN,BBN,YBN,GBN}.webp`.


Update: Last Chance memakai pemilihan bebas (`public/lcsolve.js` dipakai server dan klien: `lcOrder` merangkai urutan, `lcBest` auto-pilih terbanyak), Wild = joker dengan batas sendiri, tabel `CAPW` dilonggarkan (simulasi bot sempurna menang sekitar 16%). Di No Mercy dan Ilegal semua kartu + (termasuk Wild +) bisa ditumpuk dan dikombinasi bebas (`stackAny` otomatis aktif). Warna kena BAN tidak muncul di pilihan warna Wild/Roulette, kartu terlarang tidak muncul dari deck (`makeCard`) dan tidak ikut diacak Bomb. Kipas kartu tetap melengkung sampai 80 kartu (`BIGN` di `uno.js`).
