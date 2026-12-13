-- I carnet da 10 lezioni. Nasce una riga solo quando arriva l'avviso di pagamento del
-- servizio di pagamento; la sessione è unica, così un avviso ripetuto non crea un doppione.
CREATE TABLE carnet (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL,
  lezioni INTEGER NOT NULL DEFAULT 10,
  sessione_pagamento TEXT NOT NULL UNIQUE,
  importo_centesimi INTEGER NOT NULL,
  creato TEXT NOT NULL
);

-- Una prenotazione fatta con un carnet ne consuma una lezione; se viene disdetta, la restituisce.
ALTER TABLE prenotazioni ADD COLUMN carnet_id INTEGER REFERENCES carnet(id);
