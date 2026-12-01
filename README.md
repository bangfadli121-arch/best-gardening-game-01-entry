# Taman Embun — Kebun 4 Musim

[![Make the best gardening game](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/bangfadli121-arch/best-gardening-game-01-entry/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/bangfadli121-arch/best-gardening-game-01-entry/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

Game berkebun orisinal untuk kompetisi [Make the best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200) di make.fun. Semua art digambar vektor di canvas dan semua suara disintesis WebAudio — tanpa aset luar, tanpa network.

## Cara main

Tanam benih di 24 petak kebun, siram dengan penyiram, panen saat tanaman siap — sebelum 1 tahun (4 musim) berlalu. Musim berganti tiap 60 detik dan mengubah kecepatan tumbuh serta nilai panen. Usir ulat sebelum ia memakan tanamanmu, dan isi air di sumur pojok kebun!

- **4 tanaman** — Tomat, Wortel, Labu, Bunga Matahari: harga benih, waktu tumbuh, dan nilai panen berbeda, masing-masing punya musim favorit (panen x1,5).
- **4 tahap tumbuh** — benih → tunas → tumbuh → siap panen, visual beda jelas tiap tahap.
- **4 musim** — Semi, Panas, Gugur, Dingin: mengubah kecepatan tumbuh, nilai panen, dan warna langit/rumput.
- **Air terbatas** — penyiram menampung 10 unit; tanah lembap membuat tanaman tumbuh 1,8x lebih cepat; isi ulang gratis di sumur.
- **Hama ulat** — muncul acak; klik untuk mengusir (+5 skor) sebelum ia memakan tanaman.
- **Toko benih** — beli benih dengan koin panen. Tujuan: koin sebanyak-banyaknya dalam 1 tahun.

Kontrol: klik mouse untuk semua aksi; tombol `1-4` pilih benih, `P` jeda, `M` suara, `R` ulang.

## Menjalankan

```sh
node serve.ts   # atau server statis apa pun untuk game/
# buka http://localhost:8080
```

Screenshot diambil dari mode deterministik `?shot=cover|plant|busy|harvest&seed=1`.

## Struktur

- `game/index.html` — halaman game (canvas 1280x480)
- `game/src/config.js` — angka penyeimbang, palet musim, tata letak
- `game/src/world.js` — keadaan kebun dan aturan main
- `game/src/render.js` — semua gambar vektor canvas
- `game/src/input.js` — mouse dan keyboard
- `game/src/audio.js` — suara synth WebAudio
- `game/src/random.js` — RNG ber-seed untuk screenshot deterministik
- `game/src/shots.js` — susunan tetap untuk screenshot
- `game/src/main.js` — loop game
- `main.ts` — program penyerahan entry (Node 22)
- `vendor/makefun-game.ts` — pustaka make.fun dari kit, tanpa diubah

Lisensi: MIT.
