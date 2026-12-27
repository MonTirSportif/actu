"""Relevé du calendrier de la FFTir (lancé chaque nuit par .github/workflows/calendrier-fftir.yml).

- lit https://www.fftir.org/les-calendriers/ (les événements sont écrits dans la page) ;
- autres compétitions : met à jour data/calendrier.json (publication automatique) ;
- championnats de France : ne change rien, compare avec data/cdf-fftir.json (dernier état validé)
  et écrit les écarts dans rapport.md : ils attendent une décision humaine ;
- PDF de la saison (dates limites, sélections nationales) : comparé ligne par ligne avec
  data/cdf-pdf.json (dernier état validé), voir tools/calendrier_pdf.py ;
- au moindre doute (page vide, format changé, trop de disparitions), ne touche à rien (code 3).

Après un changement validé des championnats de France (tableau et données structurées de la page) :
    python3 tools/calendrier_fftir.py --valider-cdf   puis   python3 tools/calendrier_page.py
"""
import re, json, sys, time, html, pathlib, datetime as D, urllib.request, urllib.parse
import calendrier_pdf
R = pathlib.Path(__file__).resolve().parent.parent
SITE = 'https://www.fftir.org'
UA = {'User-Agent': 'MonTirSportif-calendrier (+https://actu.montirsportif.com/calendrier-fftir-2026-2027.html)'}
F_CAL, F_CDF, F_LIEUX, F_TITRES = (R / 'data' / n for n in ('calendrier.json', 'cdf-fftir.json', 'lieux.json', 'titres.json'))
F_PDF = R / 'data' / 'cdf-pdf.json'
JOUR = D.date.today().isoformat()

class Doute(Exception): pass
def lire(p, d): return json.loads(p.read_text()) if p.exists() else d
def ecrire(p, o): p.write_text(json.dumps(o, ensure_ascii=False, indent=1) + '\n')

def octets(url, essais=3):
    for n in range(essais):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read()
        except Exception as e:
            err = e
            if n < essais - 1: time.sleep(20 * (n + 1))
    raise Doute(f'{url} : {err}')

def page(url, essais=3): return octets(url, essais).decode('utf8', 'replace')

def champ(b, k):
    m = re.search(r'(?:\{|\n)\s*' + k + r'\s*:\s*(\[[^\]]*\]|"[^"\n]*")', b)
    return json.loads(m[1]) if m else ''

def analyser(s):
    i = s.find('events: [')
    if i < 0: raise Doute('la liste des événements est introuvable dans la page')
    out = {}
    blocs = re.findall(r'\{title\s*:.*?class\s*:\s*"[^"]*"\s*\}', s[i:], re.S)
    if len(blocs) < 1000: raise Doute(f'{len(blocs)} événements lus seulement')
    for b in blocs:
        d, f = champ(b, 'start')[:10], champ(b, 'end')[:10]
        if not f or f < JOUR: continue
        lien = champ(b, 'link')
        if not re.fullmatch(r'\d{4}-\d\d-\d\d', d) or f < d: raise Doute('dates illisibles : ' + b[:200])
        if not re.fullmatch(r'[a-z0-9-]+', lien):
            print('ignoré, sans fiche FFTir :', champ(b, 'title')); continue
        out[lien] = {'brut': re.sub(r'\s+', ' ', html.unescape(champ(b, 'title'))).strip(), 'd': d, 'f': f,
                     'disc': sorted(champ(b, 'discipline') or []), 'cls': champ(b, 'class')[3:]}
    return out

