"""Calendriers de ligue publiés sous forme d'image : on ne peut pas comparer le contenu, seulement repérer un fichier nouveau ou changé.
Lancé chaque lundi par .github/workflows/ligues-fichiers.yml ; --valider enregistre l'état actuel (data/ligues-fichiers.json).
Pour ajouter une ligue : une ligne dans LIGUES (pages à lire, mots attendus dans le nom du PDF)."""
import hashlib, json, pathlib, re, sys, time, urllib.parse, urllib.request
LIGUES = {"Côte d'Azur": (['https://www.ligue-tir-cotedazur.com/', 'https://www.ligue-tir-cotedazur.com/agenda-competition/', 'https://cdtam.fr/gestion-sportive-et-arbitrage/'], r'calendrier.*sportif')}
REF = pathlib.Path(__file__).resolve().parent.parent / 'data' / 'ligues-fichiers.json'

def lire(u):
    u = urllib.parse.quote(u, safe=':/%?=&')
    for n in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'MonTirSportif-calendrier (+https://actu.montirsportif.com/regionaux.html)'}), timeout=60) as r: return r.read()
        except Exception as e: err = e; time.sleep(10 * (n + 1))
    raise err

if __name__ == '__main__':
    ref = json.loads(REF.read_text()) if REF.exists() else {}
    etat, out, rates = {}, [], []
    for nom, (pages, motif) in LIGUES.items():
        etat[nom] = {}
        for p in pages:
            try:
                h = lire(p).decode('utf8', 'replace')
                for u in sorted({urllib.parse.urljoin(p, x) for x in re.findall(r'href="([^"]+\.pdf)"', h) if re.search(motif, urllib.parse.unquote(x.rsplit('/', 1)[1]), re.I)}):
                    if u not in etat[nom]: etat[nom][u] = hashlib.sha256(lire(u)).hexdigest()[:16]
            except Exception as e: rates.append(f'{p} : {type(e).__name__} {e}')
        print(nom, json.dumps(etat[nom], indent=1))
        a = ref.get(nom)
        if a is None: continue
        out += [f'- **{nom}**, nouveau fichier : {u}' for u in etat[nom] if u not in a]
        out += [f'- **{nom}**, fichier modifié : {u}' for u, s in etat[nom].items() if u in a and a[u] != s]
        if not rates: out += [f'- **{nom}**, fichier retiré : {u}' for u in a if u not in etat[nom]]
    if rates or not all(etat.values()):
        open('rapport.md', 'w').write('Lecture incomplète :\n\n' + '\n'.join('- ' + r for r in rates or ['aucun calendrier trouvé']) + '\n\n' + '\n'.join(out) + '\n'); print(rates); sys.exit(3)
    if '--valider' in sys.argv or any(n not in ref for n in etat):
        REF.write_text(json.dumps(etat, ensure_ascii=False, indent=1) + '\n'); print('état validé'); sys.exit()
    print(len(out), 'écart(s)'); print('\n'.join(out))
    if out: open('rapport.md', 'w').write('À relire à l’œil, puis à comparer avec la page :\n\n' + '\n'.join(out) + '\n')
