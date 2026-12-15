const fs = require('fs');
const path = require('path');
const { config } = require('./config');
const stats = require('./stats');
const game = require('./game');
const reminders = require('./reminders');
const idol = require('./idol');

const DATASETS = {
  stats: { file: () => resolve(config.statsFile), valid: Array.isArray },
  game: { file: () => resolve(config.gameFile), valid: Array.isArray },
  reminders: { file: () => resolve(config.remindersFile), valid: Array.isArray },
  requests: { file: () => resolve(config.requestsFile), valid: Array.isArray },
};
function resolve(value) { return path.isAbsolute(value) ? value : path.join(__dirname, '..', value); }
function backupDir() { return path.join(__dirname, '..', 'data', 'backups'); }
function readDataset(file) {
  if (!fs.existsSync(file)) return [];
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(data)) throw new Error(`Format data tidak valid: ${path.basename(file)}`);
  return data;
}
function createBackup(now = new Date()) {
  const datasets = {};
  for (const [key, meta] of Object.entries(DATASETS)) datasets[key] = readDataset(meta.file());
  fs.mkdirSync(backupDir(), { recursive: true });
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const filename = `lumi-backup-${stamp}.json`;
  const target = path.join(backupDir(), filename);
  const temp = `${target}.tmp`;
  fs.writeFileSync(temp, JSON.stringify({ format: 'lumi-backup', version: 1, createdAt: now.toISOString(), datasets }, null, 2), { mode: 0o600 });
  fs.renameSync(temp, target);
  return { filename, path: target, counts: Object.fromEntries(Object.entries(datasets).map(([k, v]) => [k, v.length])) };
}
function restoreBackup(filename) {
  if (!/^lumi-backup-\d{8}T\d{6}Z\.json$/.test(String(filename || ''))) throw new Error('Nama file backup tidak valid.');
  const target = path.resolve(backupDir(), filename);
  if (!target.startsWith(backupDir() + path.sep) || !fs.existsSync(target)) throw new Error('File backup tidak ditemukan.');
  const backup = JSON.parse(fs.readFileSync(target, 'utf8'));
  if (backup.format !== 'lumi-backup' || backup.version !== 1 || !backup.datasets) throw new Error('Format backup tidak didukung.');
  for (const [key, meta] of Object.entries(DATASETS)) {
    if (!meta.valid(backup.datasets[key])) throw new Error(`Dataset ${key} tidak valid; pemulihan dibatalkan.`);
  }
  const staged = [];
  try {
    for (const [key, meta] of Object.entries(DATASETS)) {
      const file = meta.file();
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const temp = `${file}.restore.tmp`;
      fs.writeFileSync(temp, JSON.stringify(backup.datasets[key], null, 2), { mode: 0o600 });
      staged.push({ file, temp });
    }
    for (const item of staged) fs.renameSync(item.temp, item.file);
  } catch (error) {
    for (const item of staged) { try { fs.rmSync(item.temp, { force: true }); } catch {} }
    throw error;
  }
  stats.stats.clear(); stats.loadStats();
  game.gameSessions.clear(); game.leaderboard.clear(); game.loadGame();
  reminders.reminders.clear(); reminders.load();
  idol.requests.length = 0; idol.loadRequests();
  return Object.fromEntries(Object.entries(backup.datasets).map(([k, v]) => [k, v.length]));
}
function listBackups() {
  if (!fs.existsSync(backupDir())) return [];
  return fs.readdirSync(backupDir()).filter((name) => /^lumi-backup-\d{8}T\d{6}Z\.json$/.test(name)).sort().reverse();
}
module.exports = { createBackup, restoreBackup, listBackups };
