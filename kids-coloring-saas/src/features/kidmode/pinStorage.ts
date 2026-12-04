const PIN_HASH_KEY = 'colorjoy_parent_pin_hash_v1';
const KID_MODE_ACTIVE_KEY = 'colorjoy_kid_mode_active_v1';

async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`colorjoy-salt:${pin}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function hasParentPin(): boolean {
  return Boolean(localStorage.getItem(PIN_HASH_KEY));
}

export async function saveParentPin(pin: string): Promise<void> {
  if (!/^\d{4}$/.test(pin)) {
    throw new Error('PIN must be exactly 4 digits');
  }
  const hashed = await hashPin(pin);
  localStorage.setItem(PIN_HASH_KEY, hashed);
}

export async function verifyParentPin(pin: string): Promise<boolean> {
  const storedHash = localStorage.getItem(PIN_HASH_KEY);
  if (!storedHash) return false;
  const inputHash = await hashPin(pin);
  return inputHash === storedHash;
}

export function isKidModePersisted(): boolean {
  return sessionStorage.getItem(KID_MODE_ACTIVE_KEY) === 'true';
}

export function setKidModePersisted(active: boolean): void {
  if (active) {
    sessionStorage.setItem(KID_MODE_ACTIVE_KEY, 'true');
  } else {
    sessionStorage.removeItem(KID_MODE_ACTIVE_KEY);
  }
}