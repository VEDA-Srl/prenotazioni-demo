import { lezioniDellaSettimana } from "./lezioni.js";

// Il programma che risponde alle richieste: le pagine stanno in public/, i dati passano da /api/.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/lezioni" && request.method === "GET") {
      return Response.json(await lezioniDellaSettimana(env.DB));
    }

    return env.ASSETS.fetch(request);
  },
};
