# Lumi Discord Bot

Bot Discord multifungsi bernama **Lumi** — idol AI Genki yang selalu tampil di "stage" chat untuk para fans-nya, **Lumina**. 🎤 Slogan: *"Lumi on stage!"* ✨

## Fitur

- **AI Chat** (`!lumi <pesan>`) — Powered by Groq Chat Completions, dengan fallback lokal.
- **AI safeguards** — batas panjang input, timeout API, batas request per user, pencegahan request paralel, dan memori per-user yang dibatasi.
- **Kepribadian adaptif Lumi** — deteksi sapaan, pujian, rasa terima kasih, kabar bahagia, dan curhat; respons empatik; fallback kontekstual; mood harian dan bond Lumina ikut memberi konteks pada AI.\n- **Kepribadian adaptif Lumi** — deteksi sapaan, pujian, rasa terima kasih, kabar bahagia, dan curhat; respons empatik; fallback kontekstual; mood harian dan bond Lumina ikut memberi konteks pada AI.
- **Memori AI persisten opsional** (`!lumi memory on|off|clear`) — hanya disimpan setelah user memilih opt-in; off menghapus riwayat persisten miliknya.
- **Dashboard admin** (`!dashboard`) — ringkasan uptime, server, XP, game, reminder, dan request lagu.
- **Backup/restore admin** (`!backup create`, `!backup restore <nama-file>`) — snapshot JSON data XP, game, pengingat, dan request lagu.
- **Mini-game Tebak Angka** (`!game start`, `!game <angka>`, `!games`)
- **Kata penyemangat** (`!quote`) dan **cerita lucu** (`!joke`)
- **Konser mini** (`!setlist`, `!song`, `!encore`), request lagu, ulang tahun, badge, XP, leaderboard, role Lumina, dan mode malam.
- **Lumina Companion** — mood harian Lumi (`!mood`), check-in harian dengan +10 affinity (`!checkin`), streak, dan tingkat bond fan (`!bond`). Affinity tersimpan bersama statistik dan check-in dibatasi sekali per hari UTC.
- **Utilitas** — `!weather`, `!translate`, `!calc`, `!poll`, `!remind`, `!ping`, `!avatar`, `!serverinfo`, `!botinfo`.

## Setup

1. Clone dan install:
   ```bash
   git clone https://github.com/LumiaChuu/Lumi-bot-dc.git
   cd Lumi-bot-dc
   npm install
   ```
2. Salin `.env.example` menjadi `.env`, lalu isi `DISCORD_TOKEN` dan opsional `GROQ_API_KEY`.
3. Jalankan `npm start`; test dengan `npm test`.

## Konfigurasi AI

| Variabel | Default | Keterangan |
|---|---:|---|
| `LUMI_MEMORY_SIZE` | 10 | Maksimal pasangan percakapan yang disimpan per user |
| `LUMI_MAX_TOKENS` | 500 | Batas token jawaban |
| `LUMI_TEMPERATURE` | 0.8 | Kreativitas jawaban (0–2) |
| `LUMI_REQUEST_TIMEOUT_MS` | 15000 | Timeout panggilan Groq |
| `LUMI_MAX_INPUT_CHARS` | 1500 | Panjang maksimum input |
| `LUMI_REQUESTS_PER_MINUTE` | 6 | Batas request AI per user per menit |
| `LUMI_MIN_REQUEST_INTERVAL_MS` | 4000 | Jeda minimum antar-request AI |
| `LUMI_MAX_MEMORY_USERS` | 500 | Batas jumlah user dalam cache memori |

Batas request diterapkan ketika Groq aktif. Tanpa API key, Lumi tetap memakai fallback lokal. Memori AI tidak dipersistenkan secara default. User dapat memilih `!lumi memory on` untuk menyimpan riwayat setelah restart; `off` menonaktifkan dan menghapus riwayat persisten, sedangkan `clear` membersihkan riwayat. File disimpan lokal di `LUMI_MEMORY_FILE` (default `data/lumi-memory.json`).

Backup dibuat lokal di `data/backups/` dan tidak mencakup token/API key. Simpan salinan folder backup di luar mesin bot untuk perlindungan terhadap kehilangan disk. Perintah dashboard dan backup hanya untuk admin sesuai `ADMIN_ONLY_COMMANDS`.

## Izin

Perintah admin-only mengikuti `ADMIN_ONLY_COMMANDS` dan `ADMIN_USER_IDS`. Bot hanya merespons command; tidak ada sensor kata atau moderasi otomatis.

## Lisensi

MIT
