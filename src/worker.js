import { lezioniDellaSettimana } from "./lezioni.js";
import { prenota, disdici } from "./prenotazioni.js";

// Il programma che risponde alle richieste: le pagine stanno in public/, i dati passano da /api/.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/lezioni" && request.method === "GET") {
      return Response.json(await lezioniDellaSettimana(env.DB));
    }
    if (url.pathname === "/api/prenota" && request.method === "POST") {
      return Response.json(await prenota(env, url.origin, await request.json()));
    }
    if (url.pathname === "/api/disdici" && request.method === "POST") {
      const { codice } = await request.json();
      return Response.json(await disdici(env, codice));
    }

    return env.ASSETS.fetch(request);
  },
};
