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
