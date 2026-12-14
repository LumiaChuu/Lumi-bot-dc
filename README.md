# Lumi Discord Bot

Bot Discord multifungsi bernama **Lumi** dengan kepribadian AI yang ramah dan suportif.

## Fitur

- **AI Chat** (`!lumi <pesan>`) — Powered by Groq Chat Completions (model `openai/gpt-oss-120b`)
- **Mini-game Tebak Angka** (`!game start`, `!game <angka>`, `!games`)
- **Kutipan inspiratif** (`!quote`)
- **Cerita lucu** (`!joke`)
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
| `!quote` | Kutipan inspiratif acak |
| `!weather` | Cek cuaca |
| `!joke` | Cerita lucu |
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

## Lisensi

ISC