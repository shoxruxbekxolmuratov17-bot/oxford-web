// Web sayt fayllarini bot/public ga nusxalaydi (Render uchun)
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..');
const DEST = path.join(__dirname, 'public');

const FILES = ['index.html', 'register.html', 'config.js'];
const DIRS = ['css', 'js', 'assets'];

function copyFile(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function copyDir(srcDir, destDir) {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(destDir, { recursive: true });
  for (const name of fs.readdirSync(srcDir)) {
    const s = path.join(srcDir, name);
    const d = path.join(destDir, name);
    if (fs.statSync(s).isDirectory()) copyDir(s, d);
    else copyFile(s, d);
  }
}

if (!fs.existsSync(path.join(SRC, 'index.html'))) {
  console.log('copy-public: index.html topilmadi, o\'tkazildi');
  process.exit(0);
}

fs.mkdirSync(DEST, { recursive: true });
FILES.forEach((f) => {
  const src = path.join(SRC, f);
  if (fs.existsSync(src)) copyFile(src, path.join(DEST, f));
});
DIRS.forEach((d) => copyDir(path.join(SRC, d), path.join(DEST, d)));

console.log('copy-public: bot/public yangilandi');
