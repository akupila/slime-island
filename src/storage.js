// Saving progress in the browser. Some places (like inside a Claude artifact on a phone)
// may not allow saving, so if it fails, the game just keeps going without saving.
export function load(key, fallback) {
  try {
    const text = localStorage.getItem(key);
    return text ? JSON.parse(text) : fallback;
  } catch {
    return fallback;
  }
}

export function store(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // can't save here, that's OK
  }
}

export function forget(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // nothing saved anyway
  }
}
