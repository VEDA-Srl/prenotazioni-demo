import { adessoARoma, minutiFra } from "./date.js";
import { inviaEmail } from "./email.js";
import { carnetAttivo } from "./carnet.js";

const ORE_PER_DISDIRE = 3;
const EMAIL_VALIDA = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function codiceCasuale() {
  const byte = crypto.getRandomValues(new Uint8Array(18));
  return btoa(String.fromCharCode(...byte)).replace(/[+/=]/g, (c) => ({ "+": "-", "/": "_", "=": "" })[c]);
}

const quando = (inizio) =>
  new Intl.DateTimeFormat("it-IT", { weekday: "long", day: "numeric", month: "long" })
    .format(new Date(inizio.slice(0, 10) + "T12:00")) + " alle " + inizio.slice(11, 16);

/** Prenota un posto. Risponde con { ok } oppure con { errore } da mostrare alla persona. */
export async function prenota(env, origine, { lezioneId, nome, email }) {
  nome = String(nome ?? "").trim().slice(0, 80);
  email = String(email ?? "").trim().toLowerCase().slice(0, 120);
  if (!nome) return { errore: "Scrivi il tuo nome." };
  if (!EMAIL_VALIDA.test(email)) return { errore: "L'email non sembra giusta: controllala." };

  const lezione = await env.DB.prepare(
    `SELECT l.*, (SELECT COUNT(*) FROM prenotazioni p
                   WHERE p.lezione_id = l.id AND p.disdetta IS NULL) AS prenotati
       FROM lezioni l WHERE l.id = ? AND l.annullata = 0`,
  ).bind(Number(lezioneId)).first();
  if (!lezione) return { errore: "Questa lezione non esiste più." };
  if (lezione.inizio <= adessoARoma()) return { errore: "La lezione è già iniziata." };
  if (lezione.prenotati >= lezione.posti) return { errore: "La lezione si è appena riempita." };

  const codice = codiceCasuale();
  const carnet = await carnetAttivo(env.DB, email);
  try {
    await env.DB.prepare(
      "INSERT INTO prenotazioni (lezione_id, nome, email, codice, creata, carnet_id) VALUES (?, ?, ?, ?, ?, ?)",
    ).bind(lezione.id, nome, email, codice, adessoARoma(), carnet?.id ?? null).run();
  } catch (e) {
    if (String(e).includes("UNIQUE")) return { errore: "Con questa email hai già prenotato questa lezione." };
    throw e;
  }

  // Due richieste nello stesso istante possono superare il controllo dei posti:
  // si ricontano dopo aver scritto e, se si è andati oltre, si annulla l'ultima arrivata.
  const { n } = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM prenotazioni WHERE lezione_id = ? AND disdetta IS NULL",
  ).bind(lezione.id).first();
  if (n > lezione.posti) {
    await env.DB.prepare("DELETE FROM prenotazioni WHERE codice = ?").bind(codice).run();
    return { errore: "La lezione si è appena riempita." };
  }

  const link = `${origine}/disdici?codice=${codice}`;
  const anteprima = await inviaEmail(env, {
    a: email,
    oggetto: `Prenotazione confermata: ${lezione.tipo}, ${quando(lezione.inizio)}`,
    testo:
      `Ciao ${nome},\n\nti aspettiamo ${quando(lezione.inizio)} per ${lezione.tipo}.\n\n` +
      (carnet ? `Hai usato una lezione del carnet: ne restano ${carnet.rimaste - 1}.\n\n` : "") +
      `Se non puoi venire, disdici entro tre ore dall'inizio da qui:\n${link}\n\n` +
      `Studio Respiro`,
  });
  return { ok: true, anteprima, rimaste: carnet ? carnet.rimaste - 1 : null };
}

/** Disdice la prenotazione legata al codice del link. */
export async function disdici(env, codice) {
  const p = await env.DB.prepare(
    `SELECT p.id, p.disdetta, l.inizio, l.tipo FROM prenotazioni p
       JOIN lezioni l ON l.id = p.lezione_id WHERE p.codice = ?`,
  ).bind(String(codice ?? "")).first();
  if (!p) return { errore: "Questo link di disdetta non è valido." };
  if (p.disdetta) return { ok: true, messaggio: "La prenotazione era già disdetta." };
  if (minutiFra(adessoARoma(), p.inizio) < ORE_PER_DISDIRE * 60) {
    return { errore: "Mancano meno di tre ore alla lezione: scrivi allo studio." };
  }
  await env.DB.prepare("UPDATE prenotazioni SET disdetta = ? WHERE id = ?")
    .bind(adessoARoma(), p.id).run();
  return { ok: true, messaggio: `Hai disdetto ${p.tipo} di ${quando(p.inizio)}. Il posto è di nuovo libero.` };
}
