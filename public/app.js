const giorno = new Intl.DateTimeFormat("it-IT", { weekday: "long", day: "numeric", month: "long" });

function rigaLezione(lezione) {
  const liberi = lezione.posti - lezione.prenotati;
  const riga = document.createElement("div");
  riga.className = "lezione";
  riga.innerHTML = `
    <span class="ora">${lezione.inizio.slice(11, 16)}</span>
    <div>
      <p class="tipo"></p>
      <p class="posti">${liberi > 0 ? `${liberi} posti liberi su ${lezione.posti}` : ""}</p>
    </div>
    ${liberi > 0 ? '<button type="button">Prenota</button>' : '<span class="piena">Lezione piena</span>'}`;
  riga.querySelector(".tipo").textContent = lezione.tipo;
  riga.querySelector("button")?.addEventListener("click", () => apriModulo(riga, lezione));
  return riga;
}

function apriModulo(riga, lezione) {
  if (riga.querySelector("form")) return;
  const modulo = document.createElement("form");
  modulo.className = "prenota";
  modulo.innerHTML = `
    <input name="nome" placeholder="Nome e cognome" autocomplete="name" required>
    <input name="email" type="email" placeholder="Email" autocomplete="email" required>
    <button>Conferma</button>`;
  modulo.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const bottone = modulo.querySelector("button");
    bottone.disabled = true;
    const dati = Object.fromEntries(new FormData(modulo));
    const risposta = await fetch("/api/prenota", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lezioneId: lezione.id, ...dati }),
    });
    const esito = await risposta.json().catch(() => ({ errore: "Qualcosa non ha funzionato. Riprova." }));
    riga.querySelectorAll(".esito, pre").forEach((e) => e.remove());
    const messaggio = document.createElement("p");
    messaggio.className = esito.ok ? "esito" : "esito errore";
    messaggio.textContent = esito.ok
      ? "Prenotato. Ti abbiamo mandato un'email con il link per disdire." +
        (esito.rimaste !== null ? ` Lezioni rimaste nel carnet: ${esito.rimaste}.` : "")
      : esito.errore;
    riga.append(messaggio);
    if (esito.ok) {
      // Il posto appena preso va tolto anche dal conteggio che la persona ha sotto gli occhi.
      lezione.prenotati += 1;
      const liberi = lezione.posti - lezione.prenotati;
      riga.querySelector(".posti").textContent =
        liberi > 0 ? `${liberi} posti liberi su ${lezione.posti}` : "Hai preso l'ultimo posto";
      modulo.remove();
      riga.querySelector("button")?.remove();
      if (esito.anteprima) {
        const nota = document.createElement("p");
        nota.className = "esito nota";
        nota.textContent = "Questa è una demo: l'email non parte, eccola qui.";
        const testo = document.createElement("pre");
        testo.className = "anteprima";
        testo.textContent = esito.anteprima;
        riga.append(nota, testo);
      }
    } else {
      bottone.disabled = false;
    }
  });
  riga.append(modulo);
  modulo.querySelector("input").focus();
}

function mostra(lezioni) {
  const contenitore = document.getElementById("calendario");
  contenitore.innerHTML = "";
  if (!lezioni.length) contenitore.textContent = "Nessuna lezione nei prossimi sette giorni.";
  let ultimoGiorno = "";
  for (const lezione of lezioni) {
    const data = lezione.inizio.slice(0, 10);
    if (data !== ultimoGiorno) {
      const titolo = document.createElement("h2");
      titolo.textContent = giorno.format(new Date(data + "T12:00"));
      contenitore.append(titolo);
      ultimoGiorno = data;
    }
    contenitore.append(rigaLezione(lezione));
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
