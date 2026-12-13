// L'accesso al pannello di Chiara: una password sola, tenuta fra i segreti di Cloudflare
// (PASSWORD_PANNELLO), e un biscotto firmato che dura dodici ore.

const DURATA_ORE = 12;
const NOME = "pannello";
const enc = new TextEncoder();

async function chiave(segreto) {
  return crypto.subtle.importKey("raw", enc.encode(segreto), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);
}

const base64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));

/** Confronto che non dice, con i tempi di risposta, quanti caratteri erano giusti. */
async function uguali(a, b) {
  const k = await chiave("confronto");
  const [x, y] = await Promise.all([
    crypto.subtle.sign("HMAC", k, enc.encode(a)),
    crypto.subtle.sign("HMAC", k, enc.encode(b)),
  ]);
  return base64(x) === base64(y);
}

export async function passwordGiusta(env, password) {
  if (!env.PASSWORD_PANNELLO) return false;
  const ok = await uguali(String(password ?? ""), env.PASSWORD_PANNELLO);
  if (!ok) await new Promise((r) => setTimeout(r, 1000)); // rallenta chi prova a indovinare
  return ok;
}

export async function biscottoDiAccesso(env) {
  const scade = Date.now() + DURATA_ORE * 3600 * 1000;
  const firma = base64(await crypto.subtle.sign("HMAC", await chiave(env.PASSWORD_PANNELLO), enc.encode(String(scade))));
  const valore = encodeURIComponent(`${scade}.${firma}`);
  return `${NOME}=${valore}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${DURATA_ORE * 3600}`;
}

export const biscottoDiUscita = `${NOME}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

/** Vero se la richiesta porta un biscotto valido e non scaduto. */
export async function haAccesso(env, request) {
  if (!env.PASSWORD_PANNELLO) return false;
  const biscotti = Object.fromEntries(
    (request.headers.get("Cookie") ?? "").split(";").map((c) => c.trim().split("=")),
  );
  const [scade, firma] = decodeURIComponent(biscotti[NOME] ?? "").split(".");
  if (!scade || !firma || Number(scade) < Date.now()) return false;
  try {
    const firmaByte = Uint8Array.from(atob(firma), (c) => c.charCodeAt(0));
    return crypto.subtle.verify("HMAC", await chiave(env.PASSWORD_PANNELLO), firmaByte, enc.encode(scade));
  } catch {
    return false;
  }
}
