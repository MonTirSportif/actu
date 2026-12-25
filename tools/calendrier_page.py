"""Construit la page du calendrier et les abonnements à partir de data/*.json (à lancer après tout changement).

Lit   : data/calendrier.json (autres compétitions, relevé automatique), data/lieux.json, data/cdf-noms.json,
        et la page elle-même pour les championnats de France (tableau « cal » et données structurées, validés à la main).
Écrit : la liste par mois et les dates du tableau officiel dans la page, js/calendrier-data.js, agenda/*.ics,
        data/cdf-page.json (mémoire des changements) et les numéros de version des scripts."""
import re, json, hashlib, html, pathlib, unicodedata, datetime as D
R = pathlib.Path(__file__).resolve().parent.parent
P = R / 'calendrier-fftir-2026-2027.html'
URL = 'https://actu.montirsportif.com/'
M = 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split()
MC = 'janv. févr. mars avr. mai juin juil. août sept. oct. nov. déc.'.split()
J = 'lundi mardi mercredi jeudi vendredi samedi dimanche'.split()
T = {'cdf': 'Championnat de France', 'circuit': 'Circuit national', 'evaluation': 'Évaluation nationale', 'national': 'Compétition nationale', 'club': 'Concours de club', 'international': 'International'}
DISC = {'carabine': ('carabine', 'Carabine'), 'pistolet': ('pistolet', 'Pistolet'), 'plateau': ('plateau', 'Plateau'), 'para-tir': ('para-tir', 'Para-tir'),
        'arbalete-match-et-field': ('arbalete', 'Arbalète'), 'cible-mobile': ('cible-mobile', 'Cible mobile'), 'ecoles-de-tir': ('ecoles-de-tir', 'Écoles de tir'),
        'tir-aux-armes-reglementaires': ('tar', 'Armes réglementaires (TAR)'), 'tir-sportif-de-vitesse': ('tsv', 'Tir sportif de vitesse (TSV)'),
        'armes-anciennes-mlaic': ('armes-anciennes', 'Armes anciennes'), 'bench-rest': ('bench-rest', 'Bench rest'), 'silhouettes-metalliques': ('silhouettes', 'Silhouettes métalliques')}
PAYS = dict(fr='France', de='Allemagne', si='Slovénie', se='Suède', es='Espagne', pl='Pologne', cz='Tchéquie', hr='Croatie', tr='Turquie', gr='Grèce', it='Italie', az='Azerbaïdjan', mx='Mexique',
            eg='Égypte', cn='Chine', kr='Corée du Sud', cy='Chypre', fi='Finlande', ch='Suisse', at='Autriche', hu='Hongrie', rs='Serbie', dk='Danemark', no='Norvège', nl='Pays-Bas', be='Belgique',
            lu='Luxembourg', gb='Royaume-Uni', pt='Portugal', us='États-Unis', br='Brésil', ar='Argentine', pe='Pérou', jp='Japon', kz='Kazakhstan', qa='Qatar', ma='Maroc', tn='Tunisie', sk='Slovaquie',
            ro='Roumanie', bg='Bulgarie', ee='Estonie', lv='Lettonie', lt='Lituanie', ge='Géorgie', ae='Émirats arabes unis', kw='Koweït', za='Afrique du Sud', au='Australie', ca='Canada')
PAYS['in'] = 'Inde'
AUJ = D.date.today()
lire = lambda n, d=None: json.loads((R / 'data' / n).read_text()) if (R / 'data' / n).exists() else d
esc = lambda s: html.escape(s, quote=True)
j1 = lambda n: '1er' if n == 1 else str(n)

def dates(a, b, jours=False, an=False):
    n = lambda d: (J[d.weekday()] + ' ' if jours else '') + j1(d.day)
    fin = f'{n(b)} {M[b.month-1]}' + (f' {b.year}' if an or a.year != b.year else '')
    if a == b: return fin
    deb = n(a) + ('' if (a.month, a.year) == (b.month, b.year) else ' ' + M[a.month-1]) + (f' {a.year}' if a.year != b.year else '')
    return f'{deb} et {fin}' if (b - a).days == 1 else f'du {deb} au {fin}'

