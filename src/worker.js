import { lezioniDellaSettimana } from "./lezioni.js";
import { prenota, disdici } from "./prenotazioni.js";
import { passwordGiusta, biscottoDiAccesso, biscottoDiUscita, haAccesso } from "./accesso.js";
import { lezioniConIscritti, segnaPresenza, aggiungiLezione, annullaLezione, cancellaVecchie } from "./pannello.js";
import { paginaPannello } from "./pagina-pannello.js";
import { apriPagamento, riceviAvviso, elencoCarnet, chiudiCarnet } from "./carnet.js";

const html = (testo) => new Response(testo, { headers: { "Content-Type": "text/html; charset=utf-8" } });
const vaiA = (indirizzo, biscotto) =>
  new Response(null, { status: 303, headers: { Location: indirizzo, ...(biscotto && { "Set-Cookie": biscotto }) } });

// Intestazioni aggiunte a ogni risposta: la demo resta fuori dai motori di ricerca e il
// browser riceve le protezioni di base.
const INTESTAZIONI = {
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "same-origin",
  "X-Frame-Options": "DENY",
};

export default {
  async fetch(request, env) {
    const risposta = await rispondi(request, env);
    const conIntestazioni = new Response(risposta.body, risposta);
    for (const [nome, valore] of Object.entries(INTESTAZIONI)) conIntestazioni.headers.set(nome, valore);
    return conIntestazioni;
  },

  // Ogni notte: via le prenotazioni di più di dodici mesi fa.
  async scheduled(_evento, env) {
    await cancellaVecchie(env.DB);
  },
};

// Il programma che risponde alle richieste: le pagine stanno in public/, i dati passano da /api/.
async function rispondi(request, env) {
  const url = new URL(request.url);
  const { pathname } = url;
  const metodo = request.method;

  // Pagine e dati per tutti.
  if (pathname === "/api/lezioni" && metodo === "GET") {
    return Response.json(await lezioniDellaSettimana(env.DB));
  }
  if (pathname === "/api/prenota" && metodo === "POST") {
    return Response.json(await prenota(env, url.origin, await request.json()));
  }
  if (pathname === "/api/disdici" && metodo === "POST") {
    const { codice } = await request.json();
    return Response.json(await disdici(env, codice));
  }

  // Il carnet: si apre il pagamento, e il carnet nasce solo quando arriva l'avviso firmato.
  if (pathname === "/api/carnet" && metodo === "POST") {
    return Response.json(await apriPagamento(env, url.origin, await request.json()));
  }
  if (pathname === "/api/avvisi-pagamento" && metodo === "POST") {
    return riceviAvviso(env, request);
  }

  // Entrare e uscire dal pannello.
  if (pathname === "/api/entra" && metodo === "POST") {
    const dati = await request.formData();
    if (!(await passwordGiusta(env, dati.get("password")))) return vaiA("/entra?errore");
    return vaiA("/pannello", await biscottoDiAccesso(env));
  }
  if (pathname === "/esci") return vaiA("/", biscottoDiUscita);

  // Il pannello: tutto quello che sta sotto questa riga richiede l'accesso.
  if (pathname === "/pannello" || pathname.startsWith("/api/pannello/")) {
    if (!(await haAccesso(env, request))) {
      return pathname === "/pannello" ? vaiA("/entra") : Response.json({ errore: "Serve l'accesso." }, { status: 401 });
    }
    if (pathname === "/pannello") return html(paginaPannello);
    if (pathname === "/api/pannello/lezioni") return Response.json(await lezioniConIscritti(env.DB));
    if (pathname === "/api/pannello/carnet") return Response.json(await elencoCarnet(env.DB));
    if (metodo !== "POST") return new Response("Metodo non ammesso", { status: 405 });
    const dati = await request.json();
    if (pathname === "/api/pannello/presenza") return Response.json(await segnaPresenza(env.DB, dati));
    if (pathname === "/api/pannello/lezione") return Response.json(await aggiungiLezione(env.DB, dati));
    if (pathname === "/api/pannello/annulla") return Response.json(await annullaLezione(env, dati));
    if (pathname === "/api/pannello/chiudi-carnet") return Response.json(await chiudiCarnet(env.DB, dati));
    return Response.json({ errore: "Indirizzo sconosciuto." }, { status: 404 });
  }

  return env.ASSETS.fetch(request);
}
