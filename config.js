// Oxford Learning Center — Frontend konfiguratsiyasi
// ⚠️ Bot token bu yerda EMAS — u bot/.env da saqlanadi (xavfsiz)

const CONFIG = {

  // Bo'sh qoldiring — avtomatik aniqlanadi (localhost yoki internet domeni)
  API_URL: '',

  // ── To'lov karta ma'lumotlari ─────────────────────────────
  PAYMENT_CARD_NUMBER: '8600123456789012',
  PAYMENT_CARD_HOLDER: 'SHOXRUZ ABDULLAYEV',
  PAYMENT_AMOUNT: 412000,
  PAYMENT_COMMENT: 'Oxford Mock Test uchun to\'lov',

  // ── To'lov ilovalari linklar ──────────────────────────────
  CLICK_URL: 'https://my.click.uz/pay/',
  PAYME_URL: 'https://payme.uz/',
  PAYNET_URL: 'https://paynet.uz/',

  // ── Umumiy ───────────────────────────────────────────────
  CENTER_NAME: 'Oxford Learning Center',
  TEST_TYPES: [
    'IELTS Mock Test',
    'SAT Mock Test',
    'DTM Mock Test',
    'CEFR Mock Test',
    'Kuzatuv testi',
    'Umumiy bilim testi',
  ],
};

// API manzilini avtomatik aniqlash
function getApiUrl() {
  if (CONFIG.API_URL) return CONFIG.API_URL;
  if (location.protocol === 'file:') return 'http://localhost:3000/api/register';
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
    return `${location.protocol}//${location.hostname}:3000/api/register`;
  }
  return `${location.origin}/api/register`;
}
