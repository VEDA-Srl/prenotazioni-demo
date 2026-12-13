const giorno = new Intl.DateTimeFormat("it-IT", { weekday: "long", day: "numeric", month: "long" });

async function chiama(indirizzo, dati) {
  const risposta = await fetch(indirizzo, {
    method: dati ? "POST" : "GET",
    headers: dati ? { "Content-Type": "application/json" } : {},
    body: dati ? JSON.stringify(dati) : undefined,
  });
  if (risposta.status === 401) location.href = "/entra";
  return risposta.json();
}

function schedaLezione(l) {
  const scheda = document.createElement("section");
  scheda.className = "lezione-pannello" + (l.annullata ? " annullata" : "");
  const titolo = document.createElement("h3");
  titolo.textContent = `${l.inizio.slice(11, 16)} · ${l.tipo} · ${l.iscritti.length}/${l.posti}`;
  scheda.append(titolo);
  if (l.annullata) {
    const nota = document.createElement("p");
    nota.className = "nota";
    nota.textContent = "Annullata";
    scheda.append(nota);
    return scheda;
  }
  const elenco = document.createElement("ul");
  for (const i of l.iscritti) {
    const voce = document.createElement("li");
    const etichetta = document.createElement("label");
    const casella = document.createElement("input");
    casella.type = "checkbox";
    casella.checked = Boolean(i.presente);
    casella.addEventListener("change", () =>
      chiama("/api/pannello/presenza", { prenotazioneId: i.id, presente: casella.checked }),
    );
    etichetta.append(casella, ` ${i.nome} `);
    const email = document.createElement("span");
    email.className = "nota";
    email.textContent = i.email;
    etichetta.append(email);
    voce.append(etichetta);
    elenco.append(voce);
  }
  if (!l.iscritti.length) elenco.innerHTML = '<li class="nota">Nessuna prenotazione</li>';
  scheda.append(elenco);
  const annulla = document.createElement("button");
  annulla.type = "button";
  annulla.className = "secondario";
  annulla.textContent = "Annulla la lezione";
  annulla.addEventListener("click", async () => {
    const avviso = l.iscritti.length
      ? `Annullo la lezione e mando un'email alle ${l.iscritti.length} persone iscritte?`
      : "Annullo la lezione?";
    if (!confirm(avviso)) return;
    await chiama("/api/pannello/annulla", { lezioneId: l.id });
    carica();
  });
  scheda.append(annulla);
  return scheda;
}

async function caricaCarnet() {
  const elenco = await chiama("/api/pannello/carnet");
  const contenitore = document.getElementById("carnet");
  contenitore.innerHTML = "";
  if (!elenco.length) { contenitore.innerHTML = '<p class="nota">Nessun carnet venduto.</p>'; return; }
  const lista = document.createElement("ul");
  for (const c of elenco) {
    const voce = document.createElement("li");
    voce.textContent = `${c.email}: ${c.rimaste} lezioni rimaste, ${c.lezioni - c.rimaste} usate (dal ${c.creato.slice(8, 10)}/${c.creato.slice(5, 7)}) `;
    if (c.rimaste > 0) {
      // Dopo un rimborso fatto da Stripe: il carnet si chiude qui. Serve un secondo clic per confermare.
      const chiudi = document.createElement("button");
      chiudi.className = "secondario";
      chiudi.textContent = "Chiudi dopo il rimborso";
      chiudi.addEventListener("click", async () => {
        if (!chiudi.dataset.conferma) {
          chiudi.dataset.conferma = "1";
          chiudi.textContent = "Confermi? Le lezioni rimaste non si potranno più prenotare";
          return;
        }
        await chiama("/api/pannello/chiudi-carnet", { carnetId: c.id });
        caricaCarnet();
      });
      voce.append(chiudi);
    }
    lista.append(voce);
  }
  contenitore.append(lista);
}

async function carica() {
  caricaCarnet();
  const lezioni = await chiama("/api/pannello/lezioni");
  const contenitore = document.getElementById("lezioni");
  contenitore.innerHTML = "";
  let ultimo = "";
  for (const l of lezioni) {
    const data = l.inizio.slice(0, 10);
    if (data !== ultimo) {
      const h = document.createElement("h2");
      h.textContent = giorno.format(new Date(data + "T12:00"));
      contenitore.append(h);
      ultimo = data;
    }
    contenitore.append(schedaLezione(l));
  }
}

document.getElementById("nuova").addEventListener("submit", async (e) => {
  e.preventDefault();
  const esito = await chiama("/api/pannello/lezione", Object.fromEntries(new FormData(e.target)));
  document.getElementById("esito-nuova").textContent = esito.ok ? "Lezione aggiunta." : esito.errore;
  if (esito.ok) carica();
});

carica();
