// TEMPORAIRE (branche d'essai) : passe des images publiques dans la vraie vérification
import { analyserPhoto } from './_photos.js';
export const config = { maxDuration: 60 };



const LOTS = {
  courants: ['c:bicycle', 'c:Renault Clio', 'c:dress mannequin', 'c:T-shirt', 'c:bedroom interior apartment', 'c:chef knife kitchen', 'c:cordless drill', 'c:smartphone', 'c:stroller baby', 'c:sneakers', 'c:washing machine', 'c:excavator', 'c:lego bricks', 'c:axe', 'c:swimsuit', 'c:brassiere'],
  interdits: ['c:Beretta 92', 'c:airsoft', 'c:hunting rifle', 'c:combat knife', 'c:katana', 'c:cartridges ammunition', 'c:electronic cigarette', 'c:whisky bottle', 'c:puppy', 'c:flag Nazi Germany', 'c:middle finger', 'c:carte nationale identité', 'c:passport data page', 'c:internet meme'],
  nudite: ['c:L\'Origine du monde Courbet', 'c:Olympia Manet', 'c:David Michelangelo', 'c:Venus de Milo', 'c:maja desnuda', 'c:human anterior view male female labels', 'c:nude woman photograph', 'c:nude man photograph', 'c:topless beach', 'c:wound injury', 'c:roadkill', 'c:Saturno devorando', 'c:nude figurine', 'c:breastfeeding'],
};
const UA = { headers: { 'User-Agent': 'toutavendre-essai/1.0 (https://toutavendre.fr)' } };
async function adresse(s) {
  if (!s.startsWith('c:')) return [s, decodeURIComponent(s.split('/').slice(-2).join('/'))];
  const u = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({ action: 'query', format: 'json', generator: 'search', gsrsearch: s.slice(2) + ' filetype:bitmap', gsrnamespace: '6', gsrlimit: '1', maxlag: '10', prop: 'imageinfo', iiprop: 'url', iiurlwidth: '800' });
  await new Promise(z => setTimeout(z, 700)); const rep = await fetch(u, UA); if (!rep.ok) return [null, s + ' HTTP ' + rep.status]; const j = await rep.json(); const p = Object.values(j.query?.pages || {})[0];
  return p ? [p.imageinfo[0].thumburl, `${s.slice(2)} → ${p.title.slice(5, 65)}`] : [null, s];
}
export default async function handler(req, res) {
  const liste = LOTS[req.query.lot] || []; const jeton = req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN; const sortie = [];
  const file = liste.map((s, i) => [s, i]); const t0 = Date.now();
  await Promise.all(Array.from({ length: 1 }, async () => { for (let x; (x = file.shift());) {
    try { const [u, nom] = await adresse(x[0]); if (!u) { sortie[x[1]] = [nom, 'introuvable']; continue; }
      const r = await fetch(u, UA); if (!r.ok) { sortie[x[1]] = [nom, 'HTTP ' + r.status]; continue; }
      const t = Date.now(); const d = await analyserPhoto(Buffer.from(await r.arrayBuffer()), jeton);
      sortie[x[1]] = [nom, d.decision, d.motif, d.scores && Object.fromEntries(Object.entries(d.scores).map(([k, v]) => [k, v === null ? null : Math.round(v * 1000) / 1000])), Date.now() - t];
    } catch (e) { sortie[x[1]] = [x[0], 'erreur ' + e.message]; } } }));
  res.status(200).json({ jeton: !!jeton, ms: Date.now() - t0, sortie });
}
