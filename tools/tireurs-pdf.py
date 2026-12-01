#!/usr/bin/env python3
"""Convertit les « Listes des tireurs par épreuve catégorie » de la FFTir (PDF) en données pour le plan de tir.

Usage : python3 tools/tireurs-pdf.py VERSION fichier1.pdf [fichier2.pdf …] > js/pdt-tireurs-cdf10-2027.js
Le n° de licence n'est pas repris (donnée personnelle inutile à la recherche).
"""
import json, re, subprocess, sys

HEAD = re.compile(r'^\((\d+)\)\s+(.+?)\s{2,}(\S+)\s+(.+?)\s+(\d+)\s*$')
ROW = re.compile(r'^\s*\d{6,9}\s+(\d+)\s+(\d+)\s+(.+?)\s{2,}(\d{2,3}|2A|2B)\s+(.+?)\s*$')

def parse(path):
    txt = subprocess.run(['pdftotext', '-layout', path, '-'], capture_output=True, text=True, check=True).stdout
    ep = None; out = []; expected = {}
    for line in txt.splitlines():
        m = HEAD.match(line.strip())
        if m:
            ep = {'e': m.group(1), 'el': m.group(2).strip(), 'c': m.group(3), 'cl': m.group(4).strip()}
            expected[(ep['e'], ep['c'])] = int(m.group(5)); continue
        m = ROW.match(line)
        if m and ep:
            out.append({'s': m.group(1), 'p': m.group(2), 'nom': re.sub(r'\s+', ' ', m.group(3)), 'dpt': m.group(4), 'club': m.group(5),
                        'e': ep['e'], 'el': ep['el'], 'c': ep['c'], 'cl': ep['cl']})
    for k, n in expected.items():
        got = sum(1 for x in out if (x['e'], x['c']) == k)
        if got != n: sys.stderr.write('ATTENTION %s %s : %d tireurs lus pour %d annoncés\n' % (path, k, got, n))
    return out

if __name__ == '__main__':
    version, files = sys.argv[1], sys.argv[2:]
    items = [x for f in files for x in parse(f)]
    items.sort(key=lambda x: (x['nom'], x['e'], x['c']))
    sys.stderr.write('%d inscriptions lues\n' % len(items))
    print('/* Tireurs qualifiés par épreuve et catégorie (listes FFTir, version du %s), sans n° de licence */' % version)
    print('window.PDT_TIREURS=' + json.dumps({'version': version, 'items': items}, ensure_ascii=False, separators=(',', ':')) + ';')
