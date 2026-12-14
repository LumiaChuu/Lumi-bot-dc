# Lumi Discord Bot

Bot Discord multifungsi bernama **Lumi** — idol AI Genki yang selalu tampil di "stage" chat untuk para fans-nya, **Lumina**. 🎤 Slogan: *"Lumi on stage!"* ✨

## Fitur

- **AI Chat** (`!lumi <pesan>`) — Powered by Groq Chat Completions (model `openai/gpt-oss-120b`)
- **Mini-game Tebak Angka** (`!game start`, `!game <angka>`, `!games`)
- **Kata penyemangat dari panggung Lumi** (`!quote`)
- **Cerita lucu** (`!joke`)
- **Konser mini Lumi** (`!setlist`, `!song`, `!encore`) — Lumi "menyanyikan" lagu buatan sendiri, dengan encore otomatis setelah lagu dan efek lightstick ✨
- **Request lagu fans** (`!request`, `!requests`) — fans bisa memesan lagu ke antrean konser (persisten); `!song` tanpa argumen menyanyikan request terdepan, `!setlist` mendahulukan lagu request
- **Konser ulang tahun** (`!birthday`) — atur tanggal ulang tahunmu (`!birthday 17-08`), Lumi konser spesial tepat di harinya; bonus **+50 XP** & badge **🎂 Birthday Lumina** sekali setahun, plus pengumuman otomatis tiap pagi (~09:00) ke channel welcome/pengumuman
- **Album Lumi** (`!album`) — semua lagu katalog Lumi dalam satu embed
- **Konser terjadwal** (`!concert`) — umumkan setlist dari antrean request ke channel pengumuman konser
- **Badge Lumina** — 🎂 Birthday (ulang tahun), 🎮 Gamer (menang game), 🎶 Requester (request lagu pertama); tampil di `!userinfo` & `!lumina`
- **Pengumuman level-up** — Lumi mengumumkan saat Lumina naik level di channel asal perintah
- **Peringkat Lumina** (`!lumina`) — leaderboard fans berdasarkan XP dari aktivitas perintah
- **Role Lumina otomatis** — member baru langsung dapat role fanbase + embed sambutan debut
- **Mode malam** — di jam malam Lumi jadi ngantuk (prompt + fallback berubah)
- **Info bot/server** (`!botinfo`, `!serverinfo`)
- **Avatar** (`!avatar`)
- **Kalkulator** (`!calc`)
- **Poll** (`!poll`)
- **Terjemahan** (`!translate`)
- **Cuaca** (`!weather`)
- **Ping** (`!ping`)

## Setup

1. Clone repo:
   ```bash
   git clone https://github.com/LumiaChuu/Lumi-bot-dc.git
   cd Lumi-bot-dc
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Buat file `.env`:
   ```env
   DISCORD_TOKEN=token_bot_discord_kamu
   GROQ_API_KEY=api_key_groq_kamu
   GROQ_MODEL=openai/gpt-oss-120b
   ```

4. Jalankan bot:
   ```bash
   npm start
   ```

## Perintah

| Perintah | Deskripsi |
|----------|-----------|
| `!ping` | Cek latensi bot |
| `!help` | Tampilkan daftar perintah |
| `!lumi <pesan>` | Chat dengan Lumi AI |
| `!quote` | Kata penyemangat dari panggung Lumi |
| `!weather` | Cek cuaca |
| `!joke` | Cerita lucu |
| `!setlist [jumlah]` | Daftar lagu konser Lumi (request didahulukan) |
| `!song [judul/mood]` | Lumi menyanyikan satu lagu (+ encore & lightstick); tanpa argumen = request terdepan |
| `!encore` | Minta lagu penutup encore |
| `!request <judul/mood>` | Request lagu ke antrean konser |
| `!requests` | Lihat antrean request Lumina |
| `!birthday [DD-MM\|@user]` | Atur/cek ulang tahun + konser spesial (+ bonus XP & badge) |
| `!album` | Semua lagu katalog Lumi |
| `!concert [jumlah]` | Umumkan konser dari antrean request |
| `!lumina` | Peringkat Lumina berdasarkan XP |
| `!translate <teks> <bahasa>` | Terjemahkan teks |
| `!game start` 🔒 | Mulai game tebak angka |
| `!game <angka>` 🔒 | Tebak angka |
| `!game stop` 🔒 | Hentikan game |
| `!games` 🔒 | Cek status game |
| `!botinfo` | Info bot |
| `!avatar` | Tampilkan avatar user |
| `!serverinfo` | Info server |
| `!calc <ekspresi>` | Kalkulator sederhana |
| `!poll <pertanyaan>` 🔒 | Buat poll |
| `!remind <menit> <teks>` 🔒 | Set pengingat |
| `!invite` | Link invite bot |

## Izin & Hot-reload

- **Perintah 🔒 khusus admin** — hanya bisa dipakai user dengan izin `Administrator`, `Manage Guild`, atau `Manage Messages`, pemilik server, atau yang terdaftar di `ADMIN_USER_IDS`. Daftar perintah admin-only bisa diubah lewat `ADMIN_ONLY_COMMANDS` (pisah koma); kosongkan untuk memakai default (`poll, remind, reminder, game, games, leaderboard`).
- **Hot-reload `.env`** — perubahan file `.env` langsung diterapkan tanpa restart bot (kecuali `DISCORD_TOKEN` yang tetap butuh restart karena bot sudah login). Matikan dengan `CONFIG_WATCH=0`.
- **Role Lumina & mode malam** — member baru otomatis diberi role "Lumina" (dibuat bila belum ada; pakai `LUMINA_ROLE_ID` untuk role tertentu). Mode malam Lumi aktif pukul 23:00–05:00 waktu server bot, bisa diubah lewat `NIGHT_START_HOUR`/`NIGHT_END_HOUR` (samakan kedua jam untuk menonaktifkan). Bot butuh izin **Manage Roles** untuk memberi role.
- **Pengumuman ulang tahun otomatis** — tiap pagi sekitar 09:00 waktu server bot, Lumi mengumumkan konser ulang tahun hari itu ke `BIRTHDAY_ANNOUNCE_CHANNEL_ID` (kosong = `WELCOME_CHANNEL_ID`, lalu channel teks pertama yang bisa diakses bot). Bonus +50 XP & badge diberikan sekali per tahun kalender.
- **Konser terjadwal** — `!concert` mengumumkan setlist (antrean request didahulukan) ke `CONCERT_CHANNEL_ID` (kosong = `BIRTHDAY_ANNOUNCE_CHANNEL_ID` → `WELCOME_CHANNEL_ID` → channel teks pertama).

## Lisensi

ISC