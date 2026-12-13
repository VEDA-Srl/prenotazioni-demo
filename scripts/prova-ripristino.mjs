// Prova di ripristino: carica una copia di sicurezza in un database vuoto sul tuo computer
// e conta le righe. Un backup mai ricaricato non si sa se funziona.
// Uso: npm run prova-ripristino -- backup/prenotazioni-AAAA-MM-GG.sql
import { execFileSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";

const file = process.argv[2];
if (!file) {
  console.error("Indica il file: npm run prova-ripristino -- backup/prenotazioni-AAAA-MM-GG.sql");
  process.exit(1);
}
// La copia di Cloudflare crea le tabelle nell'ordine in cui sono nate e subito dopo ci scrive le
// righe. Le prenotazioni però puntano ai carnet, una tabella nata dopo: ricaricata così com'è,
// la copia si ferma con «no such table: main.carnet». Prima si creano tutte le tabelle, poi i dati.
const testo = readFileSync(file, "utf8");
const tabelle = testo.match(/^CREATE TABLE[\s\S]*?\);$/gm) ?? [];
const resto = tabelle.reduce((t, blocco) => t.replace(blocco, ""), testo);
const riordinata = `${file}.riordinata.sql`;
writeFileSync(riordinata, [resto.match(/^PRAGMA.*$/m)?.[0] ?? "", ...tabelle, resto.replace(/^PRAGMA.*$/m, "")].join("\n"));

const cartella = ".wrangler/prova-ripristino";
rmSync(cartella, { recursive: true, force: true });
const wrangler = (...argomenti) =>
  execFileSync("npx", ["wrangler", "d1", "execute", "prenotazioni", "--local", "--persist-to", cartella, ...argomenti], {
    encoding: "utf8",
  });

wrangler("--file", riordinata);
rmSync(riordinata);
for (const tabella of ["lezioni", "prenotazioni", "carnet"]) {
  const uscita = JSON.parse(wrangler("--json", "--command", `SELECT COUNT(*) AS n FROM ${tabella}`));
  console.log(`${tabella}: ${uscita[0].results[0].n} righe`);
}
console.log("\nSe i numeri somigliano a quelli del pannello, la copia è buona.");
