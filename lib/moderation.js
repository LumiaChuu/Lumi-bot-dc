const fs = require('fs');
const path = require('path');
const { config } = require('./config');

const BADWORDS_FILE = path.join(__dirname, '..', 'config', 'badwords.json');

function loadLists() {
  try {
    const raw = JSON.parse(fs.readFileSync(BADWORDS_FILE, 'utf8'));
    return {
      badWords: Array.isArray(raw.badWords) ? raw.badWords : [],
      allowList: Array.isArray(raw.allowList) ? raw.allowList : [],
    };
  } catch (error) {
    console.error('Gagal membaca config/badwords.json, moderasi dinonaktifkan:', error.message);
    return { badWords: [], allowList: [] };
  }
}

const { badWords, allowList } = loadLists();

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Cocokkan kata dengan batas kata (\b) supaya "anjing" tidak kena di "anjing-anjing"
 * (kecuali ada di allowList) dan tidak menabrak kata lain.
 */
function containsBadWords(content) {
  const text = String(content ?? '');
  const lower = text.toLowerCase();

  for (const allowed of allowList) {
    if (lower.includes(allowed.toLowerCase())) return false;
  }

  return badWords.some((word) => {
    const escaped = escapeRegExp(word.toLowerCase());
    return new RegExp(`\\b${escaped}\\b`, 'u').test(lower);
  });
}

module.exports = { badWords, allowList, containsBadWords };
