"""Calendriers des ligues sans lecture automatique : on repère un fichier nouveau, changé ou retiré, et les pages dont les lignes « 2027 » ont bougé.
Lancé chaque lundi par .github/workflows/ligues-fichiers.yml ; --valider enregistre l'état actuel (data/ligues-fichiers.json).
Pour ajouter une ligue : une entrée dans LIGUES. ('liens', page, motif) = fichiers liés depuis la page ; ('fichier', url) ; ('texte', page) = lignes de la page qui citent l'année."""
import hashlib, html, json, pathlib, re, sys, time, urllib.parse, urllib.request
AN = '2027'
L, F, T = 'liens', 'fichier', 'texte'
FC = 'https://www.liguetirfc.info/vie-sportive/calendriers/'
LIGUES = {
 "Côte d'Azur": [(L, 'https://www.ligue-tir-cotedazur.com/', r'calendrier.*sportif'), (L, 'https://www.ligue-tir-cotedazur.com/agenda-competition/', r'calendrier.*sportif'), (L, 'https://cdtam.fr/gestion-sportive-et-arbitrage/', r'calendrier.*sportif'), (T, 'https://www.ligue-tir-cotedazur.com/actualites/actualites/'), (T, 'https://cdtam.fr/annonces-des-clubs/')],
 'Provence, clubs de Vitrolles et du Castellas (challenges)': [(T, 'https://stand.vitrolles-sport-tir.org/competitions/'), (L, 'https://stand.vitrolles-sport-tir.org/competitions/', r'^calendrier'), (L, 'https://www.ctcastellas.com/calendrier-des-concours/', r'concours')],
 'Régionaux de toutes les ligues (FFTir) et Midi-Pyrénées': [(L, 'https://liguetirmidipyrenees.fr/vie-sportive/calendrier-sportif/', r'Reg_ligues|Calendrier(Previsionnel|SM)|calendrier_amicaux')],
 'Nord/Pas-de-Calais': [(L, 'https://www.liguedetirnpdc.fr/calendrier-gs/', r'calendrier')],
 'Dauphiné-Savoie': [(L, 'https://www.liguetirdauphinesavoie.com/en-savoir-plus/calendrier-sportif-2026-2027-143730', r'calendrier')],
 'Champagne': [(L, 'https://www.champagne-fftir.fr/p-68-calendriers.html', r'^calendrier')],
 'Lorraine': [(L, 'https://www.lltir.fr/calendrier.html', r'^calendrier')],
 'Normandie': [(L, 'https://ligue-tir-normandie.fr/calendrier-sportif/', r'^calendrier.*\.pdf')],
 'Poitou-Charentes': [(F, 'https://docs.google.com/spreadsheets/d/18KncGRBeiRQMDlqzBA1Q2jeGGhaWt8C-/gviz/tq?tqx=out:csv'), (T, 'https://tirpc.org/competitions-challenges-clubs/')],
 'Aquitaine': [(L, 'https://tir-aquitaine.com/championnats-saison-en-cours/', r'calendrier-aquitaine'), (T, 'https://tir-aquitaine.com/challenges-saison-en-cours/page/2/')],
 'Bourgogne': [(L, 'https://www.liguedetirdebourgogne.fr/calendriers', r'\.pdf'), (F, 'https://www.stc71.org/IMG/pdf/20261004_calendriers_fftir_cdtsl_saison_2026-2027.pdf')],
 'Pays de la Loire': [(L, 'http://www.tirpaysdelaloire.fr/calendriers---8-35.html', r'^\d+\.pdf'), (T, 'http://www.tirpaysdelaloire.fr/challenges-amicaux---8-34.html')],
 'Bretagne': [(T, 'https://www.tir-bretagne.org/championnats-regionaux/'), (T, 'https://www.tir-bretagne.org/championnats-departementaux/')],
 'Centre-Val de Loire': [(T, 'https://fftir-centre.fr/les-calendriers/'), (T, 'https://www.asmontlouistir.fr/championnats-departementaux-2026-2027'), (L, 'https://www.cdtir28.fr/saison-2026-2027/', r'^(calendrier|dates)')],
 'Languedoc-Roussillon': [(F, 'https://stbeziers.com/wp-content/uploads/2026/09/Calendrier-des-competition-2026-2027-v260909.pdf'), (L, 'https://ligue-de-tir-languedoc-roussillon.com/calendrier/', r'calendrier')],
 'Picardie': [(F, 'http://liguepicardiedetir.com/calendrier-sportif-picardie-hiver-saison-2026-2027.pdf'), (F, 'http://liguepicardiedetir.com/calendrier-sportif-picardie-ete-saison-2026-2027.pdf')],
 'Franche-Comté': [(L, FC + s, r'calendrier|comp') for s in ('calendrier-régional/', 'calendrier-du-doubs/', 'calendrier-du-jura/', 'calendrier-de-la-haute-saône/', 'calendrier-du-t-de-belfort/')],
 'Auvergne': [(L, 'https://ligue-tir-auvergne.fr/index.php/gestion-sportive/calendriers/calendrier-saison-sportive', r'calendrier_sportif')],
 'Île-de-France': [(L, 'https://www.lrtidf.org/calendriers/', r'^(calendrier|tab-dates|reg-)[^x]*?(-1)?\.jpg')],
 'Lyonnais': [(T, 'https://liguelyonnaisfftir.org/championnats-régionaux-a-venir')],
 'La Réunion': [(F, 'https://www.ligue-de-tir-la-reunion.org/documents/calendrier-sportif-saison-2026-2027-460833')],
 'Corse': [(T, 'https://www.liguedetircorse.fr/compétitions')],
 'Guadeloupe': [(T, 'https://www.liguedetirguadeloupe.com/calendriers/')],
 'Martinique': [(T, 'http://liguedetirmartinique.fr/gestion-sportive.html')],
}
REF = pathlib.Path(__file__).resolve().parent.parent / 'data' / 'ligues-fichiers.json'