s = P.read_text()
LIEUX = lire('lieux.json')
def lieu_txt(cle):
    if not cle: return ''
    x = LIEUX.get(cle)
    if not x: return re.sub(r'\s*\([^)]*\)$', '', cle)
    return x['nom'] + (' (Guadeloupe)' if cle.endswith('(GUA)') else '' if x['pays'] == 'fr' else f" ({PAYS.get(x['pays'], x['pays'].upper())})")

# ---------- championnats de France : la page fait foi ----------
ld = json.loads(re.search(r'<script type="application/ld\+json">(\{"@context": "https://schema.org", "@graph".*?)</script>', s)[1])['@graph']
noms, memo, E = lire('cdf-noms.json'), lire('cdf-page.json'), []
neuf = {}
for e in ld:
    x = noms.get(e['name'])
    assert x, 'à ajouter dans data/cdf-noms.json : ' + e['name']
    l = e['location']['name']
    cle = 'CNTS (CEN)' if 'CNTS' in l else '' if 'venir' in l else next((c for c, v in LIEUX.items() if v['nom'] == l), l)
    v = (memo or {}).get(x['id'])
    n = {'d': e['startDate'], 'f': e['endDate'], 'lieu': cle, 'vu': v['vu'] if v else ('' if memo is None else str(AUJ))}
    if v and v.get('modif'): n['modif'] = v['modif']
    if v and (v['d'], v['f']) != (n['d'], n['f']) or v and v['lieu'] and lieu_txt(v['lieu']) != lieu_txt(n['lieu']):
        n['modif'] = {'le': str(AUJ), 'd': v['d'], 'f': v['f'], 'lieu': v['lieu'], 'n': (v.get('modif') or {}).get('n', 0) + 1}
    neuf[x['id']] = n
    page_ = e['url'].rsplit('/', 1)[1]
    E.append(dict(n, id=x['id'], t=x['t'], k='cdf', disc=x['disc'], fiche=x['fiche'], page='' if page_ == P.name else page_))
(R / 'data/cdf-page.json').write_text(json.dumps(neuf, ensure_ascii=False, indent=1) + '\n')
autres = lire('calendrier.json')
E += [dict(e, id=k, fiche=k, page='') for k, e in autres['evenements'].items()]
E = sorted((e for e in E if e['f'] >= str(AUJ)), key=lambda e: (e['d'], e['f'], e['t']))
for e in E:
    e['t'] = re.sub(r'(?<=n°) (?=\d)|(?<=\d) (?=m\b)', '\u00a0', e['t'])
    e['a'], e['b'] = D.date.fromisoformat(e['d']), D.date.fromisoformat(e['f'])
    e['x'] = [DISC.get(c, (c, c.replace('-', ' ').capitalize())) for c in e['disc']]
    e['fr'] = e['k'] != 'international' or LIEUX.get(e['lieu'], {}).get('pays') == 'fr'
recent = lambda d: d and (AUJ - D.date.fromisoformat(d)).days <= 15
def repere(e):
    m = e.get('modif')
    if m and recent(m['le']):
        q = [] if (m['d'], m['f']) == (e['d'], e['f']) else ['avant : ' + dates(D.date.fromisoformat(m['d']), D.date.fromisoformat(m['f']))]
        if m['lieu'] and m['lieu'] != e['lieu']: q.append('ancien lieu : ' + lieu_txt(m['lieu']))
        if q: return ('Date modifiée' if q[0][0:5] == 'avant' else 'Lieu modifié'), ' ; '.join(q)
    return ('Nouveau', '') if recent(e['vu']) else ('', '')

