// Après la fabrication du site : app.html = page nue, index.html = accueil avec son texte et ses liens
import { readFileSync, writeFileSync } from 'node:fs';
import { T } from '../src/textes.js';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const page = readFileSync('dist/index.html', 'utf8');
if (!/<!--tete-->[\s\S]*<!--\/tete-->/.test(page) || !page.includes('<!--corps-->')) throw new Error('Repères absents de index.html');
writeFileSync('dist/app.html', page.replace(/\s*<link rel="canonical"[^>]*>/, '').replace('<meta name="theme-color"', `<meta name="version" content="${process.env.VERCEL_GIT_COMMIT_SHA || 'essai'}">\n<meta name="theme-color"`));
writeFileSync('dist/index.html', page.replace('<!--corps-->', () => `<main class="conteneur" id="contenu"><h1>${esc(T.accueil.h1)}</h1><p>${esc(T.accueil.texte)}</p><p><a href="/deposer">${esc(T.mots.deposer)}</a> · <a href="/recherche">${esc(T.toutes.h1)}</a></p><ul>${Object.entries(T.categories).map(([s, c]) => `<li><a href="/${T.dossier}/${s}">${esc(c.titre)}</a></li>`).join('')}</ul></main>`));
