/**
 * Manda un'email. Con la chiave di un servizio di posta (qui Resend) la spedisce davvero e
 * risponde null. Senza chiave, come nella demo, non spedisce niente e restituisce il testo,
 * che la pagina mostra a chi ha prenotato.
 */
export async function inviaEmail(env, { a, oggetto, testo }) {
  if (!env.RESEND_API_KEY) return `A: ${a}\nOggetto: ${oggetto}\n\n${testo}`;
  const risposta = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: env.MITTENTE, to: a, subject: oggetto, text: testo }),
  });
  if (!risposta.ok) throw new Error(`Email non partita: ${risposta.status}`);
  return null;
}
