// Copia di sicurezza del database online: scarica tutto in un file .sql nella cartella backup/.
// Uso: npm run backup
// Per provare che la copia serve davvero: npm run prova-ripristino -- backup/<file>.sql
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const oggi = new Date().toISOString().slice(0, 10);
mkdirSync("backup", { recursive: true });
const file = `backup/prenotazioni-${oggi}.sql`;
execFileSync("npx", ["wrangler", "d1", "export", "prenotazioni", "--remote", "--output", file], { stdio: "inherit" });
console.log(`\nCopia salvata in ${file}. Tienine una fuori da questo computer.`);