# ---------- liste par mois ----------
o, cur = [], None
for e in E:
    a, b = e['a'], e['b']
    if (a.year, a.month) != cur:
        if cur: o.append('</ul></section>')
        cur = (a.year, a.month)
        o.append(f'<section class="cv-mois"><h3>{M[a.month-1].capitalize()} {a.year}</h3><ul>')
    gros = f'{a.day}' if a == b else f'{a.day}–{b.day}' if (a.month, a.year) == (b.month, b.year) else f'{a.day}'
    r, det = repere(e)
    t = f'<a href="{e["page"]}">{esc(e["t"])}</a>' if e['page'] else esc(e['t'])
    o.append(f'<li class="cv-ev" id="c-{e["id"]}" data-id="{e["id"]}"><div class="cv-j" aria-hidden="true"><b>{gros}</b><small>{MC[a.month-1]}</small></div><div class="cv-t"><h4>{t}</h4>'
             f'<p><time datetime="{e["d"]}">{dates(a, b, True).capitalize()}</time>{" · " + esc(lieu_txt(e["lieu"])) if e["lieu"] else ""}</p>'
             f'<p class="cv-b"><span class="cv-k k-{e["k"]}">{T[e["k"]]}</span>' + (f'<span class="cv-new">{r}{" (" + esc(det) + ")" if det else ""}</span>' if r else '') +
             f'<span class="cv-d">{esc(", ".join(x[1] for x in e["x"]))}</span>' + (f'<a href="https://www.fftir.org/competitions/{e["fiche"]}/">Fiche FFTir<span class="cv-sr"> : {esc(e["t"])} (site externe)</span></a>' if e['fiche'] else '') + '</p></div></li>')
o.append('</ul></section>')
A, Z = '<!--liste:start-->', '<!--liste:end-->'
assert s.count(A) == s.count(Z) == 1
s = s[:s.index(A) + len(A)] + '\n' + '\n'.join(o) + '\n' + s[s.index(Z):]

# ---------- tableau officiel : dates lues dans le texte, contrôlées avec les données structurées ----------
connues = {(e['startDate'], e['endDate']): e for e in ld}
def ligne(m):
    txt = re.sub('<small>.*?</small>|<[^>]+>', '', m[2].split('<td', 2)[1].split('>', 1)[1])
    d = re.search(r'(?:(\d+)(?:er)? (?:au|et) )?(\d+)(?:er)? (' + '|'.join(M) + ')', txt)
    if not d: return '<tr>' + m[2]
    mo = M.index(d[3]) + 1; f = D.date(2027, mo, int(d[2])); a = D.date(2027, mo, int(d[1] or d[2]))
    assert (str(a), str(f)) in connues, ('absent des données structurées', txt, a, f)
    return f'<tr data-d="{a}" data-fin="{f}">' + m[2]
i = s.index('<table id="cal">'); i = s.index('<tbody>', i); e_ = s.index('</tbody>', i)
s = s[:i] + re.sub(r'<tr( data-d[^>]*)?>(.*?</tr>)', ligne, s[i:e_]) + s[e_:]

# ---------- données pour les vues ----------
cal = [[e['d'], e['f'], e['t'], lieu_txt(e['lieu']), e['k'], e['page'] or f"{P.name}#c-{e['id']}", e['id'], [x[0] for x in e['x']], e['fiche'], e['lieu'] if e['lieu'] in LIEUX else '', *repere(e), int(e['fr'])] for e in E]
lx = {k: [lieu_txt(k), v['pays'], v['lat'], v['lon']] for k, v in LIEUX.items() if any(e['lieu'] == k for e in E)}
dx = {}
for v in list(DISC.values()) + [x for e in E for x in e['x']]: dx.setdefault(*v)
js = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
(R / 'js/calendrier-data.js').write_text('/* Écrit par tools/calendrier_page.py : ne pas modifier à la main.\n   début, fin, titre, lieu, type, page, identifiant, disciplines, fiche FFTir, ville, repère, détail, en France */\n'
    f'window.MTS_CAL={js(cal)};\nwindow.MTS_LIEUX={js(lx)};\nwindow.MTS_DISC={js(dx)};\nwindow.MTS_TYPES={js(T)};\n')

# ---------- abonnements ----------
def plie(l):
    out, c = '', 0
    for h in l:
        k = len(h.encode())
        if c + k > 74: out += '\r\n '; c = 1
        out += h; c += k
    return out
