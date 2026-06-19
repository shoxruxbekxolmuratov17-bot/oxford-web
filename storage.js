const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const FILE_PATH = path.join(DATA_DIR, 'registrations.json');

function ensureFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(FILE_PATH)) {
    fs.writeFileSync(FILE_PATH, JSON.stringify([], null, 2), 'utf8');
  }
}

function loadAll() {
  ensureFile();
  try {
    return JSON.parse(fs.readFileSync(FILE_PATH, 'utf8'));
  } catch {
    return [];
  }
}

function saveAll(list) {
  ensureFile();
  fs.writeFileSync(FILE_PATH, JSON.stringify(list, null, 2), 'utf8');
}

function addRegistration(entry) {
  const list = loadAll();
  list.unshift({
    ...entry,
    savedAt: new Date().toISOString(),
  });
  saveAll(list.slice(0, 500));
  return list[0];
}

function countToday() {
  const today = new Date().toDateString();
  return loadAll().filter((r) => new Date(r.savedAt).toDateString() === today).length;
}

function getRecent(limit = 5) {
  return loadAll().slice(0, limit);
}

module.exports = {
  addRegistration,
  countToday,
  getRecent,
  loadAll,
};
