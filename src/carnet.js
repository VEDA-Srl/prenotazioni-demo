import { adessoARoma } from "./date.js";
import { inviaEmail } from "./email.js";

export const PREZZO_CENTESIMI = 12000; // 120 € per 10 lezioni
const EMAIL_VALIDA = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const enc = new TextEncoder();

/** Il carnet con lezioni ancora da usare per questa email, se c'è. */
export async function carnetAttivo(db, email) {
  return db.prepare(
    `SELECT c.id, c.lezioni - (SELECT COUNT(*) FROM prenotazioni p
                                WHERE p.carnet_id = c.id AND p.disdetta IS NULL) AS rimaste
       FROM carnet c WHERE c.email = ? ORDER BY c.id`,
  ).bind(email).all().then(({ results }) => results.find((c) => c.rimaste > 0) ?? null);
}

/**
 * Apre il pagamento: chiede al servizio di pagamento (Stripe) una pagina di pagamento e
 * restituisce il suo indirizzo. I dati della carta non passano mai da qui.
 */
export async function apriPagamento(env, origine, { email }) {
  email = String(email ?? "").trim().toLowerCase();
  if (!EMAIL_VALIDA.test(email)) return { errore: "L'email non sembra giusta: controllala." };
  if (!env.STRIPE_SECRET_KEY) return { errore: "Il pagamento non è ancora configurato." };
  const campi = new URLSearchParams({
    mode: "payment",
    customer_email: email,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "eur",
    "line_items[0][price_data][unit_amount]": String(PREZZO_CENTESIMI),
    "line_items[0][price_data][product_data][name]": "Carnet da 10 lezioni · Studio Respiro",
    "metadata[email]": email,
    success_url: `${origine}/carnet-grazie`,
    cancel_url: `${origine}/carnet`,
  });
  const risposta = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` },
    body: campi,
  });
  if (!risposta.ok) return { errore: "Il servizio di pagamento non risponde. Riprova fra poco." };
  const sessione = await risposta.json();
  return { ok: true, indirizzo: sessione.url };
}

/** Controlla la firma dell'avviso: senza, chiunque potrebbe mandarne uno finto. */
async function firmaValida(segreto, corpo, intestazione) {
  const parti = Object.fromEntries((intestazione ?? "").split(",").map((p) => p.split("=")));
  const istante = Number(parti.t);
  if (!istante || !parti.v1) return false;
  if (Math.abs(Date.now() / 1000 - istante) > 300) return false; // avvisi più vecchi di 5 minuti: no
  const chiave = await crypto.subtle.importKey("raw", enc.encode(segreto), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  const firma = await crypto.subtle.sign("HMAC", chiave, enc.encode(`${parti.t}.${corpo}`));
  const attesa = [...new Uint8Array(firma)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return attesa === parti.v1;
}

/**
 * Riceve l'avviso del servizio di pagamento. È qui, e solo qui, che il carnet nasce:
 * la persona può aver chiuso il browser subito dopo aver pagato.
 */
export async function riceviAvviso(env, request) {
  const corpo = await request.text();
  if (!(await firmaValida(env.STRIPE_WEBHOOK_SECRET ?? "", corpo, request.headers.get("Stripe-Signature")))) {
    return new Response("Firma non valida", { status: 400 });
  }
  const evento = JSON.parse(corpo);
  if (evento.type !== "checkout.session.completed") return new Response("Ignorato");
  const sessione = evento.data.object;
  if (sessione.payment_status !== "paid") return new Response("Non ancora pagato");

  const email = String(sessione.metadata?.email ?? sessione.customer_email ?? "").toLowerCase();
  const { meta } = await env.DB.prepare(
    `INSERT OR IGNORE INTO carnet (email, sessione_pagamento, importo_centesimi, creato)
     VALUES (?, ?, ?, ?)`,
  ).bind(email, sessione.id, sessione.amount_total, adessoARoma()).run();

  // Se l'avviso arriva due volte, la seconda volta non si crea niente e non si scrive a nessuno.
  if (meta.changes === 1) {
    await inviaEmail(env, {
      a: email,
      oggetto: "Il tuo carnet da 10 lezioni è attivo",
      testo:
        "Ciao,\n\nil pagamento è arrivato e il carnet da 10 lezioni è attivo. " +
        "Prenota con questa email: ogni prenotazione usa una lezione, una disdetta in tempo la restituisce.\n\n" +
        "Studio Respiro",
    });
  }
  return new Response("Ricevuto");
}

/**
 * Per il pannello: chiude un carnet dopo il rimborso, come dicono le condizioni di vendita.
 * Le lezioni già usate restano registrate; quelle rimaste non si possono più prenotare.
 */
export async function chiudiCarnet(db, { carnetId }) {
  const { meta } = await db.prepare(
    `UPDATE carnet SET lezioni = (SELECT COUNT(*) FROM prenotazioni p
                                   WHERE p.carnet_id = carnet.id AND p.disdetta IS NULL)
      WHERE id = ?`,
  ).bind(Number(carnetId)).run();
  return meta.changes === 1 ? { ok: true } : { errore: "Carnet non trovato." };
}

/** Per il pannello: tutti i carnet con le lezioni rimaste. */
export async function elencoCarnet(db) {
  const { results } = await db.prepare(
    `SELECT c.id, c.email, c.lezioni, c.creato,
            c.lezioni - (SELECT COUNT(*) FROM prenotazioni p
                          WHERE p.carnet_id = c.id AND p.disdetta IS NULL) AS rimaste
       FROM carnet c ORDER BY c.creato DESC`,
  ).all();
  return results;
}
