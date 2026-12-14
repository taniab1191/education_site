/** Безпечна робота з localStorage (у приватному режимі він може бути недоступний). */
const PREFIX = 'pixel-school:';

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* ігноруємо */
  }
}