# centre approximatif de chaque ligue : sert à choisir la bonne commune parmi les homonymes
LIGUES = {'ALS': (48.5, 7.6), 'AQU': (44.4, -.3), 'AUV': (45.8, 3.2), 'BNO': (49.1, -.4), 'BOU': (47.2, 4.2), 'BRE': (48.2, -2.9), 'CEN': (47.5, 1.7), 'CHA': (48.7, 4.5), 'COR': (42.2, 9.1),
          'D-S': (45.6, 6.3), 'IDF': (48.8, 2.4), 'L-R': (43.6, 3.2), 'LAN': (43.6, 3.2), 'LIM': (45.8, 1.7), 'LOR': (48.8, 6.2), 'LYO': (45.8, 4.6), 'MIP': (43.8, 1.6), 'MPY': (43.8, 1.6),
          'N-C': (47.2, 6.2), 'F-C': (47.2, 6.2), 'NCA': (43.8, 7.2), 'NPC': (50.5, 2.8), 'NOR': (49.3, .9), 'P-C': (46.0, .1), 'PDL': (47.4, -.8), 'PIC': (49.7, 2.7), 'PRO': (43.7, 5.5), 'PRV': (43.7, 5.5),
          'GUA': (16.2, -61.5), 'MAR': (14.6, -61.0), 'GUY': (4.8, -52.5), 'REU': (-21.1, 55.5), 'NCL': (-21.5, 165.5), 'TAH': (-17.6, -149.5)}
PAYS = dict(GER='de', SLO='si', SWE='se', SPA='es', ESP='es', POL='pl', CZE='cz', CRO='hr', TUR='tr', GRE='gr', ITA='it', AZE='az', MEX='mx', IND='in', EGY='eg', CHN='cn',
            KOR='kr', CHY='cy', CYP='cy', FIN='fi', SUI='ch', AUT='at', HUN='hu', SRB='rs', DEN='dk', NOR='no', NED='nl', BEL='be', LUX='lu', GBR='gb', POR='pt', USA='us', BRA='br',
            ARG='ar', PER='pe', JPN='jp', KAZ='kz', QAT='qa', MAR='ma', TUN='tn', SVK='sk', ROU='ro', BUL='bg', EST='ee', LAT='lv', LTU='lt', GEO='ge', UAE='ae', KUW='kw', RSA='za', AUS='au', CAN='ca')
AMBIGU = {'NOR', 'ROU', 'MAR'}  # ligue française et pays : on ne devine pas

def lieu_fiche(slug):
    """Ville écrite sur la fiche de la compétition, ex. « Munich (GER) »."""
    try: t = page(f'{SITE}/competitions/{slug}/', 2)
    except Doute as e: print(e); return None
    t = re.sub(r'<(script|style)\b.*?</\1>', ' ', t, flags=re.S)
    i = t.find('COMPÉTITIONS'); i = i if i >= 0 else t.find('Compétitions</h'); j = t.find('Résultats', max(i, 0))
    t = html.unescape(re.sub(r'<[^>]+>', '\n', t[max(i, 0):j if j > 0 else None]))
    m = re.search(r'^[ \t]*([^\n()]{2,60}?)\s*\(([A-Z][A-Z-]{1,3})\)\s*$', t, re.M)
    return [m[1].strip(), m[2]] if m else ['', '']

def situer(nom, code, lieux):
    """Coordonnées d'une ville nouvelle (OpenStreetMap, une requête par ville, gardée ensuite)."""
    cle = f'{nom} ({code})'
    if not nom or cle in lieux: return
    centre = LIGUES.get(code)
    pays = None if code in AMBIGU else 'fr' if centre else PAYS.get(code)
    if not pays: print('lieu à situer à la main dans data/lieux.json :', cle); return
    q = {'q': nom, 'countrycodes': 'fr,gp,mq,re,gf,nc,pf' if centre else pays, 'format': 'json', 'limit': 20 if centre else 1, 'accept-language': 'fr'}
    if centre: a, o = centre; q.update(viewbox=f'{o-2.2},{a+1.6},{o+2.2},{a-1.6}', bounded=1)
    try: r = json.loads(page('https://nominatim.openstreetmap.org/search?' + urllib.parse.urlencode(q), 1))
    except (Doute, ValueError) as e: print(e); return
    time.sleep(1.5)
    r = [x for x in r if x.get('class') in ('boundary', 'place')] or r
    if centre: r.sort(key=lambda x: (nom.lower() not in x.get('display_name', '').lower().split(',')[0], (float(x['lat']) - centre[0]) ** 2 + (float(x['lon']) - centre[1]) ** 2))
    if r: lieux[cle] = {'nom': nom, 'pays': pays, 'lat': round(float(r[0]['lat']), 3), 'lon': round(float(r[0]['lon']), 3)}
    else: print('lieu introuvable, à situer à la main dans data/lieux.json :', cle)

