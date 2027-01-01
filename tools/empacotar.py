"""Cria uma cópia portátil com uma única pasta sixm-v4, sem arquivos de trabalho."""
import sys
import zipfile
import hashlib
from pathlib import Path

root = Path(__file__).resolve().parents[1]
src = root / 'sixm-v4'
dest = root / 'SixM_V4.skill'
if not (src / 'SKILL.md').is_file():
    sys.exit('Falta sixm-v4/SKILL.md')
files = []
blocked = {'.git', 'node_modules', '.cache', '.next', '__pycache__', 'test-results'}
for f in sorted(src.rglob('*')):
    if f.is_symlink() or blocked.intersection(f.relative_to(src).parts) or f.name.startswith('.env') or f.suffix in {'.key','.pem','.db','.sqlite','.zip','.skill','.log','.tmp','.pyc'}:
        sys.exit('Arquivo de trabalho ou link proibido no pacote: '+str(f))
    if f.is_file():
        files.append(f)
with zipfile.ZipFile(dest, 'w', compression=zipfile.ZIP_DEFLATED) as z:
    for f in files:
        entry=zipfile.ZipInfo(f.relative_to(root).as_posix(), (2027,1,1,0,0,0))
        entry.external_attr=0o100644 << 16
        z.writestr(entry, f.read_bytes(), compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
with zipfile.ZipFile(dest) as z:
    assert not z.testzip() and len(z.namelist()) == len(files)
    for f in files:
        assert z.read(f.relative_to(root).as_posix()) == f.read_bytes()
print(f'{dest.name} · {len(files)} arquivos · {dest.stat().st_size} bytes')
print('SHA-256',hashlib.sha256(dest.read_bytes()).hexdigest())
