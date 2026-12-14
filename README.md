# Prenotazioni per lo Studio Respiro

Il progetto guida del laboratorio **«Il tuo primo software con l'AI»** di
[VEDA Academy](https://academy.veda.consulting). Lo studio e i dati sono inventati.

Demo online: [prenotazioni-demo.veda.consulting](https://prenotazioni-demo.veda.consulting)
(password del pannello: `respiro-demo`; il pagamento del carnet, nella demo, non è attivo).

Ogni lezione del laboratorio corrisponde a un punto salvato nella storia del progetto
(«Lezione 4, passo 1», «Lezione 5», ...). Se il tuo progetto si blocca, confrontalo con il
punto della lezione che stai seguendo.

## Cosa serve

- Node.js 22 o più recente
- un account Cloudflare (il piano gratuito basta per provarlo)

## Provarlo sul tuo computer

```bash
npm install
npx wrangler d1 migrations apply prenotazioni --local
echo "PASSWORD_PANNELLO=una-password-tua" > .dev.vars
npm run dev
```

Poi apri http://localhost:8787.

## Metterlo online

```bash
npx wrangler login
npx wrangler d1 create prenotazioni      # copia l'id che risponde in wrangler.jsonc
npx wrangler d1 migrations apply prenotazioni --remote
npx wrangler secret put PASSWORD_PANNELLO
npm run deploy
```

L'indirizzo pubblico si cambia in `wrangler.jsonc`, alla voce `routes`.

## Com'è fatto

| Cartella | Cosa contiene |
| --- | --- |
| `SPECIFICA.md` | cosa deve fare il programma e con quali regole |
| `AGENTS.md` | le istruzioni per l'assistente che scrive il codice |
| `public/` | le pagine, lo stile e il codice che gira nel browser |
| `src/` | il programma che risponde alle richieste e parla con il database |
| `migrations/` | le modifiche al database, una per file, in ordine |

## Tenerlo in piedi

- **Copia di sicurezza**, una volta alla settimana: `npm run backup`. Il file va in
  `backup/`; tienine una copia fuori dal computer.
- **Prova di ripristino**, una volta al mese: `npm run prova-ripristino -- backup/<file>.sql`
  carica la copia in un database vuoto e conta le righe.
- **Aggiornamenti**, una volta al mese: `npm outdated` dice cosa è vecchio; si aggiorna una
  cosa alla volta, si prova sul computer e solo dopo si pubblica.
- **Pulizia dei dati**: ogni notte il programma cancella le prenotazioni di più di dodici
  mesi fa (`triggers` in `wrangler.jsonc`).
