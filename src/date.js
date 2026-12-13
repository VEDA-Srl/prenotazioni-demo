// Date e ore sempre nel fuso di Roma, nel formato 2026-12-15T09:00.

const FUSO = "Europe/Rome";

/** Data e ora di adesso a Roma. */
export function adessoARoma() {
  const parti = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: FUSO,
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date()).map((p) => [p.type, p.value]),
  );
  return `${parti.year}-${parti.month}-${parti.day}T${parti.hour}:${parti.minute}`;
}

/** Aggiunge giorni a una data AAAA-MM-GG. */
export function piuGiorni(data, giorni) {
  const d = new Date(data + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + giorni);
  return d.toISOString().slice(0, 10);
}

/** Giorno della settimana: 1 = lunedì ... 7 = domenica. */
export function giornoDellaSettimana(data) {
  const g = new Date(data + "T12:00:00Z").getUTCDay();
  return g === 0 ? 7 : g;
}

/** Minuti fra due date-ora nello stesso fuso. */
export function minutiFra(da, a) {
  return (Date.parse(a + ":00Z") - Date.parse(da + ":00Z")) / 60000;
}
