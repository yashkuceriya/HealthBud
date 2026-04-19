const CONSENT_KEY = "healthbud_consent_v1";
const CONTACT_KEY = "healthbud_contact_v1";

export type ConsentState = {
  tongue: boolean;
  faceVideo: boolean;
  sclera: boolean;
  voice: boolean;
  storeRawMedia: boolean;
  completedAt?: string;
};

export type CareContact = {
  name: string;
  email: string;
  role: string;
};

export function loadConsent(): ConsentState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    return raw ? (JSON.parse(raw) as ConsentState) : null;
  } catch {
    return null;
  }
}

export function saveConsent(c: ConsentState) {
  localStorage.setItem(
    CONSENT_KEY,
    JSON.stringify({ ...c, completedAt: new Date().toISOString() }),
  );
}

export function loadContact(): CareContact | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CONTACT_KEY);
    return raw ? (JSON.parse(raw) as CareContact) : null;
  } catch {
    return null;
  }
}

export function saveContact(c: CareContact) {
  localStorage.setItem(CONTACT_KEY, JSON.stringify(c));
}

/** Wipe all locally-stored consent + contact + records. */
export function clearAllLocal(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(CONSENT_KEY);
  localStorage.removeItem(CONTACT_KEY);
  localStorage.removeItem("healthbud_daily_records_v1");
}
