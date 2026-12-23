#!/bin/sh
# Tải tài sản CC0/OFL theo assets/manifest.json vào assets/ (idempotent: file đã có thì bỏ qua).
set -e
HERE=$(cd "$(dirname "$0")/.." && pwd); A=$HERE/assets
mkdir -p "$A/hdri" "$A/tex" "$A/fonts"
PY=${PYTHON:-python3}
$PY - "$A" <<'PYEOF'
import json, sys, os, urllib.request
A = sys.argv[1]; m = json.load(open(os.path.join(A, 'manifest.json')))
UA = {'User-Agent': 'opus3d-cinematic/1.0 (asset fetch)'}
def fetch(url): return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120).read()
def get(url, dst):
    if os.path.exists(dst) and os.path.getsize(dst) > 1000: return
    print('↓', os.path.relpath(dst, A)); tmp = dst + '.part'
    open(tmp, 'wb').write(fetch(url)); os.replace(tmp, dst)
def api(i): return json.loads(fetch(f'https://api.polyhaven.com/files/{i}'))
for i in m['polyhaven_hdri']:
    get(api(i)['hdri']['1k']['hdr']['url'], f'{A}/hdri/{i}_1k.hdr')
for i in m['polyhaven_tex']:
    d = api(i)
    for k, s in (('Diffuse', 'diff'), ('nor_gl', 'nor'), ('Rough', 'rough')):
        if k in d: get(d[k]['1k']['jpg']['url'], f'{A}/tex/{i}_{s}.jpg')
for n, p in m['fonts_ofl'].items():
    get('https://raw.githubusercontent.com/google/fonts/main/' + p, f'{A}/fonts/{n}')
print('assets OK')
PYEOF
