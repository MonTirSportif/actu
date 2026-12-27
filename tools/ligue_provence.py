"""Surveillance du calendrier PDF de la ligue de tir de Provence (page regionaux.html).
Lancé chaque semaine par .github/workflows/ligue-provence.yml. N'écrit jamais dans la base ni sur la page.
La date d'un championnat est donnée par une pastille colorée : on compare donc les textes ET les pastilles,
avec leur jour, au dernier état validé (data/ligue-provence.json).
    python3 tools/ligue_provence.py            compare ; écrit rapport.md s'il y a un écart
    python3 tools/ligue_provence.py --valider  enregistre l'état actuel comme validé"""
import io, json, pathlib, re, sys, time, urllib.parse, urllib.request
import pdfplumber
SITE = 'https://www.ligue-tir-provence.fr/'
PAGES = ['', 'actualites-des-competitions/', 'gestion-sportive-hiver-2026-2027/', 'gs-tar-2026-2027/']
CAL = SITE + 'wp-content/uploads/2026/09/CAL-LRTP-2026-2027.pdf'
REF = pathlib.Path(__file__).resolve().parent.parent / 'data' / 'ligue-provence.json'
MOIS = ['septembre 2026', 'octobre 2026', 'novembre 2026', 'décembre 2026', 'janvier 2027', 'février 2027', 'mars 2027', 'avril 2027', 'mai 2027', 'juin 2027', 'juillet 2027', 'août 2027', 'septembre 2027']

def lire(u):
    for n in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'MonTirSportif-calendrier (+https://actu.montirsportif.com/regionaux.html)'}), timeout=60) as r: return r.read()
        except Exception as e: err = e; time.sleep(10 * (n + 1))
    raise err

def grille(octets):
    """{mois: {'textes': [...], 'pastilles': [...]}}"""
    with pdfplumber.open(io.BytesIO(octets)) as p:
        g = p.pages[0]; mots = g.extract_words(keep_blank_chars=True, x_tolerance=1.5, y_tolerance=2)
        jours = {}
        for m in g.extract_words():
            if re.fullmatch(r'\d{1,2}', m['text']) and m['x0'] > 50: jours.setdefault(round(m['top'] / 3), []).append(m)
        rangs = sorted((l for l in jours.values() if len(l) > 20), key=lambda l: l[0]['top'])
        if len(rangs) != 13: raise ValueError(f'{len(rangs)} mois reconnus au lieu de 13')
        l = max(rangs, key=len); c = {int(m['text']): (m['x0'] + m['x1']) / 2 for m in l}; pas = (c[31] - c[1]) / 30
        haut = [r[0]['top'] for r in rangs]
        def ou(y):
            i = sum(h <= y + 1 for h in haut) - 1
            return MOIS[i] if i >= 0 else None
        jour = lambda x: (x - c[1]) / pas + 1.5
        out = {m: {'textes': [], 'pastilles': []} for m in MOIS}
        for m in mots:
            t = m['text'].strip(); k = ou(m['top'])
            if k and m['x0'] > 45 and re.search(r'[A-Za-zÀ-ÿ]{2}|/', t): out[k]['textes'].append(re.sub(r'\s+', ' ', t))
        gris = lambda f: isinstance(f, (tuple, list)) and len(f) in (1, 3) and max(f) - min(f) < .15 and max(f) > .1
        for o in g.curves + g.rects + g.lines:
            w, h = o['x1'] - o['x0'], o['bottom'] - o['top']; k = ou(o['top'])
            if not k or o['x0'] < 48 or not (9 < w < 200 and 4 < h < 14): continue
            if '--detail' in sys.argv: print(k, o['object_type'], f"{jour(o['x0']):.1f}→{jour(o['x1']):.1f} h{h:.1f}", o.get('fill'), o.get('non_stroking_color'), o.get('stroking_color'))
            if gris(o.get('non_stroking_color')) and o.get('fill'): continue
            out[k]['pastilles'].append(f"{jour(o['x0']):.1f}→{jour(o['x1']):.1f}")
    for v in out.values(): v['textes'].sort(); v['pastilles'] = sorted(set(v['pastilles']), key=lambda s: float(s.split('→')[0]))
    if sum(len(v['pastilles']) for v in out.values()) < 30: raise ValueError('pastilles non reconnues')
    return out

def ecart(a, b):
    a, b = list(a), list(b)
    for x in list(a):
        if x in b: a.remove(x); b.remove(x)
    return a, b

if __name__ == '__main__':
    ref = json.loads(REF.read_text()) if REF.exists() else None
    try:
        pdf = set()
        for p in PAGES:
            try: h = lire(SITE + p).decode('utf8', 'replace')
            except Exception as e: print('page non lue', p, e); continue
            pdf |= {urllib.parse.urljoin(SITE, u) for u in re.findall(r'href="([^"]+\.pdf)"', h) if re.search(r'CAL|GS-|calendrier', u.rsplit('/', 1)[1], re.I)}
        cal = sorted(u for u in pdf if re.search(r'CAL-LRTP', u, re.I)) or [ref['calendrier'] if ref else CAL]
        etat = {'calendrier': cal[-1], 'pdf': sorted(pdf), 'mois': grille(lire(cal[-1]))}
    except Exception as e:
        open('rapport.md', 'w').write(f'Le calendrier de la ligue de Provence n’a pas pu être lu ({type(e).__name__} : {e}). À comparer à la main.\n'); print(repr(e)); sys.exit(3)
    n = sum(len(v['pastilles']) for v in etat['mois'].values()); print(etat['calendrier'], n, 'pastilles', len(etat['pdf']), 'PDF')
    if '--valider' in sys.argv or ref is None:
        REF.write_text(json.dumps(etat, ensure_ascii=False, indent=1) + '\n'); print('état validé')
        for m, v in etat['mois'].items(): print(m, v['pastilles'])
        sys.exit()
    out = []
    if etat['calendrier'] != ref['calendrier']: out.append(f"- Nouveau fichier : {etat['calendrier']} (avant : {ref['calendrier']})")
    for m in MOIS:
        for k, nom in (('textes', 'texte'), ('pastilles', 'pastille, jours')):
            moins, plus = ecart(ref['mois'][m][k], etat['mois'][m][k])
            if moins or plus: out.append(f"- **{m}**, {nom} : retiré {', '.join(moins) or 'rien'} ; ajouté {', '.join(plus) or 'rien'}")
    out += [f'- Nouveau document sur le site de la ligue : {u}' for u in etat['pdf'] if u not in ref['pdf'] and u != etat['calendrier']]
    print(len(out), 'écart(s)'); print('\n'.join(out))
    if out: open('rapport.md', 'w').write('Dernier état validé → état actuel :\n\n' + '\n'.join(out) + '\n\nUne pastille « 6.5→7.5 » est à cheval sur les 6 et 7 ; « 7.0→8.0 » couvre le 7 seul.\n')
