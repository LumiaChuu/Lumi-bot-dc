# AGENTS.md

## Cara menjalankan
- `npm install` — pasang dependensi (discord.js + dotenv).
- `npm start` — jalankan bot (butuh `.env` berisi `DISCORD_TOKEN`).
- `npm test` — test suite `node:test` (tanpa akses jaringan).
- Tidak ada dev server / build step; ini bot Node.js, bukan web app.

## Struktur
- `bot.js` — entry point: koneksi Discord, routing perintah, welcome, error handling global.
- `commands.js` — registry tipis: cooldown per-user + `commandMap` (`gameSessions` tetap diekspor untuk kompatibilitas).
- `commands/` — implementasi perintah: `general`, `help`, `ai`, `util`, `game`.
- `lib/` — logika murni yang bisa diuji: `config`, `logger`, `util`, `lumi`, `weather`, `translate`, `reminders`, `game`, `stats`, `permissions`.
- `test/` — test `node:test` + `helpers.js` (mock message Discord).

## Keputusan desain
- **Tidak ada sensor kata / moderasi otomatis** — semua pesan user bebas; bot hanya merespons perintah.
- **Cooldown per-user**, bukan global — satu user tidak memblokir user lain.
- **Pengingat persisten** ke `data/reminders.json` (di-gitignore) dan dipulihkan saat restart.
- **Cuaca/terjemahan tanpa API key** (Open-Meteo + MyMemory) supaya tetap berguna tanpa setup.
- **Fallback lokal untuk `!lumi`** bila `GROQ_API_KEY` tidak ada — bot tetap responsif.
- **Leaderboard & statistik persisten** ke `data/game.json` & `data/stats.json` (di-gitignore) — dipulihkan saat restart via `loadGame()`/`loadStats()` di `bot.js`.
- **Izin admin-only** (`lib/permissions.js`) — perintah di `ADMIN_ONLY_COMMANDS` (default: `poll`, `remind`, `reminder`, `game`, `games`, `leaderboard`) hanya untuk admin: izin `Administrator`/`ManageGuild`/`ManageMessages`, pemilik guild, atau user di `ADMIN_USER_IDS`. Ditolak di `bot.js` sebelum cooldown/XP dicatat.
- **Hot-reload `.env`** — `lib/config.js` mengekspor objek config yang sama dan memutasinya in-place saat `reloadConfig()`; `watchConfig()` memantau `.env` (debounce, `unref`). `DISCORD_TOKEN` sengaja tidak diganti saat runtime. Matikan dengan `CONFIG_WATCH=0`.

## Pitfall
- `node --test test/` gagal di Node 22 — pakai glob: `node --test "test/**/*.test.js"`.
- `lib/util.js` require `discord.js`, jadi test util/commands perlu `node_modules` terpasang.
- Jangan taruh `poll`/`invite` di dua file — sekarang hanya di `commands/util.js`.