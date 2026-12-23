import { OPTIONS, FORFAIT, cleServeur, cleStripe, repondre } from './_commun.js';
// Liste publique des options et de leur prix (et si le paiement est déjà ouvert)
export default function handler(req, res) {
  repondre(res, 200, { actif: Boolean(cleServeur() && cleStripe()), options: OPTIONS, forfait: FORFAIT });
}