ie = lambda t: re.sub(r'([\\,;])', r'\\\1', t)
def ics(nom, L):
    o = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MonTirSportif//Calendrier//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + ie(nom), 'NAME:' + ie(nom), 'X-WR-TIMEZONE:Europe/Paris', 'REFRESH-INTERVAL;VALUE=DURATION:P1D', 'X-PUBLISHED-TTL:P1D']
    for e in L:
        m = e.get('modif') or {}
        st = (m.get('le') or e['vu'] or '2026-12-25').replace('-', '')
        url = f"https://www.fftir.org/competitions/{e['fiche']}" if e['fiche'] else URL + P.name
        o += ['BEGIN:VEVENT', f"UID:{e['id']}@actu.montirsportif.com", f'DTSTAMP:{st}T000000Z', f"SEQUENCE:{m.get('n', 0)}", 'DTSTART;VALUE=DATE:' + e['d'].replace('-', ''),
              'DTEND;VALUE=DATE:' + str(e['b'] + D.timedelta(1)).replace('-', ''), 'SUMMARY:' + ie(e['t'])] + (['LOCATION:' + ie(lieu_txt(e['lieu']))] if e['lieu'] else []) + \
             ['DESCRIPTION:' + ie(f"{T[e['k']]}. {', '.join(x[1] for x in e['x'])}.") + '\\n' + ie(f"Dates prévisionnelles, à vérifier avant de vous déplacer : {url}"), 'URL:' + url, 'TRANSP:TRANSPARENT', 'END:VEVENT']
    return '\r\n'.join(plie(l) for l in o + ['END:VCALENDAR', ''])
G = R / 'agenda'; G.mkdir(exist_ok=True)
nb = 0
for c, n in [('toutes', 'toutes les disciplines'), ('championnats-de-france', 'championnats de France')] + [(c, n) for c, n in dx.items()]:
    L = [e for e in E if c == 'toutes' or (c == 'championnats-de-france' and e['k'] == 'cdf') or c in [x[0] for x in e['x']]]
    n = n if c in ('toutes', 'championnats-de-france') else n[0].lower() + n[1:]
    L = [e for e in L if (e['b'] - e['a']).days <= 45]  # pas de bandeau de plusieurs mois dans l'agenda
    for suf, LL, q in (('', L, ''), ('-france', [e for e in L if e['fr']], ', en France')):
        if c == 'championnats-de-france' and suf: continue
        (G / f'{c}{suf}.ics').write_bytes(ics(f'Tir sportif : {n}{q}', LL).encode()); nb += 1

# ---------- date du relevé, versions des scripts ----------
r = D.date.fromisoformat(autres['releve'])
s, n = re.subn(r'<time id="cv-releve"[^>]*>.*?</time>', f'<time id="cv-releve" datetime="{r}">{j1(r.day)} {M[r.month-1]} {r.year}</time>', s); assert n == 1
maj = max([r] + [D.date.fromisoformat(m) for m in re.findall(r'"dateModified":"([\d-]+)"', s)])
s = re.sub(r'"dateModified":"[\d-]+"', f'"dateModified":"{maj}"', s)
P.write_text(s)
f = R / 'sitemap.xml'; f.write_text(re.sub(r'(' + re.escape(P.name) + r'</loc>\s*<lastmod>)[\d-]+', rf'\g<1>{maj}', f.read_text()))
v = {n: hashlib.md5((R / 'js' / n).read_bytes()).hexdigest()[:8] for n in ('calendrier-data.js', 'calendrier.js', 'calendrier-vues.js', 'calendrier-cartes.js', 'calendrier-tuto.js') if (R / 'js' / n).exists()}
for f in (P, R / 'index.html', R / 'mode-d-emploi-calendrier.html'):
    t = f.read_text()
    for n, h in v.items(): t = re.sub(r'js/' + re.escape(n) + r'(\?v=\w*)?(?=")', f'js/{n}?v={h}', t)
    f.write_text(t)
print(len(E), 'compétitions à venir,', len(lx), 'villes,', nb, 'agendas')
