// Écrit le texte de l'accueil dans index.html (français) et tr/index.html (turc), pour qu'il soit lisible sans JavaScript.
// À relancer après toute modification des textes de form.js : PW=<playwright-core> CHROME=<chrome> node outils/accueil.mjs
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import {createRequire} from 'node:module';
const D=path.resolve(import.meta.dirname,'..'),pw=createRequire(import.meta.url)(process.env.PW||'playwright-core');
let fr=fs.readFileSync(D+'/index.html','utf8').replace(/<!--accueil-->[\s\S]*<!--\/accueil-->/,'<!--accueil--><!--/accueil-->');
const T='Fransa’da şirket kuruluşu, Türkçe destekle | Comptarapide',DS='Fransa’da SASU, SARL veya EURL kurun: ana sözleşme, resmî ilan, sermaye, INPI ve Kbis. Form Türkçe, işlemler uzaktan, Fransa’nın her yerinde.';
let tr=fr.replace('<html lang="fr">','<html lang="tr">').replace(/<title>.*?<\/title>/,`<title>${T}</title>`).replace(/(name="description" content=")[^"]*/,`$1${DS}`)
 .replace('rel="canonical" href="https://creation.comptarapide.com/"','rel="canonical" href="https://creation.comptarapide.com/tr/"').replace(/(og:title" content=")[^"]*/,`$1${T}`).replace(/(og:description" content=")[^"]*/,`$1${DS}`).replace(/(twitter:title" content=")[^"]*/,`$1${T}`).replace(/(twitter:description" content=")[^"]*/,`$1${DS}`).replace(/(og:url" content=")[^"]*/,'$1https://creation.comptarapide.com/tr/')
 .replace(/(href|src)="(?!https?:|#|\/|mailto:)/g,'$1="../').replace('id="lang-fr" aria-pressed="true"','id="lang-fr" aria-pressed="false"').replace('id="lang-tr" aria-pressed="false"','id="lang-tr" aria-pressed="true"');
const P=5899,G={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript'};
const s=http.createServer((q,a)=>{const u=q.url.split('?')[0];if(u==='/'||u==='/tr/'){a.setHeader('Content-Type',G['.html']);return a.end(u==='/'?fr:tr)}const f=D+u;if(!fs.existsSync(f)){a.statusCode=404;return a.end()}a.setHeader('Content-Type',G[path.extname(f)]||'application/octet-stream');a.end(fs.readFileSync(f))}).listen(P);
const b=await pw.chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME,args:['--no-sandbox']}:{});
for(const [u,f] of [['/','index.html'],['/tr/','tr/index.html']]){const p=await b.newPage();await p.goto(`http://127.0.0.1:${P}${u}`);await p.waitForSelector('#home_start');const h=await p.evaluate(()=>document.querySelector('#panels').innerHTML);
 fs.writeFileSync(`${D}/${f}`,(u==='/'?fr:tr).replace('<!--accueil--><!--/accueil-->',()=>`<!--accueil-->${h}<!--/accueil-->`));console.log(f,h.replace(/<[^>]+>/g,' ').split(/\s+/).length,'mots');await p.close()}
await b.close();s.close();
