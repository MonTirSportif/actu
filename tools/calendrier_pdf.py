"""Lecture du calendrier PDF de la FFTir (championnats de France, dates limites, sélections nationales).

Utilisé par tools/calendrier_fftir.py : chaque nuit, le PDF de la saison en cours (et de la suivante dès
qu'elle paraît) est comparé, ligne par ligne, avec data/cdf-pdf.json (dernier état validé).
Rien n'est publié ici : les écarts partent dans l'alerte GitHub.

Voir ce qui est lu dans un PDF :  python3 tools/calendrier_pdf.py fichier.pdf
"""
import re, io, sys, unicodedata, datetime as D

COLS = {'limite': 'date limite des régionaux', 'palmares': 'date limite de réception des palmarès', 'cdf': 'championnat de France', 'selection': 'sélection ou évaluation nationale'}

class Illisible(Exception): pass

def net(c): return ' / '.join(x for x in (re.sub(r'\s+', ' ', l).strip() for l in (c or '').replace('’', "'").split('\n')) if x)
def cle(t):
    t = unicodedata.normalize('NFD', t.lower())
    return re.sub(r'[^a-z0-9]+', ' ', ''.join(c for c in t if not unicodedata.combining(c))).strip()

def saison(nom):
    """« CAL-RGS-Nat-2026-2027-v4.pdf » → « 2026-2027 »."""
    m = re.search(r'(20\d\d)[-_ ](20\d\d)', nom)
    return f'{m[1]}-{m[2]}' if m and int(m[2]) == int(m[1]) + 1 else None

def en_cours(s, jour=None): return D.date(int(s[5:]), 9, 30) >= (jour or D.date.today())

def lire_pdf(octets):
    """{'maj': '15/10/2026', 'lignes': {épreuve: {limite, palmares, cdf, selection}}}"""
    import pdfplumber
    lignes, maj, ordre = {}, '', None
    with pdfplumber.open(io.BytesIO(octets)) as p:
        for pg in p.pages:
            for t in pg.extract_tables():
                for r in t:
                    r = [net(c) for c in r]
                    k = [cle(c) for c in r]
                    if any('regionaux' in c for c in k[1:]) and any(c.startswith('championnat') for c in k[1:]):
                        ordre = {}
                        for i, c in enumerate(k[1:], 1):
                            n = 'limite' if 'regionaux' in c else 'palmares' if 'palmares' in c else 'cdf' if c.startswith('championnat') else 'selection' if 'selection' in c or 'evaluation' in c else None
                            if n: ordre.setdefault(n, i)
                        m = re.search(r'(\d\d/\d\d/\d{4})', r[0]); maj = m[1] if m else maj
                        continue
                    if not ordre or not r[0] or not any(r[1:]): continue
                    nom, n = r[0], 2
                    while nom in lignes: nom = f'{r[0]} ({n})'; n += 1
                    lignes[nom] = {c: ('' if r[i] == '-' else r[i]) for c, i in ordre.items() if i < len(r)}
    if not ordre or 'cdf' not in ordre: raise Illisible('les titres des colonnes ne sont pas reconnus')
    datees = sum(bool(re.search(r'\d', l.get('cdf', ''))) for l in lignes.values())
    if len(lignes) < 12 or datees < len(lignes) * .6: raise Illisible(f'{len(lignes)} lignes lues, dont {datees} avec une date')
    return {'maj': maj, 'lignes': lignes}

def dire(l): return ' ; '.join(f'{COLS[c]} : {v}' for c, v in l.items() if v) or 'aucune date'

def comparer(avant, apres):
    a, b = ({cle(k): (k, l) for k, l in x['lignes'].items()} for x in (avant, apres))
    out = []
    for k, (nom, l) in b.items():
        if k not in a: out.append(f'- **{nom}** (nouvelle ligne) : {dire(l)}'); continue
        v = a[k][1]
        for c in COLS:
            x, y = v.get(c, ''), l.get(c, '')
            if cle(x) != cle(y): out.append(f"- **{nom}**, {COLS[c]} : {x or 'rien'} → {y or 'rien'}")
    return out + [f'- **{nom}** (ligne retirée) : {dire(l)}' for k, (nom, l) in a.items() if k not in b]

def releve(urls, ref, telecharger):
    """Renvoie (lignes de l'alerte, nouvel état à garder si l'on valide)."""
    vus, alertes = {}, []
    for u in urls:
        n = u.rsplit('/', 1)[1]; s = saison(n)
        if s and en_cours(s): vus.setdefault(s, []).append((u, n))
    if not vus: alertes.append('- Aucun PDF de la saison en cours sur la page de la FFTir : à vérifier.')
    etat = dict(ref)
    for s, l in sorted(vus.items()):
        u, n = l[0]  # la page présente la version la plus récente en premier
        v = ref.get(s)
        try: lu = {'pdf': n, **lire_pdf(telecharger(u))}
        except Exception as e:
            alertes.append(f'- PDF {n} non lu ({type(e).__name__} : {e}) : à comparer à la main.'); continue
        etat[s] = lu
        entete = f"\n**PDF {s}** : {n}" + (f", mis à jour le {lu['maj']}" if lu['maj'] else '')
        if v is None: alertes += [entete + f", nouvelle saison, {len(lu['lignes'])} lignes :\n"] + [f'- **{k}** : {dire(x)}' for k, x in lu['lignes'].items()]; continue
        d = comparer(v, lu)
        if d: alertes += [entete + f" (version validée : {v['pdf']}) :\n"] + d
        elif n != v['pdf']: alertes.append(entete + ' : nouvelle version, aucune date modifiée.')
        print(f"PDF {s} : {n}, {len(lu['lignes'])} lignes lues, {len(d)} changement(s)")
    return alertes, etat

if __name__ == '__main__':
    for f in sys.argv[1:]:
        try:
            r = lire_pdf(open(f, 'rb').read()); print(f"\n{f} : mis à jour le {r['maj'] or '?'}, {len(r['lignes'])} lignes")
            for k, l in r['lignes'].items(): print(f'- {k} : {dire(l)}')
        except Exception as e: print(f'{f} : {type(e).__name__} : {e}')
