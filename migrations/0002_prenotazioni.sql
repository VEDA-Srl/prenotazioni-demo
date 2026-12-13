-- Le prenotazioni. Il codice serve al link di disdetta: chi lo conosce può disdire,
-- quindi è lungo e casuale.
CREATE TABLE prenotazioni (
  id INTEGER PRIMARY KEY,
  lezione_id INTEGER NOT NULL REFERENCES lezioni(id),
  nome TEXT NOT NULL,
  email TEXT NOT NULL,
  codice TEXT NOT NULL UNIQUE,
  creata TEXT NOT NULL,
  disdetta TEXT,
  presente INTEGER NOT NULL DEFAULT 0
);

-- La stessa email non prenota due volte la stessa lezione (le disdette non contano).
CREATE UNIQUE INDEX prenotazione_unica
  ON prenotazioni (lezione_id, email) WHERE disdetta IS NULL;
