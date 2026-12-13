// La pagina del pannello. Sta qui e non in public/ perché il programma la consegna solo a chi
// è entrato con la password: in public/ chiunque potrebbe aprirla.
export const paginaPannello = `<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>Pannello · Studio Respiro</title>
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  <main>
    <h1>Pannello dello studio</h1>
    <p class="sottotitolo">Da ieri ai prossimi sette giorni · <a href="/esci">Esci</a></p>
    <div id="lezioni">Carico…</div>

    <h2>Carnet</h2>
    <div id="carnet">Carico…</div>

    <h2>Aggiungi una lezione</h2>
    <form id="nuova" class="pannello-modulo">
      <label>Giorno e ora <input name="inizio" type="datetime-local" required></label>
      <label>Tipo <input name="tipo" value="Pilates matwork" required></label>
      <label>Posti <input name="posti" type="number" min="1" value="8" required></label>
      <button>Aggiungi</button>
      <p id="esito-nuova" class="esito"></p>
    </form>
  </main>
  <script src="/pannello.js"></script>
</body>
</html>`;
