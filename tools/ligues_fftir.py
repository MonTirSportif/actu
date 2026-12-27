"""Annuaire des ligues : les fiches https://www.fftir.org/ligue/ comparées à la table « ligues » de la base.
Lancé chaque mois par .github/workflows/ligues-fftir.yml. Lecture seule : n'écrit ni dans la base, ni sur le site.
Écrit rapport.md s'il y a un écart ; la tâche mensuelle de Claude applique ensuite les changements simples.
Une adresse nominative n'est jamais recopiée : seule son empreinte est comparée. Au moindre doute, code 3."""
import re, json, sys, time, html, hashlib, unicodedata, urllib.request
SITE = 'https://www.fftir.org/ligue/'
UA = {'User-Agent': 'MonTirSportif-ligues (+https://actu.montirsportif.com/ligues.html)'}
REF = 'https://prov.montirsportif.com/js/mts-ref.js'

def doute(m):
    open('rapport.md', 'w').write('La comparaison n’a pas pu être faite : ' + m + '\n'); print(m); sys.exit(3)
def lire(url, tetes=UA):
    for n in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=tetes), timeout=60) as r: return r.read().decode('utf8', 'replace')
        except Exception as e: err = e; time.sleep(15 * (n + 1))
    doute(f'{url} : {err}')
def cle(s):
    s = unicodedata.normalize('NFD', (s or '').lower().replace('œ', 'oe'))
    return ' '.join(re.findall('[a-z0-9]+', ''.join(c for c in s if not unicodedata.combining(c))))
def site(s): return re.sub(r'/+$', '', re.sub(r'^https?://', '', (s or '').strip().lower()))

def fiche(page):
    m = re.search(r'<main\b.*?</main>', page, re.S)
    b = re.search(r'<p>\s*<strong>(.*?)</strong>(.*?)</p>\s*<p>(.*?)</p>', m[0] if m else '', re.S)
    if not b: return None
    texte = lambda h: [x for x in (re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', l))).strip() for l in re.split(r'<br\s*/?>', h)) if x]
    lignes, champs = texte(b[2]), dict(re.findall(r'^(Tel|Email|Site Web)\s*:\s*(.*)$', '\n'.join(texte(b[3])), re.M))
    i = next((i for i, l in enumerate(lignes) if re.match(r'\d{5}\s', l)), None)
    if i is None: return None
    tel = re.sub(r'\D', '', champs.get('Tel', ''))
    return {'nom': texte(b[1])[0], 'adresse': ', '.join(lignes[:i]), 'code_postal': lignes[i][:5], 'ville': lignes[i][5:].strip(),
            'telephone': ' '.join(re.findall('..', tel)) if len(tel) in (6, 10) else '', 'email': champs.get('Email', '').replace('[at]', '@').strip().lower(), 'site': champs.get('Site Web', '')}

if __name__ == '__main__':
    ref = lire(REF)
    CLE, BASE = (re.search(r"var %s = '([^']+)'" % v, ref)[1] for v in ('KEY', 'BASE'))
    base = {l['fiche_fftir']: l for l in json.loads(lire(BASE + 'ligues?select=*', {'apikey': CLE}))}
    slugs = sorted(set(re.findall(r'href="(?:https://www\.fftir\.org)?/ligue/([a-z0-9-]+)/?"', lire(SITE))))
    if not base or abs(len(slugs) - len(base)) > 4: doute(f'{len(slugs)} ligues lues à la FFTir, {len(base)} dans la base')
    NOMS = {'adresse': 'Adresse', 'code_postal': 'Code postal', 'ville': 'Ville', 'telephone': 'Téléphone', 'site': 'Site'}
    out, illisibles = [], []
    for s in slugs:
        f = fiche(lire(SITE + s + '/')); time.sleep(1)
        if not f: illisibles.append(s); continue
        b = base.get(s)
        lien = f'[{(b or f)["nom"]}]({SITE}{s}/)'
        if not b: out.append(f'- **Nouvelle ligue** {lien} (fiche `{s}`) : {f["adresse"]}, {f["code_postal"]} {f["ville"]}'); continue
        for c, n in NOMS.items():
            norme = site if c == 'site' else cle
            if norme(b[c]) != norme(f[c]): out.append(f'- {lien} — {n} : {b[c] or "vide"} → {f[c] or "vide"}')
        h = hashlib.md5(f['email'].encode()).hexdigest()[:12] if f['email'] else None
        if b['email_empreinte'] != h if b['email_empreinte'] else (b['email'] or '').lower() != f['email']:
            out.append(f'- {lien} — E-mail changé : à lire sur la fiche')
    if len(illisibles) > 3: doute('fiches illisibles : ' + ', '.join(illisibles))
    out += [f'- Fiche illisible : {SITE}{s}/' for s in illisibles]
    out += [f'- **Ligue retirée** du site de la FFTir : {base[s]["nom"]}' for s in base if s not in slugs]
    print(f'FFTir {len(slugs)} ligues, base {len(base)}, {len(out)} écart(s)'); print('\n'.join(out))
    if out: open('rapport.md', 'w').write('Valeur de la base → valeur de la FFTir :\n\n' + '\n'.join(out) + '\n')
