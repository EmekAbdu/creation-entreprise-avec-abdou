// Articles repris de l'ancien site (mêmes adresses), avec les erreurs corrigées et les chiffres 2026 vérifiés
import { readFileSync } from 'node:fs';
const brut = JSON.parse(readFileSync(new URL('../donnees/kbis-pascher-articles.json', import.meta.url), 'utf8').replace(/^\uFEFF/, ''));
// Ancienne adresse illisible : la nouvelle dit de quoi parle la page (redirection dans vercel.json)
const ADRESSES = { '198-2': 'auto-entrepreneur-ou-sasu-que-choisir-en-2026' };
const GUICHET = '<a href="https://formalites.entreprises.gouv.fr" target="_blank" rel="noopener">formalites.entreprises.gouv.fr</a>';
const EI = '<p>Depuis le 15 mai 2022, le patrimoine personnel d’un entrepreneur individuel, micro-entrepreneur compris, est séparé par défaut de son patrimoine professionnel. Cette protection tombe en cas de caution personnelle.</p>';
const R = {
  'eurl-la-solution-ideale-pour-les-entrepreneurs-solo-en-2026': [
    [/<li>Possibilité d’opter pour l’impôt sur le revenu ou[^<]*<\/li>/, '<li>Impôt sur le revenu par défaut quand l’associé est une personne physique, avec option possible pour l’impôt sur les sociétés</li>'],
    [/Coûts de création plus élevés \(entre 200 et 500 €\)/, 'Coûts de création plus élevés : annonce légale à 124 € HT en métropole en 2026, 33,83 € d’immatriculation et 19,33 € pour les bénéficiaires effectifs'],
    [/L’EURL peut opter pour l’impôt sur le revenu, ce qui peut être avantageux en début d’activité\./, 'L’EURL dont l’associé est une personne physique relève par défaut de l’impôt sur le revenu, ce qui peut être avantageux en début d’activité.'],
    [/<h2>Comment créer une EURL/, EI + '<h2>Comment créer une EURL'],
  ],
  'creer-une-entreprise-sans-argent-est-ce-vraiment-possible-en-2026': [
    [/<p>L’Aide à la Création ou à la Reprise d’Entreprise[\s\S]*?<\/ul>/, '<p>L’Acre réduit une partie des cotisations sociales au début de l’activité. Elle est réservée à certaines situations, par exemple les demandeurs d’emploi indemnisés ou les bénéficiaires du RSA.</p><ul><li>Pour une micro-entreprise créée depuis le 1er juillet 2026, la réduction est de 25 % (50 % avant cette date).</li><li>La demande doit être faite au plus tard 60 jours après l’ouverture de l’activité.</li></ul><p>La liste à jour des bénéficiaires est sur <a href="https://entreprendre.service-public.gouv.fr/actualites/A18795?lang=fr" target="_blank" rel="noopener">Entreprendre Service Public</a>.</p>'],
    [/Pôle Emploi \(France Travail\)/, 'France Travail'],
    [/jusqu’à 12 000 € pour financer la création d’entreprise, même sans apport personnel et sans garantie\./, 'jusqu’à 15 000 € pour financer la création d’entreprise, même sans apport personnel. En principe, un proche doit se porter garant pour la moitié du montant.'],
  ],
  'les-10-erreurs-a-eviter-lors-de-la-creation-dune-entreprise-en-2026': [],
  'capital-social-quel-montant-choisir-pour-votre-entreprise-en-2026': [
    [/évalués par un commissaire aux apports/, 'évalués par un commissaire aux apports, sauf dispense prévue par la loi'],
    [/Depuis 2003, le capital minimum pour créer une SARL ou une SAS est de <strong>1 €<\/strong> symbolique\./, 'Le capital d’une SARL ou d’une SAS se fixe librement, à partir de 1 €.'],
    [/au-delà de leur apport en capital\./, 'au-delà de leur apport en capital, sauf s’ils se sont portés caution ou en cas de faute de gestion du dirigeant.'],
  ],
  'immatriculation-au-rcs-tout-ce-quil-faut-savoir-en-2026': [
    [/<p>(<strong>)?Ne sont pas immatriculées au RCS[\s\S]*?<\/p>/, '<p><strong>Ne sont pas immatriculées au RCS :</strong> les professions libérales exercées en nom propre, les activités uniquement artisanales et les associations. Un micro-entrepreneur commerçant, lui, est bien immatriculé au RCS.</p>'],
    [/<a [^>]*guichet-entreprises\.fr[^>]*>[^<]*<\/a>/, GUICHET],
    [/<ul>\s*<li>Société commerciale[\s\S]*?<\/ul>/, '<ul><li>Société commerciale (SARL, EURL, SAS, SASU) : 33,83 €, plus 19,33 € pour la déclaration des bénéficiaires effectifs</li><li>Entrepreneur individuel : 21,74 €</li><li>Micro-entrepreneur : gratuit</li></ul><p>Tarifs réglementés de 2026. L’annonce légale s’ajoute pour les sociétés.</p>'],
    [/le greffe dispose de 24 à 48 heures ouvrées pour traiter votre demande\./, 'le délai dépend du greffe et de votre dossier : comptez en général plusieurs jours ouvrés.'],
    [/Le numéro SIREN et SIRET/, 'Le numéro SIREN'], [/L’activité principale \(code NAF\)/, 'L’activité'],
    [/avec <a href="\/recherche">notre outil/, 'avec <a href="/recherche/">notre outil'],
  ],
  'les-7-etapes-pour-creer-une-entreprise-en-france-en-2026': [
    [/<a [^>]*guichet-entreprises\.fr[^>]*>[^<]*<\/a>/, GUICHET],
    [/Cette publication coûte entre 150 et 300 €/, 'En 2026, en métropole, cette publication coûte 124 € HT pour une EURL, 142 € pour une SASU, 148 € pour une SARL et 199 € pour une SAS'],
    [/Les frais d’immatriculation varient entre 37 € et 250 € selon la forme juridique\./, 'Pour une société commerciale, l’immatriculation coûte 33,83 € en 2026, plus 19,33 € pour la déclaration des bénéficiaires effectifs.'],
  ],
  'comment-changer-de-forme-juridique-sans-tout-perdre-en-2026': [
    [/Radier le statut d’auto-entrepreneur auprès de l’URSSAF/, 'Déclarer la cessation de la micro-entreprise sur le guichet unique'],
    [/<li>La rédaction de nouveaux statuts<\/li>/, '<li>Le rapport d’un commissaire à la transformation ou aux comptes</li><li>La rédaction de nouveaux statuts</li>'],
    [/<li>Frais de greffe : entre 200 et 400 €<\/li>\s*<li>Publication dans un journal d’annonces légales : entre 150 et 300 €<\/li>/, '<li>Frais de greffe et annonce légale : tarifs réglementés, à vérifier sur Infogreffe et auprès du journal choisi</li>'],
    [/Honoraires d’expert-comptable ou d’avocat : entre 500 et 2 000 €/, 'Honoraires d’expert-comptable ou d’avocat : demandez un devis'],
  ],
  'sa-snc-sci-les-formes-juridiques-moins-connues-expliquees': [
    [/Commissaire aux comptes obligatoire/, 'Commissaire aux comptes obligatoire au-delà de certains seuils'],
    [/Les professions libérales réglementées \(avocats, notaires, pharmaciens\) qui souhaitent s’associer\. Peu recommandée/, 'Certains commerces, dont les bureaux de tabac exploités en société, et des projets familiaux où la confiance est totale. Peu recommandée'],
    [/Professions réglementées(?= — Responsabilité| —)/, 'Commerces, dont les bureaux de tabac'],
  ],
  'sarl-vs-sas-quelle-difference-et-comment-choisir-en-2026': [
    [/La SARL est la forme juridique la plus répandue en France\./, 'La SARL est l’une des formes juridiques les plus répandues en France.'],
    [/TNS \(travailleur non salarié\) pour la SARL/, 'TNS (travailleur non salarié) pour le gérant majoritaire de SARL'],
  ],
  '198-2': [
    [/77 700 € pour les services, 188 700 € pour le commerce/, '83 600 € pour les services, 203 100 € pour le commerce, de 2026 à 2028'],
    [/<h2>Auto-entrepreneur ou SASU : comment choisir/, EI + '<h2>Auto-entrepreneur ou SASU : comment choisir'],
  ],
};
// L'année quitte les titres : les adresses ne changent pas, et les guides ne paraissent plus périmés en janvier.
const SANS_ANNEE = t => t.replace(/ en 2026(?= ?\?|$)/, '');
const entites = s => s.replace(/&rsquo;|&#8217;/g, '’').replace(/&nbsp;/g, '\u00a0').replace(/&laquo;/g, '«').replace(/&raquo;/g, '»');
export const articles = brut.map(a => {
  let h = entites(a.content.rendered);
  const i = h.search(/<h2>Le conseil KBIS-PASCHER/); if (i < 0) throw new Error('fin introuvable ' + a.slug); h = h.slice(0, i);
  if (!R[a.slug]) throw new Error('article non relu ' + a.slug);
  for (const [de, vers] of R[a.slug]) { if (!de.test(h)) { if (/notre outil/.test(vers)) continue; throw new Error(`${a.slug} : ${de}`); } h = h.replace(de, vers); }
  h = h.replace(/href="\/recherche"/g, 'href="/recherche/"').replace(/href="\/abonnement"/g, 'href="/abonnement/"').replace(/ — /g, ' : ').replace(/K-Bis/g, 'Kbis').replace(/<p>\s*<\/p>/g, '');
  if (/<(script|iframe|style)|on\w+=/i.test(h)) throw new Error('contenu inattendu');
  const texte = h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return { slug: ADRESSES[a.slug] || a.slug, titre: SANS_ANNEE(entites(a.title.rendered)), date: a.date.slice(0, 10), html: h, resume: texte.slice(0, 150).replace(/\s\S*$/, '') + '…' };
});
