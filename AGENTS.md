# Istruzioni per l'assistente

Questo progetto è il programma di prenotazioni dello Studio Respiro. Cosa deve fare e con
quali regole sta in `SPECIFICA.md`: leggila prima di ogni lavoro e non aggiungere niente
che lì non c'è.

## Come lavoriamo

- Una richiesta alla volta. Fai solo quella, senza aggiungere funzioni che non ho chiesto.
- Alla fine di ogni richiesta dimmi in una riga cosa devo aprire e cosa devo vedere per
  controllare che funzioni.
- Quando confermo che funziona, salva il lavoro con Git e un messaggio che dica cosa fa.
- Se una richiesta è ambigua, chiedi prima di scrivere codice.
- Se una cosa non riesci a farla funzionare dopo due tentativi, fermati e spiegami cosa
  hai provato.

## Scelte già prese

- Il programma gira su Cloudflare: `src/worker.js` risponde alle richieste, le pagine stanno
  in `public/`, i dati in un database D1. Le modifiche al database vanno in un file nuovo in
  `migrations/`, mai cambiando quelli vecchi.
- Niente librerie esterne senza chiedermelo.
- Date e ore sempre nel fuso di Roma (`src/date.js`).
- I testi per chi usa il programma sono in italiano semplice, dando del tu.
- Nessuna pagina pubblica mostra nomi o email di altre persone.
- Le chiavi segrete non vanno mai scritte nei file del progetto.