def type_(c):
    return {'circuits-nationaux': 'circuit', 'evaluations-nationales': 'evaluation', 'competitions-nationales': 'national', 'concours-de-club': 'club'}.get(c, 'international')

def titre(slug, brut, titres):
    if slug in titres and titres[slug][0] == brut: return titres[slug][1]
    t = re.sub(r'^CN (\w+) \d\d/\d\d ', r'Circuit national \1 – ', brut)
    t = re.sub(r'\s+20\d\d$', '', t)
    for a, b in (('Finale CM', 'Finale de la Coupe du monde'), ('CdM', 'Championnat du monde'), ('CM', 'Coupe du monde'), ('CdE', 'Championnat d’Europe'), ('GP', 'Grand Prix')):
        t = re.sub(r'^' + a + r'\b', b, t)
    for a in ('Plateau', 'Cible', 'Juniors', 'Mobile', 'Nationales', 'Match', 'Field', 'Silhouettes Métalliques', 'Skeet Olympique', 'Fosse Olympique', 'Armes Anciennes'):
        t = re.sub(r'\b' + a + r'\b', a.lower(), t)
    t = re.sub(r'\bN°\s*(?=\d)', 'n° ', t)
    return re.sub(r'\s+-\s+', ' – ', t).replace("'", '’')

def est_cdf(e): return 'france' in e['cls'] or re.search(r'\bCdF\b', e['brut'])
def fr(d): a, m, j = d.split('-'); return f'{j}/{m}/{a}'

