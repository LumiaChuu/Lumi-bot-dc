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
- `lib/` — logika murni yang bisa diuji: `config`, `logger`, `util`, `lumi`, `idol`, `weather`, `translate`, `reminders`, `game`, `stats`, `permissions`.
- `test/` — test `node:test` + `helpers.js` (mock message Discord).

## Keputusan desain
- **Persona Lumi = Genki Idol** (`lib/lumi.js`) — ceria/energik, fans disebut **Lumina**, slogan *"Lumi on stage!"*; teks perintah (help, botinfo, quote, game, poll, weather, remind, welcome) memakai gaya idol. Jangan jadikan Lumi posesif/romantis — idol + teman untuk semua.
- **Fitur idol** (`lib/idol.js`) — katalog lagu + `!setlist`/`!song`/`!encore` (encore otomatis setelah lagu) + `!album` + `!concert` (umumkan setlist dari antrean ke `CONCERT_CHANNEL_ID` → `BIRTHDAY_ANNOUNCE_CHANNEL_ID` → `WELCOME_CHANNEL_ID` → channel teks pertama, via `idol.announceConcert`) di `commands/general.js`; antrean request fans (`!request`/`!requests`, persisten ke `data/requests.json` via `REQUESTS_FILE`) — `!song` tanpa argumen mengambil request terdepan (`dequeueRequest`), `!setlist` mendahulukan lagu request (`buildSetlistFromRequests`); efek lightstick = reaksi ✨🎤💜 pada pesan lagu; konser ulang tahun (`!birthday DD-MM`, disimpan di `stats.birthday`, lagu `BIRTHDAY_SONG`) dengan **bonus +50 XP & badge 🎂 Birthday Lumina sekali per tahun** (`stats.awardBirthdayBonus`/`getBirthdayCelebrants`) dan **pengumuman otomatis harian** (`idol.startBirthdayScheduler` di `bot.js`, ~09:00, ke `BIRTHDAY_ANNOUNCE_CHANNEL_ID` → `WELCOME_CHANNEL_ID` → channel teks pertama); **badge** 🎮 Gamer (menang game, `commands/game.js`) & 🎶 Requester (request pertama, `commands/general.js`) via `stats.awardBadge` — semua badge tampil di `!userinfo` & `!lumina`; **pengumuman level-up** di `bot.js` (bandingkan level sebelum/sesudah `recordCommand`, kirim ke channel asal perintah); leaderboard XP Lumina (`!lumina`, `stats.getTopByXp`, badge ditampilkan); role **Lumina** otomatis + embed debut di `guildMemberAdd` (`bot.js`, butuh izin Manage Roles); **mode malam** 23:00–05:00 (`NIGHT_START_HOUR`/`NIGHT_END_HOUR`, samakan untuk nonaktif) menambah konteks ngantuk ke prompt & fallback di `lib/lumi.js`. Role bisa dipatok via `LUMINA_ROLE_ID`.
- **Tidak ada sensor kata / moderasi otomatis** — semua pesan user bebas; bot hanya merespons perintah.
- **Cooldown per-user**, bukan global — satu user tidak memblokir user lain.
- **Pengingat persisten** ke `data/reminders.json` (di-gitignore) dan dipulihkan saat restart.
- **Cuaca/terjemahan tanpa API key** (Open-Meteo + MyMemory) supaya tetap berguna tanpa setup.
- **Fallback lokal untuk `!lumi`** bila `GROQ_API_KEY` tidak ada — bot tetap responsif.
- **Leaderboard & statistik persisten** ke `data/game.json` & `data/stats.json` (di-gitignore) — dipulihkan saat restart via `loadGame()`/`loadStats()` di `bot.js`.
- **Izin admin-only** (`lib/permissions.js`) — perintah di `ADMIN_ONLY_COMMANDS` (default: `poll`, `remind`, `reminder`, `game`, `games`, `leaderboard`) hanya untuk admin: izin `Administrator`/`ManageGuild`/`ManageMessages`, pemilik guild, atau user di `ADMIN_USER_IDS`. Ditolak di `bot.js` sebelum cooldown/XP dicatat.
- **Hot-reload `.env`** — `lib/config.js` mengekspor objek config yang sama dan memutasinya in-place saat `reloadConfig()`; `watchConfig()` memantau `.env` (debounce, `unref`). `DISCORD_TOKEN` sengaja tidak diganti saat runtime. Matikan dengan `CONFIG_WATCH=0`.

## Pitfall
- Gunakan `npm test` (script memakai glob shell `test/*.test.js` agar kompatibel dengan Node 18, 20, dan 22).
- `lib/util.js` require `discord.js`, jadi test util/commands perlu `node_modules` terpasang.
- Jangan taruh `poll`/`invite` di dua file — sekarang hanya di `commands/util.js`.