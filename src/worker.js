// Il programma che risponde alle richieste. Per ora consegna solo le pagine di public/.
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
