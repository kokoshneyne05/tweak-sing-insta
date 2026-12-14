"""Restore the 12 panoramas and 12 sets of HD road textures for Hop City."""
import hashlib
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

root = Path(__file__).resolve().parent
assets = root / 'assets'
manifest = json.loads((root / 'ci/textures.json').read_text())


def matches(path, expected):
    return path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest() == expected


def fetch(item):
    filename, spec = item
    dest = assets / filename
    if matches(dest, spec['sha256']):
        print(f'Cached {filename}')
        return
    temp = dest.with_suffix('.part')
    try:
        subprocess.run([
            'curl', '--fail', '--location', '--silent', '--show-error',
            '--retry', '4', '--max-time', '150', '--proto', '=https',
            '--output', str(temp), spec['url'],
        ], check=True)
        if not matches(temp, spec['sha256']):
            raise RuntimeError(f'Unexpected SHA-256 for {filename}')
        temp.replace(dest)
        print(f'Restored {filename}', flush=True)
    finally:
        temp.unlink(missing_ok=True)


if __name__ == '__main__':
    assets.mkdir(exist_ok=True)
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(fetch, manifest.items()))
