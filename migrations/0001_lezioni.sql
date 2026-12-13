-- L'orario fisso della settimana: da qui nascono le lezioni dei prossimi sette giorni.
-- giorno: 1 = lunedì ... 7 = domenica.
CREATE TABLE orario (
  id INTEGER PRIMARY KEY,
  giorno INTEGER NOT NULL CHECK (giorno BETWEEN 1 AND 7),
  ora TEXT NOT NULL,
  durata_minuti INTEGER NOT NULL DEFAULT 55,
  tipo TEXT NOT NULL,
  posti INTEGER NOT NULL DEFAULT 8
);

-- Le singole lezioni, con data e ora (ora di Roma, nel formato 2026-12-15T09:00).
CREATE TABLE lezioni (
  id INTEGER PRIMARY KEY,
  inizio TEXT NOT NULL UNIQUE,
  durata_minuti INTEGER NOT NULL,
  tipo TEXT NOT NULL,
  posti INTEGER NOT NULL,
  annullata INTEGER NOT NULL DEFAULT 0
);

INSERT INTO orario (giorno, ora, tipo) VALUES
  (1, '09:00', 'Pilates matwork'),
  (1, '18:30', 'Pilates per la schiena'),
  (2, '12:30', 'Pilates matwork'),
  (2, '19:30', 'Pilates dolce'),
  (3, '09:00', 'Pilates per la schiena'),
  (3, '18:30', 'Pilates matwork'),
  (4, '12:30', 'Pilates dolce'),
  (4, '19:30', 'Pilates matwork'),
  (5, '09:00', 'Pilates matwork'),
  (5, '18:00', 'Pilates per la schiena'),
  (6, '10:00', 'Pilates matwork');
