# AGENTS.md

## Cara menjalankan
- `npm install` — pasang dependensi (discord.js + dotenv).
- `npm start` — jalankan bot (butuh `.env` berisi `DISCORD_TOKEN`).
- `npm test` — test suite `node:test` (33 test, tanpa akses jaringan).
- Tidak ada dev server / build step; ini bot Node.js, bukan web app.

## Struktur
- `bot.js` — entry point: koneksi Discord, moderasi, routing perintah, welcome, error handling global.
- `commands.js` — registry tipis: cooldown per-user + `commandMap` (API lama `badWords`/`gameSessions` tetap diekspor).
- `commands/` — implementasi perintah: `general`, `help`, `ai`, `util`, `game`.
- `lib/` — logika murni yang bisa diuji: `config`, `logger`, `util`, `moderation`, `lumi`, `weather`, `translate`, `reminders`, `game`, `stats`.
- `config/badwords.json` — daftar kata terlarang + allowList.
- `test/` — test `node:test` + `helpers.js` (mock message Discord).

## Keputusan desain
- **Cooldown per-user**, bukan global — satu user tidak memblokir user lain.
- **Moderasi pakai batas kata** (`\b`) + allowList supaya "anjing-anjing" tidak kena.
- **Pengingat persisten** ke `data/reminders.json` (di-gitignore) dan dipulihkan saat restart.
- **Cuaca/terjemahan tanpa API key** (Open-Meteo + MyMemory) supaya tetap berguna tanpa setup.
- **Fallback lokal untuk `!lumi`** bila `GROQ_API_KEY` tidak ada — bot tetap responsif.
- **Leaderboard & statistik in-memory** — sengaja tidak dipersist agar repo tetap bersih.

## Pitfall
- `node --test test/` gagal di Node 22 — pakai glob: `node --test "test/**/*.test.js"`.
- `lib/util.js` require `discord.js`, jadi test util/commands perlu `node_modules` terpasang.
- Jangan taruh `poll`/`invite` di dua file — sekarang hanya di `commands/util.js`.