"""Surveillance du calendrier de la ligue de tir d'Alsace (page regionaux.html) : un vrai tableau, comparé ligne par ligne.
Lancé chaque lundi par .github/workflows/ligue-alsace.yml. N'écrit jamais dans la base ni sur la page.
--valider enregistre l'état actuel (data/ligue-alsace.json). Seules les lignes à venir sont comparées."""
import datetime as D, html, json, pathlib, re, sys, time, urllib.request
URL = 'https://liguetiralsace.fr/index.php?frmodx=309&id=299&quoi=calendrier&version=act'
REF = pathlib.Path(__file__).resolve().parent.parent / 'data' / 'ligue-alsace.json'

def lire():
    for n in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(URL, headers={'User-Agent': 'MonTirSportif-calendrier (+https://actu.montirsportif.com/regionaux.html)'}), timeout=60) as r: b = r.read()
            try: return b.decode('utf8')
            except UnicodeDecodeError: return b.decode('cp1252', 'replace')
        except Exception as e: err = e; time.sleep(15 * (n + 1))
    raise err
def lignes(h):
    out = []
    for r in re.findall(r'<tr\b[^>]*>(.*?)</tr>', h, re.S | re.I):
        c = [re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', x))).strip() for x in re.findall(r'<t[dh]\b[^>]*>(.*?)</t[dh]>', r, re.S | re.I)]
        if len(c) >= 8 and re.fullmatch(r'\d\d/\d\d/\d{4}', c[0]): out.append(c[:8])
    return out
def jour(s): return D.datetime.strptime(s, '%d/%m/%Y').date()
def dire(c): return f"{c[0]}" + (f" au {c[1]}" if c[1] != c[0] else '') + f" | {c[2] or '?'} | {c[4]} | {c[5]} | {c[7] or 'lieu non indiqué'}"

if __name__ == '__main__':
    try:
        L = lignes(lire())
        if len(L) < 5: raise ValueError(f'{len(L)} lignes lues')
    except Exception as e:
        open('rapport.md', 'w').write(f'Le calendrier de la ligue d’Alsace n’a pas pu être lu ({type(e).__name__} : {e}).\n'); print(repr(e)); sys.exit(3)
    auj = D.date.today(); L = sorted((c for c in L if jour(c[1]) >= auj), key=lambda c: (jour(c[0]), c)); print(len(L), 'lignes à venir')
    if '--valider' in sys.argv or not REF.exists():
        REF.write_text('[\n' + ',\n'.join(json.dumps(c, ensure_ascii=False) for c in L) + '\n]\n'); print('état validé'); sys.exit()
    A = [c for c in json.loads(REF.read_text()) if jour(c[1]) >= auj]; plus = list(L)
    moins = [c for c in A if not (c in plus and (plus.remove(c) or True))]
    out = []
    for c in list(moins):  # même organisateur, même intitulé, même discipline : une ligne modifiée
        n = next((x for x in plus if (x[2], x[4], x[5]) == (c[2], c[4], c[5])), None)
        if n: moins.remove(c); plus.remove(n); out.append(f'- **Modifié** : {dire(c)}  →  {dire(n)}')
    out += [f'- **Ajouté** : {dire(c)}' for c in plus] + [f'- **Retiré** : {dire(c)}' for c in moins]
    print(len(out), 'écart(s)'); print('\n'.join(out))
    if out: open('rapport.md', 'w').write('Calendrier de la ligue d’Alsace, par rapport au dernier état validé :\n\n' + '\n'.join(out) + '\n')