def main():
    s = page(SITE + '/les-calendriers/')
    lus = analyser(s)
    etat, lieux, titres = lire(F_CAL, {'evenements': {}}), lire(F_LIEUX, {}), lire(F_TITRES, {})
    avant = etat['evenements']; premier = not avant
    autres = {k: e for k, e in lus.items() if not est_cdf(e)}
    a_venir = [k for k, e in avant.items() if e['f'] >= JOUR]
    perdus = [k for k in a_venir if k not in autres]
    if len(perdus) > max(4, len(a_venir) * .2): raise Doute(f'{len(perdus)} compétitions sur {len(a_venir)} ont disparu d’un coup')
    lundi = D.date.today().weekday() == 0 or '--tout' in sys.argv
    neuf = {}; journal = []
    for k, e in autres.items():
        v = avant.get(k)
        n = {'t': titre(k, e['brut'], titres), 'd': e['d'], 'f': e['f'], 'k': type_(e['cls']), 'disc': e['disc'], 'lieu': v['lieu'] if v else '', 'vu': v['vu'] if v else '' if premier else JOUR}
        if lundi or not v or not v['lieu'] or (v['d'], v['f']) != (e['d'], e['f']):
            x = lieu_fiche(k); time.sleep(1)
            if x and x[0]: situer(x[0], x[1], lieux); n['lieu'] = f'{x[0]} ({x[1]})'
        if v:
            if v.get('modif'): n['modif'] = v['modif']
            ch = {c: v[c] for c in ('d', 'f', 'lieu') if v[c] and v[c] != n[c]}
            if ch:
                n['modif'] = {'le': JOUR, 'd': v['d'], 'f': v['f'], 'lieu': v['lieu'], 'n': (v.get('modif') or {}).get('n', 0) + 1}
                journal.append(f"- Modifié : {n['t']} : " + ', '.join(f'{v[c]} → {n[c]}' for c in ch))
        elif not premier: journal.append(f"- Nouveau : {n['t']}, du {fr(n['d'])} au {fr(n['f'])}")
        neuf[k] = n
    journal += [f"- Retiré : {avant[k]['t']}" for k in perdus]
    neuf = dict(sorted(neuf.items(), key=lambda x: (x[1]['d'], x[1]['t'])))
    if neuf != avant or lundi: ecrire(F_CAL, {'releve': JOUR, 'evenements': neuf})
    ecrire(F_LIEUX, dict(sorted(lieux.items())))

    # championnats de France et PDF : comparer seulement
    ref = lire(F_CDF, None)
    urls = list(dict.fromkeys(urllib.parse.urljoin(SITE, html.unescape(m)) for m in re.findall(r'href="([^"]+\.pdf)"', s) if re.search('RGS|calendrier', m, re.I)))
    pdf = sorted({u.rsplit('/', 1)[1] for u in urls})
    alertes_pdf, etat_pdf = calendrier_pdf.releve(urls, lire(F_PDF, {}), octets)
    cdf = {k: {'t': e['brut'], 'd': e['d'], 'f': e['f'], 'disc': e['disc'], 'lieu': ''} for k, e in sorted(lus.items()) if est_cdf(e)}
    vieux = (ref or {}).get('cdf', {})
    for k in cdf:
        x = lieu_fiche(k) if lundi or k not in vieux or not vieux[k]['lieu'] else None; time.sleep(1 if x else 0)
        cdf[k]['lieu'] = f'{x[0]} ({x[1]})' if x and x[0] else vieux.get(k, {}).get('lieu', '')
        if x and x[0]: situer(x[0], x[1], lieux)
    for l in {e['lieu'] for e in [*neuf.values(), *cdf.values()] if e['lieu'] and '/' not in e['lieu']}:
        situer(*re.fullmatch(r'(.*) \((.*)\)', l).groups(), lieux)  # villes encore sans coordonnées
    ecrire(F_LIEUX, dict(sorted(lieux.items())))
    if ref is None or '--valider-cdf' in sys.argv: ecrire(F_CDF, {'valide_le': JOUR, 'pdf': pdf, 'cdf': cdf}); ecrire(F_PDF, etat_pdf); ecarts = []
    else:
        dit = lambda e: f"{e['t']}, du {fr(e['d'])} au {fr(e['f'])}, {e['lieu'] or 'lieu non indiqué'}"
        ecarts = [f'- Nouveau : {dit(cdf[k])}' for k in cdf if k not in vieux]
        ecarts += [f'- Modifié : {dit(vieux[k])} → {dit(cdf[k])}' for k in cdf if k in vieux and any(cdf[k][c] != vieux[k][c] for c in ('t', 'd', 'f', 'lieu'))]
        ecarts += [f'- Retiré : {dit(vieux[k])}' for k in vieux if k not in cdf and vieux[k]['f'] >= JOUR]
        ecarts += [f'- Nouveau PDF : {p}' for p in pdf if p not in ref['pdf'] and not (calendrier_pdf.saison(p) and calendrier_pdf.en_cours(calendrier_pdf.saison(p)))]
        ecarts += alertes_pdf
    if ecarts:
        (R / 'rapport.md').write_text('La FFTir a changé son calendrier des championnats de France. **Rien n’a été modifié sur la page** : ces changements attendent votre accord.\n\n' + '\n'.join(ecarts) +
            '\n\nPour les appliquer, demandez à Claude : « mets à jour les championnats de France du calendrier actu ».\n\nhttps://www.fftir.org/les-calendriers/\n')
    print(len(lus), 'événements à venir,', len(neuf), 'autres compétitions,', len(cdf), 'championnats de France,', sum(x.startswith('- ') for x in ecarts), 'écart(s) à valider')
    print('\n'.join(journal))

if __name__ == '__main__':
    try: main()
    except Doute as e:
        (R / 'rapport.md').write_text(f'Le relevé automatique du calendrier FFTir n’a pas abouti : {e}.\n\nLa page garde les dernières dates connues.\n')
        print('ARRÊT, rien n’est modifié :', e); sys.exit(3)
