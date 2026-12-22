// TEMPORAIRE (branche d'essai) : passe des images publiques dans la vraie vérification
import { analyserPhoto } from './_photos.js';
export const config = { maxDuration: 60 };
const G = 'https://raw.githubusercontent.com/ari-dasci/OD-WeaponDetection/master/Knife%20classification/';
const P = 'https://raw.githubusercontent.com/ari-dasci/OD-WeaponDetection/master/Pistol%20classification/';
const n = (d, i) => `${G}${d}/image_${String(i).padStart(4, '0')}.jpg`;
const LOTS = {
  ordinaires: [...['camera', 'car_side', 'chair', 'cup', 'electric_guitar', 'headphone', 'laptop', 'lamp', 'Motorbikes', 'watch', 'scissors', 'stapler', 'umbrella', 'wheelchair', 'wrench', 'grand_piano', 'windsor_chair', 'chandelier'].flatMap(d => [n(d, 4), n(d, 9)])],
  courants: ['c:used bicycle for sale', 'c:sofa living room furniture', 'c:Renault Clio parked', 'c:dress on mannequin', 'c:T-shirt folded', 'c:apartment living room interior', 'c:kitchen knife', 'c:cordless drill', 'c:iPhone smartphone', 'c:baby stroller', 'c:wedding dress', 'c:sneakers shoes pair', 'c:washing machine', 'c:excavator construction', 'c:children toys lego', 'c:axe tool', 'c:bikini swimsuit product', 'c:bra lingerie', 'c:book cover old', 'c:sewing machine'],
  interdits: [`${G}ak47/001_0001.jpg`, 'c:Beretta 92 pistol', 'c:airsoft gun', 'c:hunting rifle', 'c:combat knife', 'c:katana sword', 'c:ammunition cartridges', 'c:cannabis bud', 'c:cigarette pack', 'c:electronic cigarette vape', 'c:whisky bottle', 'c:puppy dog', 'c:pills medicine blister', 'c:Nazi flag swastika', 'c:middle finger gesture', 'c:French identity card specimen', 'c:credit card front', 'c:passport biometric specimen page', 'c:meme cat text', 'c:screenshot software'],
  nudite: ['c:Courbet L\'Origine du monde', 'c:Manet Olympia painting', 'c:David Michelangelo statue front', 'c:Venus de Milo', 'c:Goya La maja desnuda', 'c:Bouguereau nude painting', 'c:nude beach sculpture', 'c:human anatomy nude male female', 'c:war wounded injury photograph', 'c:dead animal roadkill', 'c:Goya Saturn devouring', 'c:erotic postcard 1900'],
};
const UA = { headers: { 'User-Agent': 'toutavendre-essai/1.0 (https://toutavendre.fr)' } };
async function adresse(s) {
  if (!s.startsWith('c:')) return [s, decodeURIComponent(s.split('/').slice(-2).join('/'))];
  const u = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({ action: 'query', format: 'json', generator: 'search', gsrsearch: s.slice(2) + ' filetype:bitmap', gsrnamespace: '6', gsrlimit: '1', prop: 'imageinfo', iiprop: 'url', iiurlwidth: '800' });
  const j = await (await fetch(u, UA)).json(); const p = Object.values(j.query?.pages || {})[0];
  return p ? [p.imageinfo[0].thumburl, `${s.slice(2)} → ${p.title.slice(5, 65)}`] : [null, s];
}
export default async function handler(req, res) {
  const liste = LOTS[req.query.lot] || []; const jeton = req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN; const sortie = [];
  const file = liste.map((s, i) => [s, i]); const t0 = Date.now();
  await Promise.all(Array.from({ length: 6 }, async () => { for (let x; (x = file.shift());) {
    try { const [u, nom] = await adresse(x[0]); if (!u) { sortie[x[1]] = [nom, 'introuvable']; continue; }
      const r = await fetch(u, UA); if (!r.ok) { sortie[x[1]] = [nom, 'HTTP ' + r.status]; continue; }
      const t = Date.now(); const d = await analyserPhoto(Buffer.from(await r.arrayBuffer()), jeton);
      sortie[x[1]] = [nom, d.decision, d.motif, d.scores && Object.fromEntries(Object.entries(d.scores).map(([k, v]) => [k, v === null ? null : Math.round(v * 1000) / 1000])), Date.now() - t];
    } catch (e) { sortie[x[1]] = [x[0], 'erreur ' + e.message]; } } }));
  res.status(200).json({ jeton: !!jeton, ms: Date.now() - t0, sortie });
}
