"""Écrit le tableau « Autres compétitions » du calendrier à partir de tools/calendrier-autres.txt."""
import html, pathlib, datetime as D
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
    out.append(f'<tr data-k="{k}" data-fin="{b}"><td data-l="Dates">{dates(a, b)}</td><th scope="row">{html.escape(t)}</th><td data-l="Discipline">{d}</td><td data-l="Type">{T[k]}</td></tr>')
out.append('</tbody>')
s = P.read_text(); A, Z = '<!--autres:start-->', '<!--autres:end-->'
assert s.count(A) == s.count(Z) == 1
P.write_text(s[:s.index(A) + len(A)] + '\n' + '\n'.join(out) + '\n' + s[s.index(Z):])
print(len(L), 'compétitions')
