const giorno = new Intl.DateTimeFormat("it-IT", { weekday: "long", day: "numeric", month: "long" });

function mostra(lezioni) {
  const contenitore = document.getElementById("calendario");
  contenitore.innerHTML = "";
  let ultimoGiorno = "";
  for (const lezione of lezioni) {
    const data = lezione.inizio.slice(0, 10);
    if (data !== ultimoGiorno) {
      const titolo = document.createElement("h2");
      titolo.textContent = giorno.format(new Date(data + "T12:00"));
      contenitore.append(titolo);
      ultimoGiorno = data;
    }
    const liberi = lezione.posti - lezione.prenotati;
    const riga = document.createElement("div");
    riga.className = "lezione";
    riga.innerHTML = `
      <span class="ora">${lezione.inizio.slice(11, 16)}</span>
      <div>
        <p class="tipo"></p>
        <p class="posti">${liberi > 0 ? `${liberi} posti liberi su ${lezione.posti}` : ""}</p>
      </div>
      ${liberi > 0 ? "" : '<span class="piena">Lezione piena</span>'}`;
    riga.querySelector(".tipo").textContent = lezione.tipo;
    contenitore.append(riga);
  }
}

async function carica() {
  const risposta = await fetch("/api/lezioni");
  if (!risposta.ok) {
    document.getElementById("calendario").textContent = "Non riesco a caricare le lezioni. Riprova fra poco.";
    return;
  }
  mostra(await risposta.json());
}

carica();
