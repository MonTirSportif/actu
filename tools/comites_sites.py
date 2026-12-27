"""Annuaire des comités départementaux : les sites enregistrés répondent-ils encore ?
Lancé chaque mois par .github/workflows/comites-sites.yml. Lecture seule. Écrit rapport.md si un site ne répond plus.
Un refus du serveur (401, 403, 406, 429, 5xx) n'est pas un site disparu : il est seulement affiché dans le journal."""
import json, re, time, urllib.request, urllib.error
UA = {'User-Agent': 'Mozilla/5.0 (compatible; MonTirSportif-liens; +https://actu.montirsportif.com/comites.html)'}
def ouvrir(u, t=UA): return urllib.request.urlopen(urllib.request.Request(u, headers=t), timeout=40)
ref = ouvrir('https://prov.montirsportif.com/js/mts-ref.js').read().decode()
CLE, BASE = (re.search(r"var %s = '([^']+)'" % v, ref)[1] for v in ('KEY', 'BASE'))
L = json.loads(ouvrir(BASE + 'comites?select=departement,site&site=not.is.null&order=departement', {'apikey': CLE}).read())
assert len(L) > 20, 'base illisible'
morts = []
for c in L:
    for n in range(2):
        try: ouvrir(c['site']); r = ''; break
        except urllib.error.HTTPError as e: r = f'HTTP {e.code}'; break
        except Exception as e: r = str(getattr(e, 'reason', e))[:90]; time.sleep(10)
    if r: print(c['departement'], c['site'], r)
    if r and not re.match(r'HTTP (401|403|406|429|5\d\d)', r): morts.append(f"- {c['departement']} : {c['site']} ({r})")
print(len(L), 'sites,', len(morts), 'à vérifier')
if morts: open('rapport.md', 'w').write('Sites de comités qui ne répondent plus :\n\n' + '\n'.join(morts) + '\n')