def lire(u):
    u = urllib.parse.quote(u, safe=':/%?=&+')
    for n in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'MonTirSportif-calendrier (+https://actu.montirsportif.com/regionaux.html)'}), timeout=60) as r: return r.read()
        except Exception as e: err = e; time.sleep(6 * (n + 1))
    raise err

def empreinte(b): return hashlib.sha256(b).hexdigest()[:16]

def texte(b):
    h = b.decode('utf8', 'replace')
    ev = re.findall(r'"title":"[^"]*"[^{}]*?"start":"' + AN + r'[^"]*"[^{}]*?"end":"[^"]*"', h)   # agenda écrit dans un script
    h = re.sub(r'(?s)<(script|style|head)\b.*?</\1>', ' ', h)
    l = [re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', x))).strip() for x in re.split(r'(?i)</(?:p|li|h\d|td|tr|div)>|<br', h)]
    return '\n'.join(sorted(set(ev + [x[:400] for x in l if AN in x]))).encode()

def relever(sources):
    etat, rates = {}, []
    for s in sources:
        try:
            if s[0] == F: etat[s[1]] = empreinte(lire(s[1]))
            elif s[0] == T: etat[s[1]] = empreinte(texte(lire(s[1])))
            else:
                h, n = html.unescape(lire(s[1]).decode('utf8', 'replace')), 0
                for x in sorted(set(re.findall(r"""(?:href|src)=["']([^"'>]+\.(?:pdf|jpe?g|xlsx))(?:\?[^"'>]*)?["']""", h, re.I))):
                    if re.search(s[2], urllib.parse.unquote_plus(x.rsplit('/', 1)[1]), re.I):
                        n += 1; u = urllib.parse.urljoin(s[1], x)
                        if u not in etat: etat[u] = empreinte(lire(u))
                if not n and 'belfort' not in s[1]: rates.append(s[1] + ' : aucun calendrier trouvé')
        except Exception as e: rates.append(f'{s[1]} : {type(e).__name__} {e}')
    return etat, rates

if __name__ == '__main__':
    ref = json.loads(REF.read_text()) if REF.exists() else {}
    neuf, out, ko, valider = {}, [], 0, '--valider' in sys.argv
    for nom, sources in LIGUES.items():
        etat, rates = relever(sources)
        a = ref.get(nom); ill = sorted(r.split(' : ')[0] for r in rates)
        print(nom, len(etat), 'fichier(s)', rates); ko += not etat
        neuf[nom] = {**({u: s for u, s in (a or {}).items() if u != 'illisible'} if rates else {}), **etat, **({'illisible': ill} if ill else {})}   # une page en panne garde son ancien état
        if a is None: continue
        out += [f'- **{nom}**, nouveau : {u}' for u in etat if u not in a]
        out += [f'- **{nom}**, modifié : {u}' for u, s in etat.items() if u in a and a[u] != s]
        if not rates: out += [f'- **{nom}**, retiré : {u}' for u in a if u != 'illisible' and u not in etat]
        out += [f'- **{nom}**, page devenue illisible : {r}' for r in rates if r.split(' : ')[0] not in a.get('illisible', [])]
    if ko > len(LIGUES) / 2: open('rapport.md', 'w').write(f'{ko} ligues illisibles sur {len(LIGUES)}.\n'); sys.exit(3)
    if valider or any(n not in ref for n in neuf):
        REF.write_text(json.dumps(neuf if valider else {n: ref.get(n, neuf[n]) for n in neuf}, ensure_ascii=False, indent=1) + '\n'); print('état validé')
    print(len(out), 'écart(s)'); print('\n'.join(out))
    if out and not valider: open('rapport.md', 'w').write('À relire, puis à comparer avec la page « Régionaux, départementaux et opens » :\n\n' + '\n'.join(out) + '\n')
