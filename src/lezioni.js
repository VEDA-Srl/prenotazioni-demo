import { adessoARoma, piuGiorni, giornoDellaSettimana } from "./date.js";

/** Crea, se mancano, le lezioni dei prossimi sette giorni a partire dall'orario fisso. */
export async function preparaSettimana(db) {
  const oggi = adessoARoma().slice(0, 10);
  const { results: orario } = await db.prepare("SELECT * FROM orario").all();
  const inserimenti = [];
  for (let i = 0; i < 7; i++) {
    const data = piuGiorni(oggi, i);
    for (const voce of orario.filter((o) => o.giorno === giornoDellaSettimana(data))) {
      inserimenti.push(
        db.prepare(
          "INSERT OR IGNORE INTO lezioni (inizio, durata_minuti, tipo, posti) VALUES (?, ?, ?, ?)",
        ).bind(`${data}T${voce.ora}`, voce.durata_minuti, voce.tipo, voce.posti),
      );
    }
  }
  if (inserimenti.length) await db.batch(inserimenti);
}

/** Le lezioni da adesso a sette giorni, con i posti già presi. */
export async function lezioniDellaSettimana(db) {
  await preparaSettimana(db);
  const adesso = adessoARoma();
  const fine = piuGiorni(adesso.slice(0, 10), 7);
  const { results } = await db.prepare(
    `SELECT l.id, l.inizio, l.durata_minuti, l.tipo, l.posti,
            (SELECT COUNT(*) FROM prenotazioni p
              WHERE p.lezione_id = l.id AND p.disdetta IS NULL) AS prenotati
       FROM lezioni l
      WHERE l.annullata = 0 AND l.inizio >= ? AND l.inizio < ?
      ORDER BY l.inizio`,
  ).bind(adesso, fine).all();
  return results;
}
