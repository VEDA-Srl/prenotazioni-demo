// Per ora le lezioni sono scritte a mano: servono solo a vedere come appare il calendario.
const lezioni = [
  { id: 1, inizio: "2026-12-15T09:00", tipo: "Pilates matwork", posti: 8, prenotati: 3 },
  { id: 2, inizio: "2026-12-15T18:30", tipo: "Pilates per la schiena", posti: 8, prenotati: 8 },
  { id: 3, inizio: "2026-12-16T12:30", tipo: "Pilates matwork", posti: 8, prenotati: 5 },
];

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

mostra(lezioni);
