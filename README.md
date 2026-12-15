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
