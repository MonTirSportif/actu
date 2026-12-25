"""Calendrier : à lancer après toute modification de tools/calendrier-autres.txt ou de la page.
- écrit le tableau « Autres compétitions » à partir de tools/calendrier-autres.txt ;
- met les dates (data-d, data-fin) sur les lignes du tableau des championnats de France, pour l'agenda ;
- écrit js/calendrier-data.js (« Prochaines compétitions » de l'accueil) et change les ?v= des scripts."""
import re, json, hashlib, html, pathlib, datetime as D
R = pathlib.Path(__file__).resolve().parent.parent
P = R / 'calendrier-fftir-2026-2027.html'
M = 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split()
T = {'circuit': 'Circuit national', 'evaluation': 'Évaluation nationale', 'national': 'Compétition nationale', 'international': 'International'}
j = lambda d: '1er' if d.day == 1 else str(d.day)
def dates(a, b):
    if a == b: return f'{j(a)} {M[a.month-1]}'
    if a.year != b.year: return f'du {j(a)} {M[a.month-1]} {a.year} au {j(b)} {M[b.month-1]} {b.year}'
    return f'du {j(a)}{"" if a.month == b.month else " " + M[a.month-1]} au {j(b)} {M[b.month-1]}'
L = [l.split('|') for l in (R / 'tools/calendrier-autres.txt').read_text().splitlines() if l and l[0] != '#']
out, cur = [], None
for a, b, t, d, k in sorted(L, key=lambda l: l[0]):
    a, b = D.date.fromisoformat(a), D.date.fromisoformat(b)
    if (a.year, a.month) != cur:
        if cur: out.append('</tbody>')
        cur = (a.year, a.month)
        out.append(f'<tbody><tr class="mois"><th scope="rowgroup" colspan="4">{M[a.month-1].capitalize()} {a.year}</th></tr>')
    out.append(f'<tr data-k="{k}" data-d="{a}" data-fin="{b}"><td data-l="Dates">{dates(a, b)}</td><th scope="row">{html.escape(t)}</th><td data-l="Discipline">{d}</td><td data-l="Type">{T[k]}</td></tr>')
out.append('</tbody>')
s = P.read_text(); A, Z = '<!--autres:start-->', '<!--autres:end-->'
assert s.count(A) == s.count(Z) == 1
s = s[:s.index(A) + len(A)] + '\n' + '\n'.join(out) + '\n' + s[s.index(Z):]

# championnats de France : dates lues dans le texte de la page, contrôlées avec les données structurées
AN = 2027
ld = json.loads(re.search(r'<script type="application/ld\+json">(\{"@context": "https://schema.org", "@graph".*?)</script>', s)[1])['@graph']
connues = {(e['startDate'], e['endDate']) for e in ld}
def ligne(m):
    txt = re.sub('<small>.*?</small>|<[^>]+>', '', m[2].split('<td', 2)[1].split('>', 1)[1])
    d = re.search(r'(?:(\d+)(?:er)? (?:au|et) )?(\d+)(?:er)? (' + '|'.join(M) + ')', txt)
    if not d: print('sans date :', re.sub('<[^>]+>', ' ', m[2])[:60]); return '<tr>' + m[2]
    mo = M.index(d[3]) + 1; f = D.date(AN, mo, int(d[2])); a = D.date(AN, mo, int(d[1] or d[2]))
    assert (str(a), str(f)) in connues, ('absent des données structurées', txt, a, f)
    return f'<tr data-d="{a}" data-fin="{f}">' + m[2]
i = s.index('<table id="cal">'); i = s.index('<tbody>', i); e = s.index('</tbody>', i)
s = s[:i] + re.sub(r'<tr( data-d[^>]*)?>(.*?</tr>)', ligne, s[i:e]) + s[e:]

cal = [[str(a), str(b), t, '', k, P.name + '#autres-competitions'] for a, b, t, d, k in L]
for x in ld:
    lieu = x['location']['name']
    cal.append([x['startDate'], x['endDate'], x['name'], 'CNTS, Châteauroux-Déols' if 'CNTS' in lieu else '' if 'venir' in lieu else lieu, 'cdf', x['url'].rsplit('/', 1)[1]])
cal.sort(key=lambda x: (x[0], x[2]))
data = '/* Écrit par tools/calendrier-autres.py : ne pas modifier à la main. début, fin, titre, lieu, type, page */\nwindow.MTS_CAL=' + json.dumps(cal, ensure_ascii=False, separators=(',', ':')) + ';\n'
(R / 'js/calendrier-data.js').write_text(data)
v = {n: hashlib.md5((R / 'js' / n).read_bytes()).hexdigest()[:8] for n in ('calendrier-data.js', 'calendrier.js')}
P.write_text(s)
for f in (P, R / 'index.html', R / 'sw.js'):
    t = f.read_text()
    for n, h in v.items(): t = re.sub(r'js/' + re.escape(n) + r'\?v=\w+', f'js/{n}?v={h}', t)
    f.write_text(t)
print(len(L), 'autres compétitions,', len(ld), 'championnats de France')
