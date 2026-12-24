import { limiter, route, texte } from './_commun.js';
import { rechercher } from './_donnees.js';
export default route('GET', async ({ req, q }) => {
  await limiter(req, 'rech', 60, 600, "Trop de recherches d'affilée. Patientez quelques minutes.");
  return rechercher(texte(q.q, 100), Math.min(100, Math.max(1, parseInt(q.page, 10) || 1)));
});
