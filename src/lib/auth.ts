// Authentification minimaliste à mot de passe unique (app mono-utilisateur).
// Le cookie de session est un jeton signé en HMAC-SHA256 (Web Crypto, compatible
// runtime Node et Edge), sans dépendance externe.

const encoder = new TextEncoder();

export const SESSION_COOKIE = "veille_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 jours

function getSecret(): string {
  const secret = process.env.APP_SECRET || process.env.APP_PASSWORD;
  if (!secret) {
    throw new Error(
      "La variable d'environnement APP_PASSWORD doit être définie pour protéger l'application."
    );
  }
  return secret;
}

async function getKey(secret: string) {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return result === 0;
}

export async function createSessionToken(): Promise<string> {
  const issuedAt = Date.now().toString();
  const key = await getKey(getSecret());
  const signature = toHex(await crypto.subtle.sign("HMAC", key, encoder.encode(issuedAt)));
  return `${issuedAt}.${signature}`;
}

export async function verifySessionToken(token: string | undefined | null): Promise<boolean> {
  if (!token) return false;
  const [issuedAt, signature] = token.split(".");
  if (!issuedAt || !signature) return false;
  if (Date.now() - Number(issuedAt) > MAX_AGE_SECONDS * 1000) return false;
  try {
    const key = await getKey(getSecret());
    const expected = toHex(await crypto.subtle.sign("HMAC", key, encoder.encode(issuedAt)));
    return timingSafeEqual(expected, signature);
  } catch {
    return false;
  }
}

export function checkPassword(password: string): boolean {
  const expected = process.env.APP_PASSWORD;
  if (!expected) {
    throw new Error(
      "La variable d'environnement APP_PASSWORD doit être définie pour protéger l'application."
    );
  }
  return timingSafeEqual(password, expected);
}
