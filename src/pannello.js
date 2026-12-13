import { adessoARoma, piuGiorni } from "./date.js";
import { preparaSettimana } from "./lezioni.js";
import { inviaEmail } from "./email.js";

const ORA = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/** Le lezioni da ieri a sette giorni, ciascuna con chi ha prenotato. */
export async function lezioniConIscritti(db) {
  await preparaSettimana(db);
  const oggi = adessoARoma().slice(0, 10);
  const { results: lezioni } = await db.prepare(
    "SELECT * FROM lezioni WHERE inizio >= ? AND inizio < ? ORDER BY inizio",
  ).bind(piuGiorni(oggi, -1), piuGiorni(oggi, 7)).all();
  const { results: iscritti } = await db.prepare(
    `SELECT p.id, p.lezione_id, p.nome, p.email, p.presente FROM prenotazioni p
       JOIN lezioni l ON l.id = p.lezione_id
      WHERE p.disdetta IS NULL AND l.inizio >= ? ORDER BY p.creata`,
  ).bind(piuGiorni(oggi, -1)).all();
  return lezioni.map((l) => ({ ...l, iscritti: iscritti.filter((i) => i.lezione_id === l.id) }));
}

export async function segnaPresenza(db, { prenotazioneId, presente }) {
  await db.prepare("UPDATE prenotazioni SET presente = ? WHERE id = ?")
    .bind(presente ? 1 : 0, Number(prenotazioneId)).run();
  return { ok: true };
}

export async function aggiungiLezione(db, { inizio, tipo, posti, durata }) {
  if (!ORA.test(String(inizio))) return { errore: "Data e ora non valide." };
  if (!String(tipo ?? "").trim()) return { errore: "Scrivi il tipo di lezione." };
  try {
    await db.prepare("INSERT INTO lezioni (inizio, durata_minuti, tipo, posti) VALUES (?, ?, ?, ?)")
      .bind(inizio, Number(durata) || 55, String(tipo).trim().slice(0, 60), Math.max(1, Number(posti) || 8))
      .run();
  } catch (e) {
    if (String(e).includes("UNIQUE")) return { errore: "C'è già una lezione a quell'ora." };
    throw e;
  }
  return { ok: true };
}

/** Annulla una lezione e avvisa chi aveva prenotato. */
export async function annullaLezione(env, { lezioneId }) {
  const lezione = await env.DB.prepare("SELECT * FROM lezioni WHERE id = ?").bind(Number(lezioneId)).first();
  if (!lezione) return { errore: "Lezione non trovata." };
  const { results } = await env.DB.prepare(
    "SELECT nome, email FROM prenotazioni WHERE lezione_id = ? AND disdetta IS NULL",
  ).bind(lezione.id).all();
  // Le prenotazioni della lezione annullata si chiudono: così le lezioni usate tornano nei carnet.
  await env.DB.batch([
    env.DB.prepare("UPDATE lezioni SET annullata = 1 WHERE id = ?").bind(lezione.id),
    env.DB.prepare("UPDATE prenotazioni SET disdetta = ? WHERE lezione_id = ? AND disdetta IS NULL")
      .bind(adessoARoma(), lezione.id),
  ]);
  for (const p of results) {
    await inviaEmail(env, {
      a: p.email,
      oggetto: `Lezione annullata: ${lezione.tipo} del ${lezione.inizio.slice(8, 10)}/${lezione.inizio.slice(5, 7)}`,
      testo: `Ciao ${p.nome},\n\nla lezione di ${lezione.tipo} delle ${lezione.inizio.slice(11, 16)} è annullata. Se avevi usato il carnet, la lezione ti è stata restituita. Ci scusiamo.\n\nStudio Respiro`,
    });
  }
  return { ok: true, avvisati: results.length };
}

/** Cancella le prenotazioni di lezioni di più di dodici mesi fa (regola della specifica). */
export async function cancellaVecchie(db) {
  const limite = piuGiorni(adessoARoma().slice(0, 10), -365);
  await db.prepare(
    "DELETE FROM prenotazioni WHERE lezione_id IN (SELECT id FROM lezioni WHERE inizio < ?)",
  ).bind(limite).run();
}
