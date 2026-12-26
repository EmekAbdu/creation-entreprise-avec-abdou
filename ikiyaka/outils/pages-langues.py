# Régénère site/tr.html et site/de.html à partir de site/index.html et site/langues.js. Usage : python3 outils/pages-langues.py
import json, pathlib, subprocess
from bs4 import BeautifulSoup
K = pathlib.Path(__file__).resolve().parent.parent / 'site'
L = json.loads(subprocess.check_output(['node', '-e', f'global.window={{}};require({json.dumps(str(K / "langues.js"))});console.log(JSON.stringify(window.IYLangues))']))
META = {
    'tr': ("Fransa, Almanya ve Türkiye'deki bekârlar için tanışma sitesi: Türkçe, Fransızca ve Almanca. Ücretsiz üyelik, günde 20 beğeni.", 'İki Yaka: iki yaka arasında tanışma', 'Türkçe, Fransızca ve Almanca tanışma sitesi. Ücretsiz üyelik, yalnızca yetişkinler için.', 'partage.png'),
    'de': ('Deutsch-türkische Partnersuche: Triff Singles aus Deutschland, Frankreich und der Türkei. Kostenlose Anmeldung, 20 Likes pro Tag.', 'İki Yaka: deutsch-türkische Partnersuche', 'Auf Deutsch, Türkisch und Französisch. Kostenlose Anmeldung, nur für Erwachsene.', 'partage-de.png'),
}
for l, (desc, og, ogd, image) in META.items():
    s = BeautifulSoup((K / 'index.html').read_text(), 'html.parser'); manque = set()
    for attr, cible in (('data-i18n', None), ('data-i18n-aria', 'aria-label'), ('data-i18n-ph', 'placeholder')):
        for n in s.select(f'[{attr}]'):
            v = L[l].get(n[attr])
            if v is None: manque.add(n[attr])
            elif cible: n[cible] = v
            else: n.string = v
    s.html['lang'] = l
    s.find('meta', {'name': 'description'})['content'] = desc
    for p, v in (('og:title', og), ('og:description', ogd), ('og:url', f'https://ikiyaka.fr/{l}'), ('og:image', f'https://ikiyaka.fr/{image}')): s.find('meta', {'property': p})['content'] = v
    s.find('link', {'rel': 'canonical'})['href'] = f'https://ikiyaka.fr/{l}'
    for o in s.select(f'option[value={l}]'): o['selected'] = ''
    g = {'tr': ('Okuyun', '/fransa-turk-tanisma-sitesi', "Fransa'da Türk tanışma sitesi"), 'de': ('Zum Lesen', '/deutsch-franzoesische-partnersuche', 'Deutsch-französische Partnersuche')}[l]
    d = s.select_one('[data-guides]'); d.clear(); d.append(BeautifulSoup(f'<h3>{g[0]}</h3><a href="{g[1]}">{g[2]}</a>', 'html.parser'))
    (K / f'{l}.html').write_text(str(s)); print(l, len(desc), 'textes laissés en français :', manque or 'aucun')
